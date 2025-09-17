const joi = require('joi');

 exports.cotizacionSchema = joi.object({
    cliente: joi.string().required(),
    fecha: joi.date().required(),
    total: joi.number().required(),
    activo: joi.boolean().default(true),
    fechaCreacion: joi.date().default(Date.now),
    fechaActualizacion: joi.date().default(Date.now)
});