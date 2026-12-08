const asyncHandler = require('../utils/asyncHandler');
const ProductService = require('../services/productService');
const { uploadProductImage } = require('../services/uploadService');
const { sendSuccess } = require('../utils/responseHandler');
const ApiError = require('../utils/ApiError');

const getAllProducts = asyncHandler(async (req, res) => {
  const filters = {
    search: req.query.search,
    category: req.query.category,
    minPrice: req.query.minPrice,
    maxPrice: req.query.maxPrice,
    featured: req.query.featured,
    isNewArrival: req.query.isNewArrival,
    occasion: req.query.occasion,
    color: req.query.color,
    sort: req.query.sort,
    page: Number(req.query.page) || 1,
    limit: Number(req.query.limit) || 12,
    activeOnly: true
  };

  const service = ProductService();
  const result = await service.getAllProducts(filters);
  return sendSuccess(res, 200, 'Products retrieved successfully.', result);
});

const getProductById = asyncHandler(async (req, res) => {
  const service = ProductService();
  const product = await service.getProductById({ id: req.params.id });
  return sendSuccess(res, 200, 'Product retrieved successfully.', { product });
});

const getProductsByCategory = asyncHandler(async (req, res) => {
  const service = ProductService();
  const products = await service.getProductsByCategoryId({ categoryId: req.params.id });
  return sendSuccess(res, 200, 'Category products retrieved successfully.', { products });
});

const searchProducts = asyncHandler(async (req, res) => {
  const service = ProductService();
  const result = await service.getAllProducts({
    search: req.query.search || '',
    category: req.query.category,
    minPrice: req.query.minPrice,
    maxPrice: req.query.maxPrice,
    featured: req.query.featured,
    isNewArrival: req.query.isNewArrival,
    occasion: req.query.occasion,
    color: req.query.color,
    sort: req.query.sort,
    page: Number(req.query.page) || 1,
    limit: Number(req.query.limit) || 12,
    activeOnly: true
  });
  return sendSuccess(res, 200, 'Product search completed successfully.', result);
});

const parseImages = (value, fallback = []) => {
  if (Array.isArray(value)) return value.filter((image) => typeof image === 'string' && image.trim());
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.filter((image) => typeof image === 'string' && image.trim());
    } catch {
      return [value.trim()];
    }
  }
  return fallback;
};

const parseImageOrder = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    throw new ApiError(400, 'Image ordering is invalid.');
  }
  throw new ApiError(400, 'Image ordering is invalid.');
};

const orderProductImages = (incomingImages, uploaded, imageOrder) => {
  let orderedImages;
  if (imageOrder) {
    const usedUploads = new Set();
    orderedImages = imageOrder.map((entry) => {
      if (entry?.type === 'saved' && typeof entry.url === 'string' && incomingImages.includes(entry.url)) {
        return entry.url;
      }
      if (entry?.type === 'upload' && Number.isInteger(entry.index) && uploaded[entry.index]) {
        usedUploads.add(entry.index);
        return uploaded[entry.index];
      }
      throw new ApiError(400, 'Image ordering contains an invalid image reference.');
    });
    if (usedUploads.size !== uploaded.length) {
      throw new ApiError(400, 'Every uploaded image must have an order position.');
    }
  } else {
    orderedImages = [...incomingImages, ...uploaded];
  }
  const images = orderedImages.filter((image, index, list) => list.indexOf(image) === index);
  if (images.length > 6) {
    throw new ApiError(400, 'A product can have up to 6 images.');
  }
  return images;
};

const resolveProductImages = async (req, existing = null) => {
  const uploaded = await Promise.all((req.productImageFiles || (req.file ? [req.file] : [])).map(uploadProductImage));
  const currentImages = existing?.images?.length ? existing.images : (existing?.image_url ? [existing.image_url] : []);
  const incomingImages = parseImages(req.body.images, req.body.image_url ? [req.body.image_url] : currentImages);
  const imageOrder = parseImageOrder(req.body.imageOrder);
  return orderProductImages(incomingImages, uploaded, imageOrder);
};

const createProduct = asyncHandler(async (req, res) => {
  const images = await resolveProductImages(req);
  if (!images.length) {
    throw new ApiError(400, 'At least one product image is required.');
  }
  const service = ProductService();
  const product = await service.createProduct({
    ...req.body,
    images,
    image_url: images[0]
  });

  if (req.productImageFiles?.length || req.file) {
    console.log('PRODUCT IMAGE URL PERSISTED:', { operation: 'create', saved: Boolean(product.image_url) });
  }
  return sendSuccess(res, 201, 'Product created successfully.', { product });
});

const updateProduct = asyncHandler(async (req, res) => {
  const existingProduct = await ProductService().getProductById({ id: req.params.id });
  const images = await resolveProductImages(req, existingProduct);
  if (!images.length) {
    throw new ApiError(400, 'At least one product image is required.');
  }
  const updatePayload = {
    ...req.body,
    images,
    image_url: images[0]
  };

  const service = ProductService();
  const product = await service.updateProduct({ ...updatePayload, id: req.params.id });
  if (req.productImageFiles?.length || req.file) {
    console.log('PRODUCT IMAGE URL PERSISTED:', { operation: 'update', saved: Boolean(product.image_url) });
  }
  return sendSuccess(res, 200, 'Product updated successfully.', { product });
});

const deleteProduct = asyncHandler(async (req, res) => {
  const service = ProductService();
  const result = await service.deleteProduct({ id: req.params.id });
  return sendSuccess(res, 200, 'Product deleted successfully.', { deletedProduct: result });
});

module.exports = {
  getAllProducts,
  getProductById,
  getProductsByCategory,
  searchProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  orderProductImages,
  resolveProductImages
};
