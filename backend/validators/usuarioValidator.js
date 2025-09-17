// 📁 validations/usuarioValidation.js
const Joi = require('joi');

const usuarioSchema = Joi.object({
  nombre: Joi.string().min(3).max(30).required(),
  nickname: Joi.string().min(3).max(30).required(),
  password: Joi.string().min(6).required(),
  email: Joi.string().email().required(),
  rol: Joi.string().valid('admin', 'cliente').default('cliente'),
  activo: Joi.boolean().default(true)
});

module.exports = usuarioSchema;