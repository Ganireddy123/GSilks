const db = require('../db/db.js');
const ApiError = require('../utils/ApiError');

const addressFields = [
  'label', 'full_name', 'phone', 'line1', 'line2', 'city', 'state', 'pincode', 'is_default'
];

const settingsFields = [
  'brand_name', 'tagline', 'brand_story', 'announcement', 'whatsapp_number', 'support_email',
  'support_phone', 'instagram_url', 'shipping_fee', 'free_shipping_threshold',
  'order_prefix', 'shipping_policy', 'return_policy', 'privacy_policy', 'terms_text'
];

const StorefrontService = () => {
  const getSettings = async () => {
    const rows = await db.query('SELECT * FROM store_settings WHERE id = 1');
    if (!rows.length) throw new ApiError(500, 'Store settings have not been initialized.');
    return rows[0];
  };

  const updateSettings = async (updates) => {
    const fields = settingsFields.filter((field) => updates[field] !== undefined);
    if (fields.some((field) => ['shipping_fee', 'free_shipping_threshold'].includes(field)
      && (!Number.isFinite(Number(updates[field])) || Number(updates[field]) < 0))) {
      throw new ApiError(400, 'Shipping values must be valid non-negative amounts.');
    }
    if (fields.length) {
      await db.query(
        `UPDATE store_settings SET ${fields.map((field) => `\`${field}\` = ?`).join(', ')} WHERE id = 1`,
        fields.map((field) => updates[field])
      );
    }
    return getSettings();
  };

  const subscribe = async (email, source = 'footer') => {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      throw new ApiError(400, 'Enter a valid email address.');
    }
    await db.query(
      'INSERT INTO newsletter_subscribers (email, source) VALUES (?, ?) ON DUPLICATE KEY UPDATE email = VALUES(email)',
      [normalizedEmail, String(source).slice(0, 80)]
    );
    return { subscribed: true };
  };

  const getSubscribers = async (search = '') => db.query(
    `SELECT id, email, source, created_at FROM newsletter_subscribers
     WHERE email LIKE ? ORDER BY created_at DESC`,
    [`%${String(search).trim()}%`]
  );

  const deleteSubscriber = async (id) => {
    const result = await db.query('DELETE FROM newsletter_subscribers WHERE id = ?', [id]);
    if (!result.affectedRows) throw new ApiError(404, 'Subscriber not found.');
    return { id };
  };

  const getAddresses = async (userId) => db.query(
    'SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, updated_at DESC',
    [userId]
  );

  const saveAddress = async (userId, address, addressId = null) => {
    for (const field of ['full_name', 'phone', 'line1', 'city', 'state', 'pincode']) {
      if (!String(address[field] || '').trim()) throw new ApiError(400, `${field} is required.`);
    }
    const connection = await db.pool.getConnection();
    try {
      await connection.beginTransaction();
      const [existingAddresses] = await connection.execute(
        'SELECT id FROM addresses WHERE user_id = ? ORDER BY created_at ASC',
        [userId]
      );
      if (!addressId && existingAddresses.length === 0) address.is_default = true;
      if (address.is_default) {
        await connection.execute('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [userId]);
      }

      if (addressId) {
        const [ownedRows] = await connection.execute(
          'SELECT id FROM addresses WHERE id = ? AND user_id = ?',
          [addressId, userId]
        );
        if (!ownedRows.length) throw new ApiError(404, 'Address not found.');
        await connection.execute(
          `UPDATE addresses SET ${addressFields.map((field) => `\`${field}\` = ?`).join(', ')},
           updated_at = NOW() WHERE id = ? AND user_id = ?`,
          [...addressFields.map((field) => address[field] ?? (field === 'is_default' ? 0 : '')),
            addressId, userId]
        );
      } else {
        const fields = addressFields;
        await connection.execute(
          `INSERT INTO addresses (user_id, ${fields.map((field) => `\`${field}\``).join(', ')})
           VALUES (?, ${fields.map(() => '?').join(', ')})`,
          [userId, ...fields.map((field) => address[field] ?? (field === 'is_default' ? 0 : ''))]
        );
      }
      const [rows] = await connection.execute(
        'SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, updated_at DESC',
        [userId]
      );
      await connection.commit();
      return rows;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  };

  const deleteAddress = async (userId, addressId) => {
    const connection = await db.pool.getConnection();
    try {
      await connection.beginTransaction();
      const [rows] = await connection.execute(
        'SELECT id, is_default FROM addresses WHERE id = ? AND user_id = ? FOR UPDATE',
        [addressId, userId]
      );
      if (!rows.length) throw new ApiError(404, 'Address not found.');
      await connection.execute('DELETE FROM addresses WHERE id = ? AND user_id = ?', [addressId, userId]);
      if (Number(rows[0].is_default)) {
        await connection.execute(
          `UPDATE addresses SET is_default = 1 WHERE user_id = ?
           ORDER BY updated_at DESC LIMIT 1`,
          [userId]
        );
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
    return getAddresses(userId);
  };

  const getWishlist = async (userId) => db.query(
    `SELECT w.id, w.product_id, p.name AS product_name, p.slug AS product_slug,
            p.price, p.compare_at_price, p.stock_quantity, p.images, p.image_url,
            p.fabric, p.status
     FROM wishlist_items w JOIN products p ON p.id = w.product_id
     WHERE w.user_id = ? ORDER BY w.created_at DESC`,
    [userId]
  );

  const addWishlistItem = async (userId, productId) => {
    const products = await db.query(
      `SELECT id FROM products WHERE id = ? AND status = 'active' AND is_active = 1 LIMIT 1`,
      [productId]
    );
    if (!products.length) throw new ApiError(404, 'This saree is not available to save.');
    await db.query(
      `INSERT INTO wishlist_items (user_id, product_id) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE product_id = VALUES(product_id)`,
      [userId, productId]
    );
    return getWishlist(userId);
  };

  const removeWishlistItem = async (userId, productId) => {
    await db.query('DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?', [userId, productId]);
    return getWishlist(userId);
  };

  return {
    getSettings, updateSettings, subscribe, getSubscribers, deleteSubscriber,
    getAddresses, saveAddress, deleteAddress, getWishlist, addWishlistItem, removeWishlistItem
  };
};

module.exports = StorefrontService;
