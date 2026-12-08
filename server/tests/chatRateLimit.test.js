import { createRequire } from 'node:module';
import { describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const chatRateLimit = require('../middleware/chatRateLimit');

describe('chat rate limit', () => {
  it('uses the client IP and maintains separate message and translation limits', () => {
    const request = (path, ip = '198.51.100.70', remoteAddress = '127.0.0.1') => ({
      ip,
      socket: { remoteAddress },
      baseUrl: '/api/chat',
      route: { path }
    });
    const check = (req) => {
      const response = { set: vi.fn() };
      let error;
      chatRateLimit(req, response, (nextError) => {
        error = nextError;
      });
      return { error, response };
    };

    for (let count = 0; count < 20; count += 1) {
      expect(check(request('/message')).error).toBeUndefined();
    }

    expect(check(request('/translate')).error).toBeUndefined();
    const limited = check(request('/message', '198.51.100.70', '203.0.113.99'));

    expect(limited.error).toMatchObject({ statusCode: 429, publicCode: 'RATE_LIMITED' });
    expect(limited.response.set).toHaveBeenCalledWith('Retry-After', expect.any(String));
  });
});
