const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/responseHandler');
const ChatService = require('../services/chatService');

const MAX_MESSAGE_LENGTH = 500;
const MAX_HISTORY_MESSAGES = 8;

const message = asyncHandler(async (req, res) => {
  const body = req.body || {};
  if (typeof body.message !== 'string' || !body.message.trim() || body.message.length > MAX_MESSAGE_LENGTH) {
    throw new ApiError(400, `Message must contain 1 to ${MAX_MESSAGE_LENGTH} characters.`);
  }

  if (body.history !== undefined && !Array.isArray(body.history)) {
    throw new ApiError(400, 'Chat history must be a list of messages.');
  }
  if ((body.history || []).length > MAX_HISTORY_MESSAGES) {
    throw new ApiError(400, `Chat history can include at most ${MAX_HISTORY_MESSAGES} messages.`);
  }

  const history = (body.history || []).map((entry) => {
    if (!entry || !['user', 'assistant'].includes(entry.role)
      || typeof entry.text !== 'string' || entry.text.length > MAX_MESSAGE_LENGTH) {
      throw new ApiError(400, 'Each history entry must have a valid role and a message of at most 500 characters.');
    }
    return { role: entry.role, text: entry.text };
  });

  const result = await ChatService.sendMessage({
    message: body.message.trim(),
    history
  });
  return sendSuccess(res, 200, 'Chat response generated successfully.', result);
});

module.exports = { message };
