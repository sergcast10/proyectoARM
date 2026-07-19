const AppError = require('../utils/AppError');

module.exports = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, { stripUnknown: true });
  if (error) {
    const message = error.details.map((el) => el.message).join('. ');
    return next(new AppError(message, 400));
  }
  req.body = value; // Inyecta el objeto validado y limpio de campos no definidos
  next();
};
