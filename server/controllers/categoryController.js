const asyncHandler = require('../utils/asyncHandler');
const categoryService = require('../services/categoryService');
const { uploadCategoryImage } = require('../services/uploadService');
const { sendSuccess } = require('../utils/responseHandler');

const normalizeCategoryPayload = async (req) => {
  const payload = { ...req.body };
  if (req.file) payload.image_url = await uploadCategoryImage(req.file);
  if (typeof payload.is_active === 'string') {
    payload.is_active = ['true', '1', 'yes', 'on'].includes(payload.is_active.trim().toLowerCase());
  }
  return payload;
};

const getAllCategories = asyncHandler(async (req, res) => {
  const service = categoryService();
  const categories = await service.getAllCategories({ isActiveOnly: true });
  return sendSuccess(res, 200, 'Categories retrieved successfully.', { categories });
});

const getCategoryById = asyncHandler(async (req, res) => {
  const service = categoryService();
  const category = await service.getCategoryById({ id: req.params.id });
  return sendSuccess(res, 200, 'Category retrieved successfully.', { category });
});

const createCategory = asyncHandler(async (req, res) => {
  const service = categoryService();
  const category = await service.createCategory(await normalizeCategoryPayload(req));
  return sendSuccess(res, 201, 'Category created successfully.', { category });
});

const updateCategory = asyncHandler(async (req, res) => {
  const service = categoryService();
  const payload = await normalizeCategoryPayload(req);
  const category = await service.updateCategory({ ...payload, id: req.params.id });
  return sendSuccess(res, 200, 'Category updated successfully.', { category });
});

const deleteCategory = asyncHandler(async (req, res) => {
  const service = categoryService();
  const result = await service.deleteCategory({ id: req.params.id });
  return sendSuccess(res, 200, 'Category deleted successfully.', { deletedCategory: result });
});

module.exports = {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory
};
