import { createRequire } from 'node:module';
import { afterEach, describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const errorMiddleware = require('../middleware/errorMiddleware');

describe('error middleware', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns BAD_REQUEST for malformed JSON bodies', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const response = {
      status: vi.fn(function (statusCode) {
        this.statusCode = statusCode;
        return this;
      }),
      json: vi.fn(function (body) {
        this.body = body;
        return this;
      })
    };

    errorMiddleware(
      Object.assign(new SyntaxError('invalid JSON'), { type: 'entity.parse.failed' }),
      {},
      response,
      vi.fn()
    );

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.body).toMatchObject({
      success: false,
      code: 'BAD_REQUEST'
    });
  });
});
