const Joi = require('joi');

class authValidator {
  static login(data) {
    const schema = Joi.object({
      nickname: Joi.string().trim().min(3).required().messages({
        'string.empty': 'El usuario o correo electrónico es obligatorio',
        'any.required': 'El usuario o correo electrónico es obligatorio'
      }),
      password: Joi.string().min(4).required().messages({
        'string.empty': 'La contraseña es obligatoria',
        'any.required': 'La contraseña es obligatoria'
      })
    });

    return schema.validate(data);
  }

  static login2FA(data) {
    const schema = Joi.object({
      tempToken: Joi.string().required().messages({
        'any.required': 'El token temporal de autenticación es obligatorio',
        'string.empty': 'El token temporal de autenticación no puede estar vacío'
      }),
      token2FA: Joi.string().trim().required().messages({
        'any.required': 'El código de autenticación es obligatorio',
        'string.empty': 'El código de autenticación no puede estar vacío'
      }),
      esCodigoRespaldo: Joi.boolean().default(false)
    });

    return schema.validate(data);
  }

  static activar2FA(data) {
    const schema = Joi.object({
      secret: Joi.string().trim().required().messages({
        'any.required': 'La clave secreta es obligatoria'
      }),
      token2FA: Joi.string().trim().length(6).required().messages({
        'any.required': 'El código de 6 dígitos es obligatorio',
        'string.length': 'El código debe tener exactamente 6 dígitos'
      }),
      backupCodesHashes: Joi.array().items(
        Joi.object({
          codigoHash: Joi.string().required(),
          usado: Joi.boolean().default(false),
          fechaUso: Joi.any().allow(null)
        })
      ).required()
    });

    return schema.validate(data);
  }

  static desactivar2FA(data) {
    const schema = Joi.object({
      password: Joi.string().required().messages({
        'any.required': 'La contraseña actual es obligatoria'
      }),
      token2FA: Joi.string().trim().required().messages({
        'any.required': 'El código de autenticación de 6 dígitos es obligatorio'
      })
    });

    return schema.validate(data);
  }

  static solicitarCodigoCanal(data) {
    const schema = Joi.object({
      tempToken: Joi.string().required().messages({
        'any.required': 'El token temporal de autenticación es obligatorio'
      }),
      canal: Joi.string().valid('email', 'whatsapp').required().messages({
        'any.required': 'El canal de envío es obligatorio',
        'any.only': 'El canal debe ser "email" o "whatsapp"'
      })
    });

    return schema.validate(data);
  }

  static registro(data) {
    const schema = Joi.object({
      nickname: Joi.string().min(3).required(),
      password: Joi.string().min(6).required()
    });

    return schema.validate(data);
  }
}

module.exports = authValidator;