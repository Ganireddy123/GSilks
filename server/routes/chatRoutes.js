const express = require('express');
const controller = require('../controllers/chatController');
const chatRateLimit = require('../middleware/chatRateLimit');

const ChatRoutes = () => {
  const router = express.Router();
  router.post('/message', chatRateLimit, controller.message);
  return router;
};

module.exports = ChatRoutes;
