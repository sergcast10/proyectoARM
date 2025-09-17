// utils/getClientIp.js
module.exports = (req) =>
  req.headers['x-forwarded-for']?.split(',')[0] || req.ip;