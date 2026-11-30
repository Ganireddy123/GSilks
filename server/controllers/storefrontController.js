const asyncHandler = require('../utils/asyncHandler');
const StorefrontService = require('../services/storefrontService');
const { sendSuccess } = require('../utils/responseHandler');

const publicSettings = asyncHandler(async (req, res) => {
  const settings = await StorefrontService().getSettings();
  return sendSuccess(res, 200, 'Store settings retrieved successfully.', { settings });
});

const updateSettings = asyncHandler(async (req, res) => {
  const settings = await StorefrontService().updateSettings(req.body);
  return sendSuccess(res, 200, 'Store settings updated successfully.', { settings });
});

const subscribe = asyncHandler(async (req, res) => {
  const result = await StorefrontService().subscribe(req.body.email, req.body.source);
  return sendSuccess(res, 201, 'Subscription saved successfully.', result);
});

const getSubscribers = asyncHandler(async (req, res) => {
  const subscribers = await StorefrontService().getSubscribers(req.query.search);
  return sendSuccess(res, 200, 'Subscribers retrieved successfully.', { subscribers });
});

const deleteSubscriber = asyncHandler(async (req, res) => {
  const result = await StorefrontService().deleteSubscriber(req.params.id);
  return sendSuccess(res, 200, 'Subscriber removed successfully.', result);
});

const getAddresses = asyncHandler(async (req, res) => {
  const addresses = await StorefrontService().getAddresses(req.user.id);
  return sendSuccess(res, 200, 'Addresses retrieved successfully.', { addresses });
});

const createAddress = asyncHandler(async (req, res) => {
  const addresses = await StorefrontService().saveAddress(req.user.id, req.body);
  return sendSuccess(res, 201, 'Address saved successfully.', { addresses });
});

const updateAddress = asyncHandler(async (req, res) => {
  const addresses = await StorefrontService().saveAddress(req.user.id, req.body, req.params.id);
  return sendSuccess(res, 200, 'Address updated successfully.', { addresses });
});

const deleteAddress = asyncHandler(async (req, res) => {
  const addresses = await StorefrontService().deleteAddress(req.user.id, req.params.id);
  return sendSuccess(res, 200, 'Address deleted successfully.', { addresses });
});

const getWishlist = asyncHandler(async (req, res) => {
  const items = await StorefrontService().getWishlist(req.user.id);
  return sendSuccess(res, 200, 'Wishlist retrieved successfully.', { items });
});

const addWishlistItem = asyncHandler(async (req, res) => {
  const items = await StorefrontService().addWishlistItem(req.user.id, req.body.productId);
  return sendSuccess(res, 201, 'Wishlist updated successfully.', { items });
});

const removeWishlistItem = asyncHandler(async (req, res) => {
  const items = await StorefrontService().removeWishlistItem(req.user.id, req.params.productId);
  return sendSuccess(res, 200, 'Wishlist updated successfully.', { items });
});

module.exports = {
  publicSettings, updateSettings, subscribe, getSubscribers, deleteSubscriber,
  getAddresses, createAddress, updateAddress, deleteAddress, getWishlist,
  addWishlistItem, removeWishlistItem
};
