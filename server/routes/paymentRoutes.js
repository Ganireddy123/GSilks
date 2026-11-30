const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const validateMiddleware = require('../middleware/validateMiddleware');
const { createCheckoutSession, refundOrder } = require('../controllers/paymentController');

const PaymentRoutes = () => {
  const router = express.Router();
  router.post('/checkout-session', authMiddleware, validateMiddleware({
    shipping: { required: true, type: 'object' },
    'shipping.shipping_name': { required: true, type: 'string' },
    'shipping.shipping_phone': { required: true, type: 'string' },
    'shipping.shipping_address_line1': { required: true, type: 'string' },
    'shipping.shipping_city': { required: true, type: 'string' },
    'shipping.shipping_state': { required: true, type: 'string' },
    'shipping.shipping_postal_code': { required: true, type: 'string' },
    'shipping.shipping_country': { required: true, type: 'string' }
  }), createCheckoutSession);
  router.post('/admin/orders/:id/refund', authMiddleware, authorizeRoles('ADMIN'), refundOrder);
  return router;
};

module.exports = PaymentRoutes;
