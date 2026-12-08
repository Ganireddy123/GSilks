const db = require('../db/db.js');
const pool = db.pool;
const ApiError = require('../utils/ApiError');
const getSafeErrorMessage = require('../utils/safeErrorMessage');

const slugifyProductName = (name) => String(name)
  .normalize('NFKD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '') || 'product';

const isTruthy = (value) => value === true || value === 1 || value === '1' || value === 'true';

const generateUniqueProductValue = async (column, base, maxLength) => {
  let attempt = 1;
  while (true) {
    const suffix = attempt === 1 ? '' : `-${attempt}`;
    const candidate = `${base.slice(0, maxLength - suffix.length)}${suffix}`;
    const rows = await db.query(`SELECT id FROM products WHERE ${column} = ? LIMIT 1`, [candidate]);
    if (!rows.length) return candidate;
    attempt += 1;
  }
};

const ProductService = () => {
const sanitizeProduct = (product) => {
  if (!product) return null;
  const images = Array.isArray(product.images)
    ? product.images
    : typeof product.images === 'string'
      ? JSON.parse(product.images || '[]')
      : [];
  return {
    ...product,
    price: Number(product.price),
    original_price: Number(product.original_price ?? product.compare_at_price),
    compare_at_price: Number(product.compare_at_price ?? product.original_price),
    stock: Number(product.stock ?? product.stock_quantity),
    stock_quantity: Number(product.stock_quantity ?? product.stock),
    fabric: product.fabric || product.material || '',
    material: product.material || product.fabric || '',
    images: images.length ? images : product.image_url ? [product.image_url] : [],
    status: product.status || (Number(product.is_active) ? 'active' : 'archived')
  };
};

const getAllProducts = async (DATA = {}) => {
  const filters = DATA;
  const {
    search = '',
    category,
    minPrice,
    maxPrice,
    featured,
    isNewArrival,
    occasion,
    color,
    sort = 'newest',
    page = 1,
    limit = 12,
    activeOnly = true,
    inStockOnly = false,
    ids
  } = filters;

  const offset = (Number(page) - 1) * Number(limit);
  const params = [];
  const whereClauses = [];

  if (activeOnly) {
    whereClauses.push("p.is_active = 1 AND p.status = 'active'");
  }

  if (inStockOnly) {
    whereClauses.push('p.stock_quantity > 0');
  }

  if (Array.isArray(ids)) {
    const safeIds = ids
      .map(Number)
      .filter((id) => Number.isSafeInteger(id) && id > 0)
      .slice(0, 6);
    if (safeIds.length) {
      whereClauses.push(`p.id IN (${safeIds.map(() => '?').join(', ')})`);
      params.push(...safeIds);
    } else {
      whereClauses.push('1 = 0');
    }
  }

  if (search) {
    whereClauses.push('(p.name LIKE ? OR p.sku LIKE ? OR p.description LIKE ? OR p.material LIKE ? OR p.fabric LIKE ? OR p.weave LIKE ? OR p.color LIKE ?)');
    const searchValue = `%${search}%`;
    params.push(searchValue, searchValue, searchValue, searchValue, searchValue, searchValue, searchValue);
  }

  if (category) {
    whereClauses.push('c.slug = ?');
    params.push(category);
  }

  if (occasion) {
    whereClauses.push('p.occasion = ?');
    params.push(occasion);
  }

  if (color) {
    whereClauses.push('LOWER(p.color) LIKE ?');
    params.push(`%${String(color).toLowerCase()}%`);
  }

  if (minPrice !== undefined && minPrice !== null && minPrice !== '') {
    whereClauses.push('p.price >= ?');
    params.push(Number(minPrice));
  }

  if (maxPrice !== undefined && maxPrice !== null && maxPrice !== '') {
    whereClauses.push('p.price <= ?');
    params.push(Number(maxPrice));
  }

  if (featured !== undefined && featured !== null && featured !== '') {
    whereClauses.push('p.is_featured = ?');
    params.push(featured === true || featured === 'true' ? 1 : 0);
  }

  if (isNewArrival !== undefined && isNewArrival !== null && isNewArrival !== '') {
    whereClauses.push('p.is_new_arrival = ?');
    params.push(isNewArrival === true || isNewArrival === 'true' ? 1 : 0);
  }

  const whereSQL = whereClauses.length ? `WHERE ${whereClauses.join(' AND ')}` : '';

  const countRows = await db.query(
    `SELECT COUNT(*) as total FROM products p LEFT JOIN categories c ON c.id = p.category_id ${whereSQL}`,
    params
  );

  const totalItems = Number(countRows[0].total);
  const totalPages = Math.max(1, Math.ceil(totalItems / Number(limit)) || 1);

  const sortBy = {
    newest: 'p.created_at DESC',
    price_asc: 'p.price ASC',
    price_desc: 'p.price DESC'
  }[sort] || 'p.created_at DESC';
  const query = `
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    ${whereSQL}
    ORDER BY ${sortBy}
    LIMIT ? OFFSET ?
  `;

  const rows = await db.query(query, [...params, Number(limit), offset]);

  return {
    items: rows.map(sanitizeProduct),
    pagination: {
      page: Number(page),
      limit: Number(limit),
      totalItems,
      totalPages,
      hasNextPage: Number(page) < totalPages,
      hasPreviousPage: Number(page) > 1
    }
  };
};

const getProductById = async (DATA) => {
  const rows = await db.query(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE (p.id = ? OR p.slug = ?) LIMIT 1`,
    [DATA.id, DATA.id]
  );

  if (!rows.length) {
    throw new ApiError(404, 'Product not found.', ['The requested product does not exist.']);
  }

  return sanitizeProduct(rows[0]);
};

const getProductsByCategoryId = async (DATA) => {
  const rows = await db.query(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
     FROM products p
     INNER JOIN categories c ON c.id = p.category_id
     WHERE p.category_id = ? AND p.is_active = 1 AND p.status = 'active' AND c.is_active = 1
     ORDER BY p.created_at DESC`,
    [DATA.categoryId]
  );

  return rows.map(sanitizeProduct);
};

const createProduct = async (DATA) => {
  const {
    category_id,
    name,
    description,
    price,
    original_price,
    stock,
    image_url,
    material,
    color,
    saree_length,
    blouse_piece,
    is_featured,
    is_active
  } = DATA;

  if (!category_id || !name || !price) {
    throw new ApiError(400, 'Category, name, and price are required.', ['Missing required product fields.']);
  }

  const productPrice = Number(price);
  if (Number.isNaN(productPrice) || productPrice <= 0) {
    throw new ApiError(400, 'Product price must be greater than zero.', ['Price is invalid.']);
  }

  const productStock = Number(DATA.stock_quantity ?? stock ?? 0);
  const compareAtPrice = Number(DATA.compare_at_price ?? original_price ?? productPrice);
  if (Number.isNaN(productStock) || productStock < 0) {
    throw new ApiError(400, 'Product stock must be zero or greater.', ['Stock is invalid.']);
  }
  if (!Array.isArray(DATA.images) || DATA.images.length < 1 || DATA.images.length > 6) {
    throw new ApiError(400, 'Add between 1 and 6 product images.');
  }
  if (!Number.isFinite(compareAtPrice) || compareAtPrice < productPrice) {
    throw new ApiError(400, 'Compare-at price must be greater than or equal to the selling price.');
  }
  if (DATA.weight_grams !== undefined && DATA.weight_grams !== '' && (!Number.isInteger(Number(DATA.weight_grams)) || Number(DATA.weight_grams) < 0)) {
    throw new ApiError(400, 'Weight must be a non-negative whole number of grams.');
  }

  try {
    const nameSlug = slugifyProductName(name);
    const slug = await generateUniqueProductValue('slug', nameSlug, 300);
    const skuBase = `GS-${String(category_id).padStart(3, '0')}-${nameSlug.toUpperCase()}`;
    const sku = await generateUniqueProductValue('sku', skuBase, 100);
    const result = await db.query(
      `INSERT INTO products (
        category_id, name, slug, sku, description, price, original_price, stock,
        image_url, material, color, saree_length, blouse_piece, is_featured, is_active,
        fabric, weave, occasion, compare_at_price, stock_quantity, images, is_new_arrival,
        care_instructions, weight_grams, status,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        Number(category_id),
        String(name).trim(),
        String(slug).trim(),
        String(sku).trim(),
        description || '',
        productPrice,
        compareAtPrice,
        productStock,
        image_url || '',
        material || '',
        color || '',
        saree_length || '',
        blouse_piece || '',
        isTruthy(is_featured) ? 1 : 0,
        is_active !== undefined && !isTruthy(is_active) ? 0 : 1,
        DATA.fabric || DATA.material || material || '',
        DATA.weave || '',
        DATA.occasion || '',
        compareAtPrice,
        productStock,
        JSON.stringify(Array.isArray(DATA.images) && DATA.images.length ? DATA.images : (image_url ? [image_url] : [])),
        isTruthy(DATA.is_new_arrival) ? 1 : 0,
        DATA.care_instructions || '',
        DATA.weight_grams ? Number(DATA.weight_grams) : null,
        DATA.status || (is_active === false ? 'archived' : 'active')
      ]
    );

    return await getProductById({ id: result.insertId });
  } catch (error) {
    const safeMessage = getSafeErrorMessage(error.message);
    console.error('DATABASE IMAGE INSERT ERROR:', safeMessage);
    if (error.code === 'ER_DUP_ENTRY') {
      throw new ApiError(409, 'A product with this slug or SKU already exists.', ['Duplicate product identifier.']);
    }
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      throw new ApiError(400, 'Category not found.', ['The selected category does not exist.']);
    }
    const databaseError = new ApiError(500, safeMessage);
    databaseError.exposeSafeMessage = true;
    throw databaseError;
  }
};

const updateProduct = async (DATA) => {
  const { id, ...payload } = DATA;
  const existing = await getProductById({ id });

  const merged = {
    category_id: payload.category_id ?? existing.category_id,
    name: payload.name ?? existing.name,
    slug: payload.slug ?? existing.slug,
    sku: payload.sku ?? existing.sku,
    description: payload.description ?? existing.description,
    price: payload.price ?? existing.price,
    original_price: payload.original_price ?? existing.original_price,
    stock: payload.stock ?? existing.stock,
    image_url: payload.image_url && String(payload.image_url).trim() ? payload.image_url : existing.image_url,
    material: payload.material ?? existing.material,
    fabric: payload.fabric ?? existing.fabric ?? existing.material,
    weave: payload.weave ?? existing.weave,
    occasion: payload.occasion ?? existing.occasion,
    color: payload.color ?? existing.color,
    saree_length: payload.saree_length ?? existing.saree_length,
    blouse_piece: payload.blouse_piece ?? existing.blouse_piece,
    is_featured: payload.is_featured !== undefined ? (isTruthy(payload.is_featured) ? 1 : 0) : existing.is_featured,
    is_active: payload.is_active !== undefined
      ? (isTruthy(payload.is_active) ? 1 : 0)
      : payload.status !== undefined ? (payload.status === 'active' ? 1 : 0) : existing.is_active,
    compare_at_price: payload.compare_at_price ?? payload.original_price ?? existing.compare_at_price ?? existing.original_price,
    stock_quantity: payload.stock_quantity ?? payload.stock ?? existing.stock_quantity ?? existing.stock,
    images: payload.images ?? existing.images,
    is_new_arrival: payload.is_new_arrival !== undefined ? (isTruthy(payload.is_new_arrival) ? 1 : 0) : existing.is_new_arrival,
    care_instructions: payload.care_instructions ?? existing.care_instructions,
    weight_grams: payload.weight_grams ?? existing.weight_grams,
    status: payload.status ?? (payload.is_active === false ? 'archived' : existing.status)
  };

  if (!Number.isFinite(Number(merged.price)) || Number(merged.price) <= 0) {
    throw new ApiError(400, 'Product price must be greater than zero.');
  }
  if (!Number.isFinite(Number(merged.stock)) || Number(merged.stock) < 0) {
    throw new ApiError(400, 'Product stock must be zero or greater.');
  }
  if (!Number.isFinite(Number(merged.compare_at_price)) || Number(merged.compare_at_price) < Number(merged.price)) {
    throw new ApiError(400, 'Compare-at price must be greater than or equal to the selling price.');
  }
  if (!['active', 'draft', 'archived'].includes(merged.status)) {
    throw new ApiError(400, 'Product status must be active, draft, or archived.');
  }
  if (merged.weight_grams !== undefined && merged.weight_grams !== null && merged.weight_grams !== ''
    && (!Number.isInteger(Number(merged.weight_grams)) || Number(merged.weight_grams) < 0)) {
    throw new ApiError(400, 'Weight must be a non-negative whole number of grams.');
  }

  try {
    await db.query(
      `UPDATE products SET
        category_id = ?, name = ?, slug = ?, sku = ?, description = ?, price = ?,
        original_price = ?, stock = ?, image_url = ?, material = ?, color = ?,
        saree_length = ?, blouse_piece = ?, is_featured = ?, is_active = ?,
        fabric = ?, weave = ?, occasion = ?, compare_at_price = ?, stock_quantity = ?,
        images = ?, is_new_arrival = ?, care_instructions = ?, weight_grams = ?, status = ?, updated_at = NOW()
      WHERE id = ?`,
      [
        Number(merged.category_id),
        String(merged.name).trim(),
        String(merged.slug).trim(),
        String(merged.sku).trim(),
        merged.description || '',
        Number(merged.price),
        Number(merged.original_price ?? merged.price),
        Number(merged.stock),
        merged.image_url || '',
        merged.material || '',
        merged.color || '',
        merged.saree_length || '',
        merged.blouse_piece || '',
        merged.is_featured,
        merged.is_active,
        merged.fabric || '',
        merged.weave || '',
        merged.occasion || '',
        Number(merged.compare_at_price ?? merged.price),
        Number(merged.stock_quantity),
        JSON.stringify(Array.isArray(merged.images) ? merged.images : (merged.image_url ? [merged.image_url] : [])),
        merged.is_new_arrival ? 1 : 0,
        merged.care_instructions || '',
        merged.weight_grams ? Number(merged.weight_grams) : null,
        merged.status || (merged.is_active ? 'active' : 'archived'),
        id
      ]
    );

    return await getProductById({ id });
  } catch (error) {
    const safeMessage = getSafeErrorMessage(error.message);
    console.error('DATABASE IMAGE UPDATE ERROR:', safeMessage);
    if (error.code === 'ER_DUP_ENTRY') {
      throw new ApiError(409, 'A product with this slug or SKU already exists.', ['Duplicate product identifier.']);
    }
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      throw new ApiError(400, 'Category not found.', ['The selected category does not exist.']);
    }
    const databaseError = new ApiError(500, safeMessage);
    databaseError.exposeSafeMessage = true;
    throw databaseError;
  }
};

const deleteProduct = async (DATA) => {
  const { id } = DATA;
  const existing = await getProductById({ id });

  await db.query('DELETE FROM products WHERE id = ?', [id]);
  return { deletedId: existing.id, deletedName: existing.name };
};

const setProductActivity = async (DATA) => {
  const { id, isActive } = DATA;
  const product = await getProductById({ id });
  await db.query('UPDATE products SET is_active = ?, updated_at = NOW() WHERE id = ?', [isActive ? 1 : 0, id]);
  return { ...product, is_active: isActive ? 1 : 0 };
};

return {
  getAllProducts,
  getProductById,
  getProductsByCategoryId,
  createProduct,
  updateProduct,
  deleteProduct,
  setProductActivity
};
};

module.exports = ProductService;
