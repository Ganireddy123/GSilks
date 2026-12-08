const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/responseHandler');
const ChatService = require('../services/chatService');

const MAX_MESSAGE_LENGTH = 500;
const MAX_HISTORY_MESSAGES = 8;
const MAX_TRANSLATION_MESSAGES = 8;
const MAX_TRANSLATION_TEXT_LENGTH = 1800;
const MAX_PRODUCT_SUMMARY_ITEMS = 6;

function badRequest(message) {
  const error = new ApiError(400, message);
  error.publicCode = 'BAD_REQUEST';
  return error;
}

const message = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const language = body.language || 'en';
  if (typeof body.message !== 'string' || !body.message.trim() || body.message.length > MAX_MESSAGE_LENGTH) {
    throw badRequest(`Message must contain 1 to ${MAX_MESSAGE_LENGTH} characters.`);
  }

  if (body.history !== undefined && !Array.isArray(body.history)) {
    throw badRequest('Chat history must be a list of messages.');
  }
  if ((body.history || []).length > MAX_HISTORY_MESSAGES) {
    throw badRequest(`Chat history can include at most ${MAX_HISTORY_MESSAGES} messages.`);
  }
  const productSummary = body.productSummary;
  const productSummaryProducts = Array.isArray(productSummary)
    ? productSummary
    : productSummary && typeof productSummary === 'object' && !Array.isArray(productSummary)
      ? productSummary.products
      : undefined;
  if (productSummary !== undefined
    && (!Array.isArray(productSummaryProducts)
      || productSummaryProducts.length > MAX_PRODUCT_SUMMARY_ITEMS
      || (productSummary && !Array.isArray(productSummary)
        && productSummary.filters !== undefined
        && (!productSummary.filters || typeof productSummary.filters !== 'object'
          || Array.isArray(productSummary.filters)))
      || productSummaryProducts.some((entry) => (
        !entry || (typeof entry.id !== 'string' && typeof entry.id !== 'number')
        || typeof entry.name !== 'string' || entry.name.length > 160
      )))) {
    throw badRequest(`Product summary can include at most ${MAX_PRODUCT_SUMMARY_ITEMS} valid products.`);
  }
  if (!ChatService.LANGUAGES.includes(language)) {
    throw badRequest('Language must be one of en, te, hi, or ta.');
  }

  const history = (body.history || []).map((entry) => {
    if (!entry || !['user', 'assistant'].includes(entry.role)
      || typeof entry.text !== 'string' || entry.text.length > MAX_MESSAGE_LENGTH) {
      throw badRequest('Each history entry must have a valid role and a message of at most 500 characters.');
    }
    return { role: entry.role, text: entry.text };
  });

  console.info('[chat] request received', {
    language,
    historyMessages: history.length,
    messageLength: body.message.trim().length
  });
  const result = await ChatService.sendMessage({
    message: body.message.trim(),
    history,
    language,
    productSummary: productSummary || []
  });
  return sendSuccess(res, 200, 'Chat response generated successfully.', result);
});

const translate = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const language = body.language || 'en';
  if (!ChatService.LANGUAGES.includes(language)) {
    throw badRequest('Language must be one of en, te, hi, or ta.');
  }
  if (!Array.isArray(body.messages) || body.messages.length > MAX_TRANSLATION_MESSAGES) {
    throw badRequest(`Chat translation can include at most ${MAX_TRANSLATION_MESSAGES} messages.`);
  }
  const messages = body.messages.map((entry) => {
    if (!entry || !['user', 'assistant'].includes(entry.role)
      || typeof entry.text !== 'string' || entry.text.length > MAX_TRANSLATION_TEXT_LENGTH
      || (entry.sourceLanguage !== undefined && !ChatService.LANGUAGES.includes(entry.sourceLanguage))
      || (entry.protectedTerms !== undefined && (!Array.isArray(entry.protectedTerms)
        || entry.protectedTerms.length > 6
        || entry.protectedTerms.some((term) => typeof term !== 'string' || term.length > 160)))) {
      throw badRequest(`Each chat translation entry must have a valid role, language, and a message of at most ${MAX_TRANSLATION_TEXT_LENGTH} characters.`);
    }
    return {
      role: entry.role,
      text: entry.text,
      ...(entry.sourceLanguage ? { sourceLanguage: entry.sourceLanguage } : {}),
      ...(entry.protectedTerms ? { protectedTerms: entry.protectedTerms } : {})
    };
  });

  const result = await ChatService.translateMessages({ messages, language });
  return sendSuccess(res, 200, 'Chat conversation translated successfully.', result);
});

module.exports = { message, translate };
