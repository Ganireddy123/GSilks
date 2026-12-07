const express = require('express');
const controller = require('../controllers/chatController');
const chatRateLimit = require('../middleware/chatRateLimit');
const authMiddleware = require('../middleware/authMiddleware');

const ChatRoutes = () => {
  const router = express.Router();
  router.post('/message', authMiddleware, chatRateLimit, controller.message);
  return router;
};

module.exports = ChatRoutes;
