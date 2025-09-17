const Joi = require('joi');

class authValidator {
  static login(data) {
    const schema = Joi.object({
      nickname: Joi.string().min(3).required(),
      password: Joi.string().min(6).required()
    });

    return schema.validate(data);
  }

  static registro(data) {
    const schema = Joi.object({
      nickname: Joi.string().min(3).required(),
      password: Joi.string().min(6).required(),
      // otros campos si los tienes
    });

    return schema.validate(data);
  }
}

module.exports = authValidator;