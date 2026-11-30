const Stripe = require('stripe');
const db = require('../db/db.js');
const ApiError = require('../utils/ApiError');
const OrderService = require('./orderService');

const PaymentService = () => {
  const stripeClient = () => {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new ApiError(503, 'Online payments are not configured. Please contact the store.');
    }
    return new Stripe(process.env.STRIPE_SECRET_KEY);
  };

  const assertConfigured = () => {
    stripeClient();
  };

  const createCheckoutSession = async ({ order, clientUrl }) => {
    const stripe = stripeClient();
    const lineItems = order.items.map((item) => ({
      price_data: {
        currency: 'inr',
        product_data: { name: item.product_name },
        unit_amount: Math.round(Number(item.product_price) * 100)
      },
      quantity: Number(item.quantity)
    }));
    if (Number(order.shipping_fee) > 0) {
      lineItems.push({
        price_data: {
          currency: 'inr',
          product_data: { name: 'Shipping' },
          unit_amount: Math.round(Number(order.shipping_fee) * 100)
        },
        quantity: 1
      });
    }

    const origin = new URL(clientUrl).origin;
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: (process.env.STRIPE_PAYMENT_METHOD_TYPES || 'card,upi')
        .split(',').map((method) => method.trim()).filter(Boolean),
      line_items: lineItems,
      customer_email: order.customer_email || undefined,
      client_reference_id: String(order.id),
      metadata: { orderId: String(order.id), orderNumber: order.order_number },
      success_url: `${origin}/order/${encodeURIComponent(order.order_number)}?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/order/${encodeURIComponent(order.order_number)}?payment=cancelled`
    }, { idempotencyKey: `gsilks-order-${order.id}` });

    await db.query(
      'UPDATE orders SET stripe_checkout_session_id = ?, updated_at = NOW() WHERE id = ?',
      [session.id, order.id]
    );
    return { id: session.id, url: session.url };
  };

  const processWebhook = async (payload, signature) => {
    if (!process.env.STRIPE_WEBHOOK_SECRET) {
      throw new ApiError(503, 'Stripe webhook verification is not configured.');
    }
    const event = stripeClient().webhooks.constructEvent(
      payload,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
    if (event.type === 'charge.refunded') {
      const charge = event.data.object;
      if (charge.payment_intent) {
        const update = await db.query(
          `UPDATE orders SET payment_status = 'REFUNDED', updated_at = NOW()
           WHERE stripe_payment_intent_id = ? AND payment_status = 'PAID'`,
          [charge.payment_intent]
        );
        if (update.affectedRows) {
          const rows = await db.query(
            'SELECT id, order_status FROM orders WHERE stripe_payment_intent_id = ? LIMIT 1',
            [charge.payment_intent]
          );
          if (rows.length) {
            await db.query(
              'INSERT INTO order_status_events (order_id, status, note, created_by) VALUES (?, ?, ?, NULL)',
              [rows[0].id, rows[0].order_status, `Stripe refund ${charge.id} confirmed.`]
            );
          }
        }
      }
      return { received: true };
    }
    if (['checkout.session.expired', 'checkout.session.async_payment_failed'].includes(event.type)) {
      const session = event.data.object;
      const rows = await db.query(
        'SELECT id, order_status, payment_status FROM orders WHERE stripe_checkout_session_id = ? LIMIT 1',
        [session.id]
      );
      if (rows.length && ['PENDING', 'CONFIRMED'].includes(rows[0].order_status)
        && rows[0].payment_status !== 'PAID') {
        await OrderService().cancelOrder({
          orderId: rows[0].id,
          isAdmin: true,
          reason: event.type === 'checkout.session.expired'
            ? 'Unpaid Stripe checkout session expired.'
            : 'Stripe payment did not complete.'
        });
      }
      return { received: true };
    }
    if (!['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(event.type)) {
      return { received: true };
    }

    const session = event.data.object;
    if (session.payment_status !== 'paid' || !session.metadata?.orderId) {
      return { received: true };
    }
    const rows = await db.query(
      'SELECT id, order_status FROM orders WHERE id = ? AND stripe_checkout_session_id = ? LIMIT 1',
      [session.metadata.orderId, session.id]
    );
    if (!rows.length) throw new ApiError(404, 'Stripe order session was not found.');
    const update = await db.query(
      `UPDATE orders SET payment_status = 'PAID', stripe_payment_intent_id = ?,
       payment_method = 'stripe', updated_at = NOW() WHERE id = ? AND payment_status <> 'PAID'`,
      [typeof session.payment_intent === 'string' ? session.payment_intent : null, rows[0].id]
    );
    if (update.affectedRows) {
      await db.query(
        `INSERT INTO order_status_events (order_id, status, note, created_by)
         VALUES (?, ?, 'Payment confirmed by Stripe.', NULL)`,
        [rows[0].id, rows[0].order_status]
      );
    }
    return { received: true };
  };

  const expireCheckoutSession = async (orderId) => {
    const rows = await db.query(
      'SELECT stripe_checkout_session_id FROM orders WHERE id = ? LIMIT 1',
      [orderId]
    );
    if (!rows.length) throw new ApiError(404, 'Order not found.');
    if (!rows[0].stripe_checkout_session_id) return;
    const stripe = stripeClient();
    const session = await stripe.checkout.sessions.retrieve(rows[0].stripe_checkout_session_id);
    if (session.status === 'open') {
      await stripe.checkout.sessions.expire(session.id);
      return;
    }
    if (session.status === 'complete') {
      throw new ApiError(409, 'Payment is already in progress. Wait for its confirmation before cancelling.');
    }
  };

  const refundOrder = async (orderId, adminId) => {
    const stripe = stripeClient();
    const rows = await db.query(
      'SELECT id, payment_status, stripe_payment_intent_id FROM orders WHERE id = ? LIMIT 1',
      [orderId]
    );
    if (!rows.length) throw new ApiError(404, 'Order not found.');
    if (rows[0].payment_status !== 'PAID' || !rows[0].stripe_payment_intent_id) {
      throw new ApiError(400, 'Only Stripe-paid orders can be refunded through this action.');
    }
    const refund = await stripe.refunds.create({
      payment_intent: rows[0].stripe_payment_intent_id
    }, { idempotencyKey: `gsilks-refund-${orderId}` });
    if (refund.status !== 'succeeded' && refund.status !== 'pending') {
      throw new ApiError(502, 'Stripe did not confirm the refund.');
    }
    if (refund.status === 'succeeded') {
      await db.query(
        `UPDATE orders SET payment_status = 'REFUNDED', updated_at = NOW() WHERE id = ?`,
        [orderId]
      );
      const orderRows = await db.query('SELECT order_status FROM orders WHERE id = ?', [orderId]);
      await db.query(
        'INSERT INTO order_status_events (order_id, status, note, created_by) VALUES (?, ?, ?, ?)',
        [orderId, orderRows[0].order_status, `Stripe refund ${refund.id} recorded.`, adminId]
      );
    }
    return { refundId: refund.id, status: refund.status };
  };

  return { assertConfigured, createCheckoutSession, processWebhook, expireCheckoutSession, refundOrder };
};

module.exports = PaymentService;
