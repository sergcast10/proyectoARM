const Joi = require('joi');

const enviarMensajeSchema = Joi.object({
  numero: Joi.string().required().messages({
    'string.empty': 'El número de teléfono es obligatorio'
  }),
  mensaje: Joi.string().required().messages({
    'string.empty': 'El mensaje no puede estar vacío'
  }),
  esAsesor: Joi.boolean().default(false)
});

const configuracionBotSchema = Joi.object({
  botActivo: Joi.boolean().default(true),
  nombreClinica: Joi.string().allow('').default('Clínica & Laboratorio LABSYS'),
  mensajeBienvenida: Joi.string().allow(''),
  horarios: Joi.string().allow(''),
  ubicacion: Joi.string().allow(''),
  instruccionesAyuno: Joi.string().allow(''),
  notificarLlamadoTurno: Joi.boolean().default(true),
  notificarResultadoValidado: Joi.boolean().default(true),
  notificarCitaPaciente: Joi.boolean().default(true),
  notificarCitaDoctor: Joi.boolean().default(true),
  tiempoPausaHumanaMinutos: Joi.number().min(1).max(1440).default(30),
  opcionesMenu: Joi.array().items(
    Joi.object({
      id: Joi.string().allow(''),
      clave: Joi.string().allow(''),
      titulo: Joi.string().required(),
      descripcion: Joi.string().allow(''),
      respuesta: Joi.string().required(),
      activo: Joi.boolean().default(true)
    })
  )
});

const toggleAtencionHumanaSchema = Joi.object({
  telefono: Joi.string().required().messages({
    'string.empty': 'El número de teléfono es obligatorio'
  }),
  activar: Joi.boolean().required(),
  minutosPausa: Joi.number().min(1).max(1440).default(30)
});

const difusionMasivaSchema = Joi.object({
  audiencia: Joi.string().valid('pacientes', 'medicos', 'todos').required().messages({
    'any.only': 'La audiencia debe ser "pacientes", "medicos" o "todos"',
    'any.required': 'La audiencia es obligatoria'
  }),
  mensaje: Joi.string().trim().min(3).required().messages({
    'string.empty': 'El mensaje de difusión no puede estar vacío',
    'string.min': 'El mensaje debe tener al menos 3 caracteres'
  })
});

module.exports = {
  enviarMensajeSchema,
  configuracionBotSchema,
  toggleAtencionHumanaSchema,
  difusionMasivaSchema
};
