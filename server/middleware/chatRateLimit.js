const ApiError = require('../utils/ApiError');

const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 20;
const MAX_CLIENTS = 5000;
const CLEANUP_INTERVAL_MS = 60 * 1000;
const requestsByClient = new Map();
let lastCleanup = 0;

function chatRateLimit(req, res, next) {
  const now = Date.now();
  if (now - lastCleanup >= CLEANUP_INTERVAL_MS) {
    for (const [client, record] of requestsByClient) {
      if (now - record.windowStart >= WINDOW_MS) requestsByClient.delete(client);
    }
    lastCleanup = now;
  }

  const clientIp = req.ip || req.socket?.remoteAddress || 'unknown';
  const endpoint = `${req.baseUrl || ''}${req.route?.path || req.path || ''}`;
  const client = `${clientIp}:${endpoint}`;
  let record = requestsByClient.get(client);
  if (!record || now - record.windowStart >= WINDOW_MS) {
    record = { count: 0, windowStart: now };
  }
  if (record.count >= MAX_REQUESTS) {
    res.set('Retry-After', String(Math.ceil((record.windowStart + WINDOW_MS - now) / 1000)));
    console.warn('[chat] rate limit exceeded');
    const error = new ApiError(429, 'Too many chat requests. Please wait a few minutes and try again.');
    error.publicCode = 'RATE_LIMITED';
    return next(error);
  }
  if (!requestsByClient.has(client) && requestsByClient.size >= MAX_CLIENTS) {
    const oldestClient = requestsByClient.keys().next().value;
    if (oldestClient) requestsByClient.delete(oldestClient);
  }

  record.count += 1;
  requestsByClient.set(client, record);
  return next();
}

module.exports = chatRateLimit;
