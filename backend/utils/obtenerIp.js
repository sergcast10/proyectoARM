// utils/obtenerIp.js
module.exports = (req) =>
  req?.headers?.['x-forwarded-for']?.split(',')[0]?.trim() || req?.ip || 'N/A';