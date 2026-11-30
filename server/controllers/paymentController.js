const asyncHandler = require('../utils/asyncHandler');
const PaymentService = require('../services/paymentService');
const OrderService = require('../services/orderService');
const { sendSuccess } = require('../utils/responseHandler');
const ApiError = require('../utils/ApiError');

const createCheckoutSession = asyncHandler(async (req, res) => {
  const paymentService = PaymentService();
  paymentService.assertConfigured();
  if (!process.env.CLIENT_URL) {
    throw new ApiError(503, 'The storefront return URL is not configured.');
  }

  const orderService = OrderService();
  const order = await orderService.createOrder({
    userId: req.user.id,
    user: req.user,
    shippingData: req.body.shipping,
    notes: req.body.notes,
    paymentMethod: 'stripe'
  });

  try {
    const session = await paymentService.createCheckoutSession({
      order,
      clientUrl: process.env.CLIENT_URL
    });
    return sendSuccess(res, 201, 'Secure checkout session created.', { order, session });
  } catch (error) {
    await orderService.cancelOrder({
      orderId: order.id,
      userId: req.user.id,
      reason: 'Payment session could not be created.'
    });
    throw error;
  }
});

const webhook = asyncHandler(async (req, res) => {
  const result = await PaymentService().processWebhook(
    req.body,
    req.get('stripe-signature')
  );
  return res.status(200).json(result);
});

const refundOrder = asyncHandler(async (req, res) => {
  const result = await PaymentService().refundOrder(req.params.id, req.user.id);
  return sendSuccess(res, 200, 'Refund request submitted to Stripe.', result);
});

module.exports = { createCheckoutSession, webhook, refundOrder };
