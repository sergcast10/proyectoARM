const Joi = require('joi');

const crearOrganizacionSchema = Joi.object({
  nombre: Joi.string().trim().min(3).max(120).required().messages({
    'string.empty': 'El nombre de la organización es obligatorio',
    'string.min': 'El nombre debe tener al menos 3 caracteres',
    'any.required': 'El nombre de la organización es obligatorio'
  }),
  slug: Joi.string().trim().lowercase().alphanum().min(3).max(50).optional().messages({
    'string.alphanum': 'El slug solo puede contener letras y números sin espacios'
  }),
  razonSocial: Joi.string().trim().max(150).allow('', null),
  rfc: Joi.string().trim().uppercase().pattern(/^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/).allow('', null).messages({
    'string.pattern.base': 'El RFC no tiene un formato válido'
  }),
  direccion: Joi.string().trim().max(250).allow('', null),
  telefono: Joi.string().trim().allow('', null),
  email: Joi.string().trim().lowercase().email().allow('', null).messages({
    'string.email': 'El correo electrónico no es válido'
  }),
  plan: Joi.string().valid('demo', 'basico', 'profesional', 'enterprise').default('profesional'),
  limiteUsuarios: Joi.number().integer().min(1).max(500).default(50),
  // Usuario administrador inicial (opcional al crear la clínica)
  adminInicial: Joi.object({
    nombre: Joi.string().trim().required(),
    nickname: Joi.string().trim().alphanum().min(3).required(),
    email: Joi.string().trim().lowercase().email().required(),
    password: Joi.string().min(6).required(),
    telefono: Joi.string().trim().allow('', null)
  }).optional()
});

const actualizarOrganizacionSchema = Joi.object({
  nombre: Joi.string().trim().min(3).max(120),
  razonSocial: Joi.string().trim().max(150).allow('', null),
  rfc: Joi.string().trim().uppercase().pattern(/^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/).allow('', null),
  direccion: Joi.string().trim().max(250).allow('', null),
  telefono: Joi.string().trim().allow('', null),
  email: Joi.string().trim().lowercase().email().allow('', null),
  seriePredeterminada: Joi.string().trim().max(5).allow('', null),
  folioInicial: Joi.number().integer().min(1),
  noCertificado: Joi.string().trim().allow('', null),
  noCertificadoSAT: Joi.string().trim().allow('', null),
  lugarExpedicion: Joi.string().trim().allow('', null),
  regimenFiscalPredeterminado: Joi.string().trim().allow('', null),
  facturapiApiKey: Joi.string().trim().allow('', null),
  modoImpresion: Joi.string().valid('navegador', 'red', 'bluetooth', 'usb'),
  ipImpresora: Joi.string().trim().allow('', null),
  puertoImpresora: Joi.number().integer().min(1).max(65535),
  anchoPapel: Joi.string().valid('80mm', '58mm'),
  autoImprimirKiosco: Joi.boolean(),
  nombreDispositivoBT: Joi.string().trim().allow('', null),
  activo: Joi.boolean(),
  plan: Joi.string().valid('demo', 'basico', 'profesional', 'enterprise'),
  limiteUsuarios: Joi.number().integer().min(1).max(500)
}).min(1);

module.exports = {
  crearOrganizacionSchema,
  actualizarOrganizacionSchema
};
