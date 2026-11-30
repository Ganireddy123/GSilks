const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const controller = require('../controllers/storefrontController');

const StorefrontRoutes = () => {
  const router = express.Router();

  router.get('/settings', controller.publicSettings);
  router.post('/newsletter', controller.subscribe);

  router.get('/addresses', authMiddleware, controller.getAddresses);
  router.post('/addresses', authMiddleware, controller.createAddress);
  router.put('/addresses/:id', authMiddleware, controller.updateAddress);
  router.delete('/addresses/:id', authMiddleware, controller.deleteAddress);

  router.get('/wishlist', authMiddleware, controller.getWishlist);
  router.post('/wishlist', authMiddleware, controller.addWishlistItem);
  router.delete('/wishlist/:productId', authMiddleware, controller.removeWishlistItem);

  router.put('/admin/settings', authMiddleware, authorizeRoles('ADMIN'), controller.updateSettings);
  router.get('/admin/subscribers', authMiddleware, authorizeRoles('ADMIN'), controller.getSubscribers);
  router.delete('/admin/subscribers/:id', authMiddleware, authorizeRoles('ADMIN'), controller.deleteSubscriber);

  return router;
};

module.exports = StorefrontRoutes;
