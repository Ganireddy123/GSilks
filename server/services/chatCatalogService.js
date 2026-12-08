const db = require('../db/db');

const activeProductPredicate = "p.is_active = 1 AND p.status = 'active' AND p.stock_quantity > 0";

function createChatCatalogService({ query = db.query } = {}) {
  const getCatalogInsights = async () => {
    const startedAt = Date.now();
    const [categories, fabrics, prices] = await Promise.all([
      query(
        `SELECT c.name, COUNT(p.id) AS product_count
         FROM categories c
         INNER JOIN products p ON p.category_id = c.id AND ${activeProductPredicate}
         WHERE c.is_active = 1
         GROUP BY c.id, c.name
         ORDER BY c.sort_order, c.name`,
        []
      ),
      query(
        `SELECT DISTINCT COALESCE(NULLIF(TRIM(p.fabric), ''), NULLIF(TRIM(p.material), '')) AS fabric
         FROM products p
         WHERE ${activeProductPredicate}
           AND COALESCE(NULLIF(TRIM(p.fabric), ''), NULLIF(TRIM(p.material), '')) IS NOT NULL
         ORDER BY fabric`,
        []
      ),
      query(
        `SELECT MIN(p.price) AS min_price, MAX(p.price) AS max_price, COUNT(*) AS product_count
         FROM products p
         WHERE ${activeProductPredicate}`,
        []
      )
    ]);

    console.info('[chat] catalog query completed', {
      durationMs: Date.now() - startedAt,
      categories: categories.length,
      fabrics: fabrics.length,
      inStockProducts: Number(prices[0]?.product_count || 0)
    });

    return {
      categories: categories.map((entry) => ({
        name: String(entry.name),
        productCount: Number(entry.product_count)
      })),
      fabrics: fabrics.map((entry) => String(entry.fabric)),
      prices: {
        min: prices[0]?.min_price === null || prices[0]?.min_price === undefined
          ? null
          : Number(prices[0].min_price),
        max: prices[0]?.max_price === null || prices[0]?.max_price === undefined
          ? null
          : Number(prices[0].max_price),
        productCount: Number(prices[0]?.product_count || 0)
      }
    };
  };

  return { getCatalogInsights };
}

module.exports = { createChatCatalogService, getCatalogInsights: createChatCatalogService().getCatalogInsights };
