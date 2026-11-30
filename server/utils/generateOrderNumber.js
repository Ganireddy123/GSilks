const generateOrderNumber = (prefix = 'GS') => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = Math.random().toString(36).slice(2, 8).toUpperCase();
  const safePrefix = String(prefix || 'GS').replace(/[^a-zA-Z0-9-]/g, '').slice(0, 20) || 'GS';
  return `${safePrefix}-${datePart}-${randomPart}`;
};

module.exports = generateOrderNumber;
