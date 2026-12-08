import { createRequire } from 'node:module';
import { describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const { createChatCatalogService } = require('../services/chatCatalogService');

describe('chat catalog service', () => {
  it('queries active in-stock products for collections, fabrics, and selling price ranges', async () => {
    const query = vi.fn()
      .mockResolvedValueOnce([{ name: 'Kanchipuram', product_count: 2 }])
      .mockResolvedValueOnce([{ fabric: 'Pure Silk' }, { fabric: 'Soft Silk' }])
      .mockResolvedValueOnce([{ min_price: '1500.00', max_price: '25000.00', product_count: 2 }]);
    const service = createChatCatalogService({ query });

    await expect(service.getCatalogInsights()).resolves.toEqual({
      categories: [{ name: 'Kanchipuram', productCount: 2 }],
      fabrics: ['Pure Silk', 'Soft Silk'],
      prices: { min: 1500, max: 25000, productCount: 2 }
    });

    expect(query).toHaveBeenCalledTimes(3);
    for (const [statement, parameters] of query.mock.calls) {
      expect(statement).toContain("p.is_active = 1 AND p.status = 'active' AND p.stock_quantity > 0");
      expect(parameters).toEqual([]);
    }
    expect(query.mock.calls[0][0]).toContain('FROM categories c');
    expect(query.mock.calls[1][0]).toContain('p.fabric');
    expect(query.mock.calls[2][0]).toContain('MIN(p.price)');
    expect(query.mock.calls[2][0]).toContain('MAX(p.price)');
  });

  it('keeps empty-catalog price values empty instead of inventing a price', async () => {
    const query = vi.fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ min_price: null, max_price: null, product_count: 0 }]);
    const service = createChatCatalogService({ query });

    await expect(service.getCatalogInsights()).resolves.toMatchObject({
      categories: [],
      fabrics: [],
      prices: { min: null, max: null, productCount: 0 }
    });
  });
});
