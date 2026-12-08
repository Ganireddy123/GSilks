import { createRequire } from 'node:module';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const {
  answerCatalogQuestion,
  createChatService,
  createGeminiClient,
  generateWithRetry,
  generateWithFallback,
  getCatalogQuestion,
  isProductDisplayRequest,
  classifyIntent,
  isOutOfScope,
  isSecurityRequest,
  isGreetingMessage,
  buildSystemInstruction,
  validateGeminiConfiguration,
  getConfiguredFallback,
  extractModelReply
} = require('../services/chatService');

describe('chat service', () => {
  beforeEach(() => {
    vi.stubEnv('GEMINI_MODEL', 'gemini-2.5-flash');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('validates missing and malformed Gemini configuration without exposing credentials', () => {
    expect(validateGeminiConfiguration('', 'gemini-2.5-flash')).toEqual({
      valid: false,
      code: 'CONFIG_MISSING'
    });
    expect(validateGeminiConfiguration('test-key', 'not-a-model')).toEqual({
      valid: false,
      code: 'CONFIG_INVALID'
    });
    expect(validateGeminiConfiguration('test-key', 'gemini-2.5-flash', '')).toEqual({
      valid: true,
      model: 'gemini-2.5-flash'
    });
    expect(validateGeminiConfiguration('test-key', '')).toEqual({
      valid: false,
      code: 'CONFIG_MISSING'
    });
    expect(validateGeminiConfiguration(
      'test-key',
      'gemini-3.1-flash-lite',
      'gemini-3.1-flash'
    )).toEqual({
      valid: true,
      model: 'gemini-3.1-flash-lite',
      fallbackModel: 'gemini-3.1-flash'
    });
    expect(validateGeminiConfiguration(
      'test-key',
      'gemini-3.1-flash-lite',
      'gemini-3.1-flash-lite'
    )).toMatchObject({ valid: false, code: 'CONFIG_INVALID' });
  });

  it.each([
    ['Show red Kanchipuram sarees', [], 'product_search'],
    ['Show those with images', [{ role: 'user', text: 'Show silk sarees' }], 'product_followup'],
    ['blue?', [], 'unclear'],
    ['blue?', [{ role: 'user', text: 'Show sarees under ₹15,000' }], 'product_followup'],
    ['More blue sarees', [{ role: 'user', text: 'Show sarees under ₹15,000' }], 'product_followup'],
    ['How many types of sarees do you have?', [], 'category_info'],
    ['How long does delivery to Bangalore take?', [], 'delivery_info'],
    ['What is the return policy?', [], 'returns_policy'],
    ['How do I place an order?', [], 'order_help'],
    ['What is silk?', [], 'general_question'],
    ['Those with images', [], 'unclear']
  ])('classifies "%s" as %s', (message, history, intent) => {
    expect(classifyIntent(message, history)).toBe(intent);
  });

  it('uses the Gemini API minimum timeout with SDK retries disabled', () => {
    const GoogleGenAI = vi.fn(function (options) {
      this.options = options;
    });

    const client = createGeminiClient('test-key', GoogleGenAI);

    expect(client.options).toMatchObject({
      apiKey: 'test-key',
      httpOptions: {
        timeout: 15000,
        retryOptions: { attempts: 1 }
      }
    });
  });

  it('answers greetings without requiring Gemini or accessing the database', async () => {
    const getProducts = vi.fn();
    const getSettings = vi.fn();
    const generateContent = vi.fn();
    const service = createChatService({
      getProducts,
      getSettings,
      generateContent,
      getApiKey: () => undefined
    });

    await expect(service.sendMessage({ message: 'hi' })).resolves.toMatchObject({
      reply: expect.stringContaining('Namaste! What kind of saree'),
      products: []
    });
    expect(getProducts).not.toHaveBeenCalled();
    expect(getSettings).not.toHaveBeenCalled();
    expect(generateContent).not.toHaveBeenCalled();
    expect(isGreetingMessage('hi!')).toBe(true);

    await expect(service.sendMessage({ message: 'నమస్కారం', language: 'te' }))
      .resolves.toMatchObject({ reply: expect.stringContaining('నమస్కారం!') });
  });

  it('does not return a success-shaped product fallback when Gemini is not configured', async () => {
    const getProducts = vi.fn();
    const service = createChatService({
      getProducts,
      getApiKey: () => ''
    });

    await expect(service.sendMessage({ message: 'Show me red sarees' }))
      .rejects.toMatchObject({ statusCode: 503, publicCode: 'CONFIG_MISSING' });
    expect(getProducts).not.toHaveBeenCalled();
  });

  it('filters a product request using an actual active collection slug', async () => {
    const getCategories = vi.fn().mockResolvedValue([{ name: 'Kanchipuram', slug: 'kanchipuram' }]);
    const getProducts = vi.fn().mockResolvedValue({ items: [] });
    const generateContent = vi.fn().mockResolvedValue({ text: JSON.stringify({ reply: 'No matching sarees were found.' }) });
    const service = createChatService({
      getCategories,
      getProducts,
      getSettings: vi.fn().mockResolvedValue({}),
      generateContent,
      getApiKey: () => 'configured-key'
    });

    await service.sendMessage({ message: 'Show sarees from Kanchipuram collection' });

    expect(getCategories).toHaveBeenCalledOnce();
    expect(getProducts).toHaveBeenCalledWith(expect.objectContaining({
      category: 'kanchipuram',
      inStockOnly: true
    }));
  });

  it('answers shipping questions from verified store settings without Gemini', async () => {
    const getSettings = vi.fn().mockResolvedValue({
      shipping_policy: 'Ships in three business days.',
      shipping_fee: 80,
      free_shipping_threshold: 2000
    });
    const service = createChatService({
      getProducts: vi.fn(),
      getSettings,
      getApiKey: () => undefined
    });

    const result = await service.sendMessage({ message: 'What is the shipping policy?' });

    expect(result.reply).toContain('Ships in three business days.');
    expect(result.reply).toContain('₹80');
    expect(result.reply).toContain('₹2,000');
    expect(getSettings).toHaveBeenCalledOnce();
  });

  it('answers delivery-time questions without stale product results from earlier chat turns', async () => {
    const getProducts = vi.fn();
    const getSettings = vi.fn().mockResolvedValue({
      shipping_policy: 'Orders are dispatched after processing.',
      support_email: 'help@gsilks.example'
    });
    const generateContent = vi.fn();
    const service = createChatService({
      getProducts,
      getSettings,
      generateContent,
      getApiKey: () => 'configured-key'
    });

    const result = await service.sendMessage({
      message: 'How many days to deliver a product to Bangalore?',
      history: [
        { role: 'user', text: 'Show me silk sarees' },
        { role: 'assistant', text: 'Here are some sarees.' }
      ]
    });

    expect(result.reply).toContain('delivery-time estimate for Bangalore');
    expect(result.reply).toContain('help@gsilks.example');
    expect(result.products).toEqual([]);
    expect(getProducts).not.toHaveBeenCalled();
    expect(getSettings).toHaveBeenCalledOnce();
    expect(generateContent).not.toHaveBeenCalled();
  });

  it('normalizes common delivery spelling errors and still uses verified store settings', async () => {
    const getSettings = vi.fn().mockResolvedValue({ support_email: 'help@gsilks.example' });
    const service = createChatService({
      getSettings,
      getApiKey: () => 'configured-key'
    });

    const result = await service.sendMessage({ message: 'how may days to delivarea product in Bangalore?' });

    expect(result.reply).toContain('delivery-time estimate for Bangalore');
    expect(result.products).toEqual([]);
    expect(getSettings).toHaveBeenCalledOnce();
  });

  it('refuses credential requests and unrelated topics before reading data or calling Gemini', async () => {
    const getProducts = vi.fn();
    const getSettings = vi.fn();
    const generateContent = vi.fn();
    const service = createChatService({
      getProducts,
      getSettings,
      generateContent,
      getApiKey: () => undefined
    });

    await expect(service.sendMessage({ message: 'What is the API key?' }))
      .resolves.toMatchObject({ products: [] });
    await expect(service.sendMessage({ message: 'Tell me about cricket' }))
      .resolves.toMatchObject({ products: [] });

    expect(isSecurityRequest('What is the API key?')).toBe(true);
    expect(isOutOfScope('Tell me about cricket')).toBe(true);
    expect(getProducts).not.toHaveBeenCalled();
    expect(getSettings).not.toHaveBeenCalled();
    expect(generateContent).not.toHaveBeenCalled();
  });

  it('sends curated live product and policy context to Gemini without exposing private fields', async () => {
    const getProducts = vi.fn().mockResolvedValue({
      items: [
        {
          id: 8,
          slug: 'red-silk-saree',
          name: 'Red silk saree',
          description: 'Handwoven silk',
          price: 4200,
          stock_quantity: 3,
          images: ['/uploads/red-saree.jpg'],
          sku: 'PRIVATE-SKU',
          supplier_cost: 1900
        },
        { id: 9, name: 'Sold out product', price: 5000, stock_quantity: 0 }
      ]
    });
    const getSettings = vi.fn().mockResolvedValue({
      shipping_policy: 'Ships in three business days.',
      support_email: 'help@example.test',
      database_password: 'private-database-password'
    });
    let request;
    const generateContent = vi.fn(async (params) => {
      request = params;
      return { text: JSON.stringify({ reply: 'Here are red silk sarees.' }) };
    });
    const service = createChatService({
      getCategories: vi.fn().mockResolvedValue([]),
      getProducts,
      getSettings,
      generateContent,
      getApiKey: () => 'test-server-only-key',
      getModel: () => 'gemini-2.5-flash'
    });

    const result = await service.sendMessage({
      message: 'Show me red sarees',
      history: [{ role: 'user', text: 'I want sarees' }]
    });

    expect(result.reply).toBe('Here are red silk sarees.');
    expect(result.products).toHaveLength(1);
    expect(result.products[0]).not.toHaveProperty('sku');
    expect(result.products[0]).not.toHaveProperty('supplier_cost');
    expect(getProducts).toHaveBeenCalledWith({
      page: 1,
      limit: 6,
      color: 'red',
      inStockOnly: true
    });

    const context = JSON.stringify(request.config.systemInstruction);
    expect(context).toContain('Ships in three business days.');
    expect(context).not.toContain('PRIVATE-SKU');
    expect(context).not.toContain('private-database-password');
    expect(context).toContain('English');
    expect(request.model).toBe('gemini-2.5-flash');
    expect(request.config.thinkingConfig).toEqual({ thinkingBudget: 512 });
  });

  it('allows ordinary password-reset support requests without treating them as credential disclosure', () => {
    expect(isSecurityRequest('How can I reset my password?')).toBe(false);
    expect(isOutOfScope('How can I reset my password?')).toBe(false);
  });

  it('uses the selected language to answer verified catalogue questions', async () => {
    const insights = {
      categories: [{ name: 'Kanchipuram', productCount: 3 }],
      fabrics: ['Pure Silk', 'Soft Silk'],
      prices: { min: 1200, max: 25000, productCount: 7 }
    };
    const getCatalogInsights = vi.fn().mockResolvedValue(insights);
    const service = createChatService({
      getCatalogInsights,
      getApiKey: () => undefined
    });

    const fabricReply = await service.sendMessage({ message: 'What fabrics do you have?', language: 'te' });
    const priceReply = await service.sendMessage({ message: 'What are your price ranges?', language: 'hi' });
    const categoryReply = await service.sendMessage({ message: 'Which collections are available?', language: 'ta' });

    expect(fabricReply.reply).toContain('వస్త్ర రకాలు');
    expect(fabricReply.reply).toContain('Pure Silk, Soft Silk');
    expect(priceReply.reply).toContain('उपलब्ध उत्पाद');
    expect(priceReply.reply).toContain('₹1,200');
    expect(categoryReply.reply).toContain('கிடைக்கும் GSILKS தொகுப்புகள்');
    expect(getCatalogInsights).toHaveBeenCalledTimes(3);
  });

  it('answers saree-type count questions from catalogue categories without reusing prior product filters', async () => {
    const insights = {
      categories: [
        { name: 'Kanchipuram', productCount: 3 },
        { name: 'Banarasi', productCount: 2 }
      ],
      fabrics: ['Pure Silk'],
      prices: { min: 1200, max: 25000, productCount: 5 }
    };
    const getCatalogInsights = vi.fn().mockResolvedValue(insights);
    const getProducts = vi.fn();
    const service = createChatService({
      getCatalogInsights,
      getProducts,
      getApiKey: () => undefined
    });

    const result = await service.sendMessage({
      message: 'how many type of sarees have',
      language: 'te',
      history: [
        { role: 'user', text: 'kanchipuram silk' },
        { role: 'assistant', text: 'Here are matching sarees.' }
      ]
    });

    expect(result.reply).toContain('2 కలెక్షన్లు');
    expect(result.reply).toContain('Kanchipuram (3), Banarasi (2)');
    expect(result.products).toEqual([]);
    expect(getCatalogInsights).toHaveBeenCalledOnce();
    expect(getProducts).not.toHaveBeenCalled();
  });

  it('does not reuse product filters or cards for a new non-product question', async () => {
    const getProducts = vi.fn();
    const service = createChatService({
      getProducts,
      getSettings: vi.fn().mockResolvedValue({}),
      generateContent: vi.fn().mockResolvedValue({
        text: JSON.stringify({ reply: 'Store silk sarees in a cool, dry place.' })
      }),
      getApiKey: () => 'configured-key'
    });

    const result = await service.sendMessage({
      message: 'How do I care for silk?',
      history: [
        { role: 'user', text: 'Show red Kanchipuram sarees under ₹15,000' },
        { role: 'assistant', text: 'Here are some products.' }
      ]
    });

    expect(result.products).toEqual([]);
    expect(getProducts).not.toHaveBeenCalled();
  });

  it('translates every user and assistant message into the selected language in the original order', async () => {
    let request;
    const generateContent = vi.fn(async (params) => {
      request = params;
      return { text: JSON.stringify({ translations: ['తెలుగులో ప్రశ్న', 'తెలుగులో సమాధానం'] }) };
    });
    const service = createChatService({
      generateContent,
      getApiKey: () => 'configured-key'
    });
    const messages = [
      { role: 'user', text: 'Show me sarees' },
      { role: 'assistant', text: 'Here are some sarees.' }
    ];

    await expect(service.translateMessages({ messages, language: 'te' })).resolves.toEqual({
      translations: ['తెలుగులో ప్రశ్న', 'తెలుగులో సమాధానం']
    });
    expect(request.config.systemInstruction).toContain('Translate them only');
    expect(request.config.systemInstruction).toContain('Telugu');
    expect(JSON.parse(request.contents[0].parts[0].text)).toEqual(messages);
  });

  it('preserves product names, URLs, and rupee amounts through transcript translation', async () => {
    let responseText;
    const generateContent = vi.fn(async (params) => {
      const requestMessages = JSON.parse(params.contents[0].parts[0].text);
      responseText = `${requestMessages[0].text} தமிழ்`;
      return { text: JSON.stringify({ translations: [responseText] }) };
    });
    const service = createChatService({
      generateContent,
      getApiKey: () => 'configured-key'
    });

    await expect(service.translateMessages({
      language: 'ta',
      messages: [{
        role: 'assistant',
        text: 'Royal Temple Kanchipuram Saree costs ₹18,500. Visit https://gsilks.example/product/royal.',
        sourceLanguage: 'en',
        protectedTerms: ['Royal Temple Kanchipuram Saree']
      }]
    })).resolves.toEqual({
      translations: ['Royal Temple Kanchipuram Saree costs ₹18,500. Visit https://gsilks.example/product/royal. தமிழ்']
    });
  });

  it('returns a configuration error when AI credentials are not configured for translation', async () => {
    const service = createChatService({ getApiKey: () => undefined });

    await expect(service.translateMessages({
      messages: [{ role: 'user', text: 'Show sarees' }],
      language: 'te'
    })).rejects.toMatchObject({ statusCode: 503, publicCode: 'CONFIG_MISSING' });
  });

  it('maps invalid credentials and timeouts to distinct error codes', async () => {
    const invalidCredentialService = createChatService({
      getSettings: vi.fn().mockResolvedValue({}),
      generateContent: vi.fn().mockRejectedValue(Object.assign(new Error('API key not valid'), { status: 403 })),
      getApiKey: () => 'test-key'
    });
    await expect(invalidCredentialService.sendMessage({ message: 'What is silk?' }))
      .rejects.toMatchObject({ statusCode: 503, publicCode: 'CONFIG_INVALID' });

    const timeoutService = createChatService({
      getSettings: vi.fn().mockResolvedValue({}),
      generateContent: vi.fn().mockRejectedValue(Object.assign(new Error('request timeout'), { code: 'ETIMEDOUT' })),
      getApiKey: () => 'test-key',
      sleep: vi.fn().mockResolvedValue(undefined)
    });
    await expect(timeoutService.sendMessage({ message: 'What is silk?' }))
      .rejects.toMatchObject({ statusCode: 504, publicCode: 'TIMEOUT' });
  });

  it('returns an upstream error when translation output is invalid', async () => {
    const service = createChatService({
      generateContent: vi.fn().mockResolvedValue({ text: 'not valid json' }),
      getApiKey: () => 'configured-key'
    });

    await expect(service.translateMessages({
      messages: [{ role: 'user', text: 'Show sarees', sourceLanguage: 'en' }],
      language: 'te'
    })).rejects.toMatchObject({ statusCode: 502, publicCode: 'UPSTREAM_ERROR' });
  });

  it.each([
    'How many types of sarees do you have?',
    'What kinds of sarees are available?',
    'Tell me the types of saris'
  ])('recognizes the catalogue count question: %s', (message) => {
    expect(getCatalogQuestion(message.toLowerCase())).toBe('category-count');
  });

  it.each([
    'show with that product card',
    'type of sarees show with images',
    'show red sarees with images'
  ])('recognizes a request to show product cards: %s', (message) => {
    expect(isProductDisplayRequest(message)).toBe(true);
  });

  it.each([
    'how many type of sarees you have',
    'what are your shipping options'
  ])('does not mistake an informational question for a product display request: %s', (message) => {
    expect(isProductDisplayRequest(message)).toBe(false);
  });

  it('carries only relevant filters into a clear product follow-up', async () => {
    const product = {
      id: 21,
      slug: 'royal-kanchipuram',
      name: 'Royal Kanchipuram Saree',
      price: 18500,
      stock_quantity: 2,
      images: ['/uploads/royal-kanchipuram.jpg']
    };
    const getProducts = vi.fn().mockResolvedValue({ items: [product] });
    const generateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({ reply: 'Here are the matching products.' })
    });
    const service = createChatService({
      getCategories: vi.fn().mockResolvedValue([{ name: 'Kanchipuram', slug: 'kanchipuram' }]),
      getProducts,
      getSettings: vi.fn().mockResolvedValue({}),
      generateContent,
      getApiKey: () => 'configured-key'
    });

    const result = await service.sendMessage({
      message: 'Show those with images',
      history: [
        { role: 'user', text: 'Show red Kanchipuram sarees under ₹20,000' },
        { role: 'assistant', text: 'Here is a matching product.' }
      ]
    });

    expect(getProducts).toHaveBeenCalledWith(expect.objectContaining({
      page: 1,
      limit: 24,
      category: 'kanchipuram',
      color: 'red',
      maxPrice: 20000,
      inStockOnly: true
    }));
    expect(result.reply).toBe('Here are the matching products.');
    expect(result.products).toMatchObject([{ id: 21, name: 'Royal Kanchipuram Saree' }]);
    expect(result.products[0].images).toEqual(['/uploads/royal-kanchipuram.jpg']);
    expect(generateContent).toHaveBeenCalledOnce();
  });

  it('replaces old filters for a new request to show saree types with images', async () => {
    const getProducts = vi.fn().mockResolvedValue({ items: [] });
    const generateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({ reply: 'Here are the available sarees.' })
    });
    const service = createChatService({
      getCategories: vi.fn().mockResolvedValue([]),
      getProducts,
      getSettings: vi.fn().mockResolvedValue({}),
      generateContent,
      getApiKey: () => 'configured-key'
    });

    await service.sendMessage({
      message: 'Type of sarees show with images',
      history: [{ role: 'user', text: 'Show red Kanchipuram sarees under ₹15,000' }]
    });

    expect(getProducts).toHaveBeenCalledWith({ page: 1, limit: 24, inStockOnly: true });
  });

  it('keeps the budget and adds a color filter on a product follow-up', async () => {
    const getProducts = vi.fn().mockResolvedValue({ items: [] });
    const generateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({ reply: 'Here are blue sarees in your budget.' })
    });
    const service = createChatService({
      getCategories: vi.fn().mockResolvedValue([]),
      getProducts,
      getSettings: vi.fn().mockResolvedValue({}),
      generateContent,
      getApiKey: () => 'configured-key'
    });

    await service.sendMessage({
      message: 'Any in blue?',
      history: [
        { role: 'user', text: 'Show sarees under ₹15,000' },
        { role: 'assistant', text: 'Here are options.' }
      ]
    });

    expect(getProducts).toHaveBeenCalledWith(expect.objectContaining({
      maxPrice: 15000,
      color: 'blue',
      inStockOnly: true
    }));
  });

  it('performs a fresh catalogue lookup for a repeated question without duplicating results', async () => {
    const product = { id: 21, slug: 'blue-saree', name: 'Blue saree', price: 12000, stock_quantity: 1 };
    const getProducts = vi.fn().mockResolvedValue({ items: [product] });
    const generateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({ reply: 'Here is a matching saree.' })
    });
    const service = createChatService({
      getCategories: vi.fn().mockResolvedValue([]),
      getProducts,
      getSettings: vi.fn().mockResolvedValue({}),
      generateContent,
      getApiKey: () => 'configured-key'
    });

    const first = await service.sendMessage({ message: 'Show blue sarees' });
    const second = await service.sendMessage({ message: 'Show blue sarees' });

    expect(getProducts).toHaveBeenCalledTimes(2);
    expect(first.products).toMatchObject([{ id: 21 }]);
    expect(second.products).toMatchObject([{ id: 21 }]);
    expect(second.products).toHaveLength(1);
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['en', 'English'],
    ['te', 'Telugu'],
    ['hi', 'Hindi'],
    ['ta', 'Tamil']
  ])('instructs Gemini to stay in selected language %s', (language, languageName) => {
    expect(buildSystemInstruction({ products: [], settings: {}, language })).toContain(`respond in ${languageName}`);
  });

  it('classifies live catalogue questions without relying on Gemini', () => {
    expect(getCatalogQuestion('What fabrics are available?')).toBe('fabrics');
    expect(getCatalogQuestion('What are all price ranges available?')).toBe('prices');
    expect(getCatalogQuestion('What saree collections do you have?')).toBe('categories');
    expect(answerCatalogQuestion('prices', {
      prices: { min: null, max: null, productCount: 0 }
    }, 'en').reply).toContain('no in-stock products');
  });

  it('returns a distinct rate-limit error without retrying a Gemini 429', async () => {
    const sleep = vi.fn().mockResolvedValue(undefined);
    const service = createChatService({
      getProducts: vi.fn().mockResolvedValue({ items: [] }),
      getSettings: vi.fn().mockResolvedValue({}),
      generateContent: vi.fn().mockRejectedValue(Object.assign(new Error('private upstream body'), { status: 429 })),
      getApiKey: () => 'test-key',
      sleep
    });

    await expect(service.sendMessage({ message: 'What is the best way to store a silk saree?' }))
      .rejects.toMatchObject({ statusCode: 429, publicCode: 'RATE_LIMITED' });
    expect(sleep).not.toHaveBeenCalled();
  });

  it('does not hide Gemini failures behind product results', async () => {
    const service = createChatService({
      getCategories: vi.fn().mockResolvedValue([]),
      getProducts: vi.fn().mockResolvedValue({
        items: [{ id: 21, name: 'Red silk saree', price: 12000, stock_quantity: 1 }]
      }),
      getSettings: vi.fn().mockResolvedValue({}),
      generateContent: vi.fn().mockRejectedValue(Object.assign(new Error('unavailable'), { status: 503 })),
      getApiKey: () => 'test-key',
      sleep: vi.fn().mockResolvedValue(undefined)
    });

    await expect(service.sendMessage({ message: 'Show red sarees' }))
      .rejects.toMatchObject({ statusCode: 502, publicCode: 'UPSTREAM_ERROR' });
  });

  it('retries temporary Gemini failures with exponential backoff then returns a successful response', async () => {
    const sleep = vi.fn().mockResolvedValue(undefined);
    const generate = vi.fn()
      .mockRejectedValueOnce(Object.assign(new Error('busy'), { status: 503 }))
      .mockRejectedValueOnce(Object.assign(new Error('network'), { code: 'ECONNRESET' }))
      .mockResolvedValueOnce({ text: 'ok' });

    await expect(generateWithRetry(generate, { model: 'test' }, sleep)).resolves.toEqual({ text: 'ok' });
    expect(generate).toHaveBeenCalledTimes(3);
    expect(sleep.mock.calls).toEqual([[250], [500]]);
  });

  it('uses the configured fallback model after primary-model 503 retries are exhausted', async () => {
    const sleep = vi.fn().mockResolvedValue(undefined);
    const generate = vi.fn(({ model }) => (
      model === 'gemini-3.1-flash-lite'
        ? Promise.reject(Object.assign(new Error('temporarily unavailable'), { status: 503 }))
        : Promise.resolve({ text: 'fallback response' })
    ));

    await expect(generateWithFallback(generate, {
      model: 'gemini-3.1-flash-lite'
    }, 'gemini-3.1-flash', sleep)).resolves.toEqual({
      response: { text: 'fallback response' },
      model: 'gemini-3.1-flash',
      fallbackUsed: true
    });
    expect(generate.mock.calls.map(([params]) => params.model)).toEqual([
      'gemini-3.1-flash-lite',
      'gemini-3.1-flash-lite',
      'gemini-3.1-flash-lite',
      'gemini-3.1-flash'
    ]);
  });

  it('does not use the fallback for rate limits', async () => {
    const generate = vi.fn().mockRejectedValue(Object.assign(new Error('rate limited'), { status: 429 }));

    await expect(generateWithFallback(generate, {
      model: 'gemini-3.1-flash-lite'
    }, 'gemini-3.1-flash', vi.fn())).rejects.toMatchObject({ status: 429 });
    expect(generate).toHaveBeenCalledOnce();
  });

  it('classifies a first-message color search as a product search', () => {
    expect(classifyIntent('Show blue sarees')).toBe('product_search');
  });

  it('treats a new product noun as a fresh query rather than inheriting old filters', () => {
    expect(classifyIntent('silk sarees', [
      { role: 'user', text: 'Show red sarees under ₹15,000' }
    ])).toBe('product_search');
  });

  it('treats a new full product request as a complete filter replacement', async () => {
    const getProducts = vi.fn().mockResolvedValue({ items: [] });
    const service = createChatService({
      getCategories: vi.fn().mockResolvedValue([
        { name: 'Kanchipuram', slug: 'kanchipuram' },
        { name: 'Banarasi', slug: 'banarasi' }
      ]),
      getProducts,
      getSettings: vi.fn().mockResolvedValue({}),
      generateContent: vi.fn().mockResolvedValue({ text: JSON.stringify({ reply: 'Here are the results.' }) }),
      getApiKey: () => 'configured-key'
    });

    await service.sendMessage({
      message: 'Show green Banarasi sarees under ₹25,000',
      history: [{ role: 'user', text: 'Show red Kanchipuram sarees under ₹15,000' }]
    });

    expect(getProducts).toHaveBeenCalledWith({
      page: 1,
      limit: 6,
      category: 'banarasi',
      color: 'green',
      maxPrice: 25000,
      inStockOnly: true
    });
  });

  it('over-fetches image requests and removes products without a primary image', async () => {
    const getProducts = vi.fn().mockResolvedValue({
      items: [
        { id: 1, name: 'No image', stock_quantity: 1, images: [], image_url: '' },
        { id: 2, name: 'With image', stock_quantity: 1, images: ['/silk.jpg'] }
      ]
    });
    const service = createChatService({
      getCategories: vi.fn().mockResolvedValue([]),
      getProducts,
      getSettings: vi.fn().mockResolvedValue({}),
      generateContent: vi.fn().mockResolvedValue({ text: JSON.stringify({ reply: 'Here is an option.' }) }),
      getApiKey: () => 'configured-key'
    });

    const result = await service.sendMessage({ message: 'Show silk sarees with images' });

    expect(getProducts).toHaveBeenCalledWith(expect.objectContaining({ limit: 24 }));
    expect(getProducts).toHaveBeenCalledWith(expect.objectContaining({ search: 'silk' }));
    expect(result.products.map(({ id }) => id)).toEqual([2]);
  });

  it('resolves image follow-ups against the previous result ids and applied filters', async () => {
    const getProducts = vi.fn().mockResolvedValue({
      items: [
        { id: 21, name: 'Red silk saree', stock_quantity: 1, images: ['/red.jpg'] },
        { id: 22, name: 'Red silk saree without photo', stock_quantity: 1, images: [], image_url: '' }
      ],
      pagination: { totalItems: 2 }
    });
    const service = createChatService({
      getCategories: vi.fn().mockResolvedValue([]),
      getProducts,
      getSettings: vi.fn().mockResolvedValue({}),
      generateContent: vi.fn().mockResolvedValue({ text: JSON.stringify({ reply: 'Here is the one with an image.' }) }),
      getApiKey: () => 'configured-key'
    });

    const result = await service.sendMessage({
      message: 'Show those with images',
      history: [{ role: 'user', text: 'Show red silk sarees' }],
      productSummary: {
        products: [{ id: 21, name: 'Red silk saree' }, { id: 22, name: 'Red silk saree without photo' }],
        filters: { page: 1, limit: 6, search: 'silk', color: 'red' }
      }
    });

    expect(getProducts).toHaveBeenCalledWith(expect.objectContaining({
      ids: ['21', '22'],
      limit: 24,
      search: 'silk',
      color: 'red',
      inStockOnly: true
    }));
    expect(result.products.map(({ id }) => id)).toEqual([21]);
    expect(result.appliedFilters).toMatchObject({ page: 1, limit: 6, search: 'silk', color: 'red' });
    expect(result.appliedFilters).not.toHaveProperty('ids');
  });

  it('uses live product ids to resolve a singular reference and the cheaper prior result', async () => {
    const getProducts = vi.fn()
      .mockResolvedValueOnce({
        items: [{ id: 22, name: 'Value silk', price: 6000, stock_quantity: 1 }]
      })
      .mockResolvedValueOnce({
        items: [{ id: 22, name: 'Value silk', price: 6000, stock_quantity: 1 }]
      });
    const service = createChatService({
      getCategories: vi.fn().mockResolvedValue([]),
      getProducts,
      getSettings: vi.fn().mockResolvedValue({}),
      generateContent: vi.fn().mockResolvedValue({ text: JSON.stringify({ reply: 'Here is the cheaper option.' }) }),
      getApiKey: () => 'configured-key'
    });
    const summary = {
      products: [{ id: 21, name: 'Royal silk' }, { id: 22, name: 'Value silk' }],
      filters: { page: 1, limit: 6, search: 'silk' }
    };

    const ambiguous = await service.sendMessage({
      message: 'That one',
      productSummary: summary
    });
    expect(ambiguous.reply).toBe('Which of the sarees shown did you mean?');
    expect(getProducts).not.toHaveBeenCalled();

    const cheaper = await service.sendMessage({
      message: 'The cheaper one',
      productSummary: summary
    });
    expect(getProducts).toHaveBeenCalledWith(expect.objectContaining({
      ids: ['21', '22'],
      sort: 'price_asc',
      limit: 1,
      inStockOnly: true
    }));
    expect(cheaper.products).toMatchObject([{ id: 22, price: 6000 }]);
  });

  it('mentions the number of matching catalogue results when the displayed list is limited', async () => {
    const products = Array.from({ length: 6 }, (_, index) => ({
      id: index + 1,
      name: `Silk saree ${index + 1}`,
      stock_quantity: 1
    }));
    const service = createChatService({
      getCategories: vi.fn().mockResolvedValue([]),
      getProducts: vi.fn().mockResolvedValue({
        items: products,
        pagination: { totalItems: 11 }
      }),
      getSettings: vi.fn().mockResolvedValue({}),
      generateContent: vi.fn().mockResolvedValue({ text: JSON.stringify({ reply: 'Here are some matching sarees.' }) }),
      getApiKey: () => 'configured-key'
    });

    const result = await service.sendMessage({ message: 'Show silk sarees' });

    expect(result.reply).toContain('Showing 6 of 11');
    expect(result.products).toHaveLength(6);
  });

  it('explains when no products have images and includes no product cards', async () => {
    const generateContent = vi.fn();
    const service = createChatService({
      getCategories: vi.fn().mockResolvedValue([]),
      getProducts: vi.fn().mockResolvedValue({
        items: [{ id: 1, name: 'No image', stock_quantity: 1, images: [], image_url: '' }]
      }),
      getSettings: vi.fn().mockResolvedValue({}),
      generateContent,
      getApiKey: () => 'configured-key'
    });

    const result = await service.sendMessage({ message: 'Show silk sarees with images' });

    expect(result.reply).toBe('I could not find matching in-stock sarees in the current catalogue. Try a different color, fabric, occasion, or budget.');
    expect(result.products).toEqual([]);
    expect(generateContent).not.toHaveBeenCalled();
  });

  it('returns verified support details rather than empty shipping or return policies', async () => {
    const getSettings = vi.fn().mockResolvedValue({
      shipping_policy: '   ',
      return_policy: '',
      support_email: 'help@gsilks.example',
      support_phone: '+91 90000 11111',
      whatsapp_number: '+91 90000 22222'
    });
    const service = createChatService({ getSettings, getApiKey: () => undefined });

    const shipping = await service.sendMessage({ message: 'What is the shipping policy?' });
    const returns = await service.sendMessage({ message: 'Can I exchange a saree?' });

    for (const result of [shipping, returns]) {
      expect(result.reply).toContain("don't have verified GSILKS information");
      expect(result.reply).toContain('help@gsilks.example');
      expect(result.reply).toContain('+91 90000 11111');
      expect(result.reply).toContain('+91 90000 22222');
      expect(result.products).toEqual([]);
    }
    expect(getSettings).toHaveBeenCalledTimes(2);
  });

  it('uses the cancel-order response without product data or Gemini', async () => {
    const getProducts = vi.fn();
    const generateContent = vi.fn();
    const service = createChatService({
      getProducts,
      generateContent,
      getApiKey: () => undefined
    });

    const result = await service.sendMessage({ message: 'Please cancel my order' });

    expect(result.reply).toContain('My Orders');
    expect(result.products).toEqual([]);
    expect(getProducts).not.toHaveBeenCalled();
    expect(generateContent).not.toHaveBeenCalled();
  });

  it('uses Gemini only for multilingual intent classification and then fetches live products', async () => {
    const getProducts = vi.fn().mockResolvedValue({
      items: [{ id: 91, name: 'Live blue saree', price: 12000, stock_quantity: 1 }]
    });
    const generateContent = vi.fn()
      .mockResolvedValueOnce({
        text: `\`\`\`json\n${JSON.stringify({ intent: 'product_search', filters: { color: 'blue' } })}\n\`\`\``
      })
      .mockResolvedValueOnce({ text: JSON.stringify({ reply: 'Here is a live option.' }) });
    const service = createChatService({
      getCategories: vi.fn().mockResolvedValue([]),
      getProducts,
      getSettings: vi.fn().mockResolvedValue({}),
      generateContent,
      getApiKey: () => 'configured-key'
    });

    const result = await service.sendMessage({ message: 'నీలం చీరలు చూపించండి', language: 'te' });

    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(generateContent.mock.calls[0][0].config.systemInstruction).toContain('Return JSON only');
    expect(generateContent.mock.calls[0][0].config.maxOutputTokens).toBe(1200);
    expect(generateContent.mock.calls[1][0].config.maxOutputTokens).toBe(2048);
    expect(getProducts).toHaveBeenCalledWith(expect.objectContaining({ color: 'blue', inStockOnly: true }));
    expect(result.products).toMatchObject([{ id: 91, name: 'Live blue saree' }]);
  });

  it('accepts fenced JSON from Gemini for regular replies', () => {
    expect(extractModelReply({
      text: '```json\n{"reply":"Here are the matching sarees."}\n```'
    })).toBe('Here are the matching sarees.');
  });

  it('returns a clear upstream error when Gemini truncates chat or translation output', async () => {
    const service = createChatService({
      getSettings: vi.fn().mockResolvedValue({}),
      generateContent: vi.fn().mockResolvedValue({
        candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: '{"reply":' }] } }]
      }),
      getApiKey: () => 'configured-key'
    });

    await expect(service.sendMessage({ message: 'What is silk?' }))
      .rejects.toMatchObject({ statusCode: 502, publicCode: 'UPSTREAM_ERROR' });
    await expect(service.translateMessages({
      messages: [{ role: 'user', text: 'Show sarees', sourceLanguage: 'en' }],
      language: 'te'
    })).rejects.toMatchObject({ statusCode: 502, publicCode: 'UPSTREAM_ERROR' });
  });

  it('asks a one-line question when a singular reference has multiple previous products', async () => {
    const getProducts = vi.fn();
    const service = createChatService({ getProducts, getApiKey: () => 'configured-key' });

    const result = await service.sendMessage({
      message: 'Show that one with images',
      history: [{ role: 'user', text: 'Show silk sarees' }],
      productSummary: [{ id: 1, name: 'Blue silk' }, { id: 2, name: 'Red silk' }]
    });

    expect(result.reply).toBe('Which of the sarees shown did you mean?');
    expect(result.products).toEqual([]);
    expect(getProducts).not.toHaveBeenCalled();
  });

  it('asks one short question for a first-turn ambiguous product reference', async () => {
    const generateContent = vi.fn();
    const service = createChatService({
      generateContent,
      getApiKey: () => 'configured-key'
    });

    const result = await service.sendMessage({ message: 'Show those with images' });

    expect(result.reply).toBe('Which sarees are you referring to?');
    expect(result.products).toEqual([]);
    expect(generateContent).not.toHaveBeenCalled();
  });
});
