const sendSuccess = (res, statusCode = 200, message, data = {}) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data
  });
};

const sendError = (res, statusCode = 400, message, errors = [], code) => {
  const response = {
    success: false,
    message,
    errors
  };
  if (code) response.code = code;
  return res.status(statusCode).json(response);
};

module.exports = {
  sendSuccess,
  sendError
};
