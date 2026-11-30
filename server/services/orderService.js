const db = require('../db/db.js');
const pool = db.pool;
const ApiError = require('../utils/ApiError');
const generateOrderNumber = require('../utils/generateOrderNumber');

const OrderService = () => {
const getOrderById = async (DATA) => {
  const { orderId, userId = null, isAdmin = false } = DATA;
  const rows = await db.query(
    `SELECT o.*, u.name AS customer_name, u.email AS customer_email
     FROM orders o
     INNER JOIN users u ON u.id = o.user_id
     WHERE o.id = ? OR o.order_number = ? LIMIT 1`,
    [orderId, orderId]
  );

  if (!rows.length) {
    throw new ApiError(404, 'Order not found.', ['The requested order does not exist.']);
  }

  const order = rows[0];

  if (!isAdmin && Number(order.user_id) !== Number(userId)) {
    throw new ApiError(403, 'You are not allowed to access this order.', ['Order ownership mismatch.']);
  }

  const items = await db.query(
    'SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC',
    [order.id]
  );
  const statusEvents = await db.query(
    `SELECT e.id, e.status, e.note, e.created_at, u.name AS created_by_name
     FROM order_status_events e LEFT JOIN users u ON u.id = e.created_by
     WHERE e.order_id = ? ORDER BY e.created_at ASC, e.id ASC`,
    [order.id]
  );

  return {
    ...order,
    items,
    status_events: statusEvents
  };
};

const getOrdersForUser = async (DATA) => {
  const { userId, isAdmin = false } = DATA;
  const query = isAdmin
    ? `SELECT o.*, u.name AS customer_name, u.email AS customer_email
       FROM orders o
       INNER JOIN users u ON u.id = o.user_id
       ORDER BY o.created_at DESC`
    : `SELECT o.*, u.name AS customer_name, u.email AS customer_email
       FROM orders o
       INNER JOIN users u ON u.id = o.user_id
       WHERE o.user_id = ?
       ORDER BY o.created_at DESC`;

  const params = isAdmin ? [] : [userId];
  const rows = await db.query(query, params);

  const orders = await Promise.all(rows.map(async (order) => {
    const items = await db.query('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC', [order.id]);
    return { ...order, items };
  }));

  return orders;
};

const createOrder = async (DATA) => {
  const { userId, user, shippingData, notes, paymentMethod = 'whatsapp' } = DATA;
  const settingsRows = await db.query('SELECT shipping_fee, free_shipping_threshold, order_prefix FROM store_settings WHERE id = 1');
  const settings = settingsRows[0] || { shipping_fee: 0, free_shipping_threshold: 0, order_prefix: 'GS' };
  const cartRows = await db.query(
    `SELECT ci.id AS cart_item_id, ci.product_id, ci.quantity, p.name, p.slug, p.price,
            p.stock, p.image_url, p.is_active, p.status
     FROM cart_items ci INNER JOIN products p ON p.id = ci.product_id
     WHERE ci.user_id = ? ORDER BY ci.id ASC`,
    [userId]
  );

  if (!cartRows.length) {
    throw new ApiError(400, 'Your cart is empty.', ['No cart items available for checkout.']);
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [userRows] = await connection.execute(
      'SELECT can_order, is_active FROM users WHERE id = ? FOR UPDATE',
      [userId]
    );
    if (!userRows.length || Number(userRows[0].is_active) !== 1) {
      throw new ApiError(403, 'This account cannot place orders.');
    }
    if (Number(userRows[0].can_order) !== 1) {
      throw new ApiError(403, 'Ordering is restricted for this account. Contact support for help.');
    }

    const productIds = cartRows.map((item) => item.product_id);
    const [productRows] = await connection.execute(
      `SELECT id, name, slug, sku, stock, image_url, is_active, status, price
       FROM products WHERE id IN (${productIds.map(() => '?').join(',')}) FOR UPDATE`,
      productIds
    );

    const productMap = new Map(productRows.map((product) => [product.id, product]));

    for (const cartItem of cartRows) {
      const product = productMap.get(cartItem.product_id);

      if (!product) {
        throw new ApiError(400, `Product ${cartItem.product_id} no longer exists.`, ['Product is missing.']);
      }

      if (product.is_active === 0 || product.status !== 'active') {
        throw new ApiError(400, `Product ${product.name} is inactive.`, ['Inactive product cannot be ordered.']);
      }

      if (Number(product.stock) < Number(cartItem.quantity)) {
        throw new ApiError(400, `Insufficient stock for ${product.name}.`, ['Inventory shortage.']);
      }
    }

    const subtotal = cartRows.reduce((sum, item) => {
      const currentProduct = productMap.get(item.product_id);
      return sum + Number(currentProduct.price) * Number(item.quantity);
    }, 0);
    const shippingFee = Number(settings.free_shipping_threshold) > 0
      && subtotal >= Number(settings.free_shipping_threshold)
      ? 0
      : Number(settings.shipping_fee || 0);
    const totalAmount = subtotal + shippingFee;

    const orderNumber = generateOrderNumber(settings.order_prefix);
    const [orderResult] = await connection.execute(
      `INSERT INTO orders (
        user_id, order_number, total_amount, subtotal, shipping_fee, payment_status, order_status,
        customer_name, customer_email, customer_phone, payment_method,
        shipping_name, shipping_phone, shipping_address_line1, shipping_address_line2,
        shipping_city, shipping_state, shipping_postal_code, shipping_country,
        notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        userId,
        orderNumber,
        Number(totalAmount).toFixed(2),
        Number(subtotal).toFixed(2),
        Number(shippingFee).toFixed(2),
        'PENDING',
        'PENDING',
        shippingData.shipping_name,
        user?.email || '',
        shippingData.shipping_phone,
        paymentMethod,
        shippingData.shipping_name,
        shippingData.shipping_phone,
        shippingData.shipping_address_line1,
        shippingData.shipping_address_line2 || '',
        shippingData.shipping_city,
        shippingData.shipping_state,
        shippingData.shipping_postal_code,
        shippingData.shipping_country,
        notes || ''
      ]
    );

    const orderId = orderResult.insertId;
    await connection.execute(
      'INSERT INTO order_status_events (order_id, status, note, created_by) VALUES (?, ?, ?, ?)',
      [orderId, 'PENDING', 'Order placed.', userId]
    );

    for (const cartItem of cartRows) {
      const product = productMap.get(cartItem.product_id);
      const lineTotal = Number(product.price) * Number(cartItem.quantity);

      await connection.execute(
        `INSERT INTO order_items (
          order_id, product_id, product_name, product_sku, product_slug, image_url,
          product_price, unit_price, quantity, subtotal, line_total, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [
          orderId,
          cartItem.product_id,
          cartItem.name,
          product.sku,
          product.slug,
          product.image_url,
          Number(product.price),
          Number(product.price),
          Number(cartItem.quantity),
          Number(lineTotal).toFixed(2),
          Number(lineTotal).toFixed(2)
        ]
      );

      await connection.execute(
        'UPDATE products SET stock = stock - ?, stock_quantity = stock_quantity - ?, updated_at = NOW() WHERE id = ?',
        [Number(cartItem.quantity), Number(cartItem.quantity), cartItem.product_id]
      );
    }

    await connection.execute('DELETE FROM cart_items WHERE user_id = ?', [userId]);
    await connection.commit();

    const order = await getOrderById({ orderId, userId, isAdmin: false });
    return order;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

const updateOrderStatus = async (DATA) => {
  const { orderId, status, note = '', adminId } = DATA;
  const allowedTransitions = {
    PENDING: ['CONFIRMED', 'CANCELLED'],
    CONFIRMED: ['PACKED', 'CANCELLED'],
    PACKED: ['SHIPPED'],
    SHIPPED: ['DELIVERED'],
    DELIVERED: [],
    CANCELLED: []
  };
  const rows = await db.query('SELECT order_status FROM orders WHERE id = ? LIMIT 1', [orderId]);
  if (!rows.length) throw new ApiError(404, 'Order not found.');
  const currentStatus = rows[0].order_status;
  if (!(allowedTransitions[currentStatus] || []).includes(status)) {
    throw new ApiError(400, `Order cannot move from ${currentStatus} to ${status}.`);
  }
  if (status === 'CANCELLED') {
    return cancelOrder({ orderId, isAdmin: true, adminId, reason: note });
  }
  await db.query('UPDATE orders SET order_status = ?, updated_at = NOW() WHERE id = ?', [status, orderId]);
  await db.query(
    'INSERT INTO order_status_events (order_id, status, note, created_by) VALUES (?, ?, ?, ?)',
    [orderId, status, note || null, adminId || null]
  );
  return await getOrderById({ orderId, userId: null, isAdmin: true });
};

const updatePaymentStatus = async ({ orderId, paymentStatus, adminId, note = '' }) => {
  const allowed = ['PENDING', 'PAID', 'REFUNDED'];
  if (!allowed.includes(paymentStatus)) throw new ApiError(400, 'Invalid payment status.');
  const rows = await db.query(
    'SELECT payment_status, stripe_payment_intent_id, order_status FROM orders WHERE id = ? LIMIT 1',
    [orderId]
  );
  if (!rows.length) throw new ApiError(404, 'Order not found.');
  if (rows[0].stripe_payment_intent_id && paymentStatus === 'REFUNDED') {
    throw new ApiError(400, 'Use the Stripe refund action for Stripe-paid orders.');
  }
  await db.query(
    'UPDATE orders SET payment_status = ?, updated_at = NOW() WHERE id = ?',
    [paymentStatus, orderId]
  );
  await db.query(
    'INSERT INTO order_status_events (order_id, status, note, created_by) VALUES (?, ?, ?, ?)',
    [orderId, rows[0].order_status, note || `Payment marked ${paymentStatus.toLowerCase()} by an administrator.`, adminId]
  );
  return getOrderById({ orderId, isAdmin: true });
};

const cancelOrder = async (DATA) => {
  const { orderId, userId, isAdmin = false, adminId = null, reason = '' } = DATA;
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const [orderRows] = await connection.execute(
      'SELECT id, user_id, order_status, payment_status FROM orders WHERE id = ? LIMIT 1 FOR UPDATE',
      [orderId]
    );

    if (!orderRows.length) {
      throw new ApiError(404, 'Order not found.', ['The requested order does not exist.']);
    }
    if (!isAdmin && Number(orderRows[0].user_id) !== Number(userId)) {
      throw new ApiError(403, 'You are not allowed to cancel this order.', ['Order ownership mismatch.']);
    }
    if (!['PENDING', 'CONFIRMED'].includes(orderRows[0].order_status) || orderRows[0].payment_status === 'PAID') {
      throw new ApiError(400, 'This order can no longer be cancelled.', ['Order is not in a cancellable state.']);
    }

    const [items] = await connection.execute(
      'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
      [orderId]
    );
    for (const item of items) {
      await connection.execute(
        'UPDATE products SET stock = stock + ?, stock_quantity = stock_quantity + ?, updated_at = NOW() WHERE id = ?',
        [item.quantity, item.quantity, item.product_id]
      );
    }

    await connection.execute(
      `UPDATE orders SET order_status = ?, cancelled_at = NOW(), cancelled_reason = ?,
       updated_at = NOW() WHERE id = ?`,
      ['CANCELLED', reason || null, orderId]
    );
    await connection.execute(
      'INSERT INTO order_status_events (order_id, status, note, created_by) VALUES (?, ?, ?, ?)',
      [orderId, 'CANCELLED', reason || 'Order cancelled.', adminId || userId || null]
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  return await getOrderById({ orderId, userId, isAdmin });
};

return {
  createOrder,
  getOrdersForUser,
  getOrderById,
  updateOrderStatus,
  updatePaymentStatus,
  cancelOrder
};
};

module.exports = OrderService;
