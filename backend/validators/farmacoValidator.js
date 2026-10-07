const Joi = require('joi');

const crearFarmacoSchema = Joi.object({
  nombreComercial: Joi.string().trim().required().messages({
    'any.required': 'El nombre comercial es obligatorio',
    'string.empty': 'El nombre comercial no puede estar vacío'
  }),
  nombreGenerico: Joi.string().trim().required().messages({
    'any.required': 'El nombre genérico es obligatorio',
    'string.empty': 'El nombre genérico no puede estar vacío'
  }),
  claveInsumo: Joi.string().trim().allow(''),
  codigoBarras: Joi.string().trim().allow(''),
  sustanciaActiva: Joi.string().trim().allow(''),
  formaFarmaceutica: Joi.string().trim().allow(''),
  concentracion: Joi.string().trim().allow(''),
  presentacion: Joi.string().trim().required().messages({
    'any.required': 'La presentación es obligatoria',
    'string.empty': 'La presentación no puede estar vacía'
  }),
  categoria: Joi.string().valid(
    'antivirales', 'antibioticos', 'antiinflamatorios', 'analgesicos', 
    'antihistaminicos', 'neurologicos', 'cardiovasculares', 'oncologicos', 
    'endocrinos', 'antidepresivos', 'gastrointestinales', 'vacunas', 
    'inmunosupresores', 'otros'
  ).default('otros'),
  fraccionControl: Joi.string().valid(
    'libre_venta', 'receta', 'antibiotico', 'controlado_f1', 'controlado_f2', 'controlado_f3'
  ).default('libre_venta'),
  precioCosto: Joi.number().min(0).default(0),
  precioVenta: Joi.number().min(0).default(0),
  stockActual: Joi.number().min(0).default(0),
  stockMinimo: Joi.number().min(0).default(5),
  puntoReorden: Joi.number().min(0).default(10),
  ubicacionAlmacen: Joi.string().trim().allow(''),
  descripcion: Joi.string().trim().allow(''),
  contraindicaciones: Joi.array().items(Joi.string()).default([]),
  indicacionesIA: Joi.string().trim().allow(''),
  activo: Joi.boolean().default(true),
  requiereReceta: Joi.boolean().default(false),
  enFarmacia: Joi.boolean().default(true)
}).unknown(true);

const registrarLoteSchema = Joi.object({
  numeroLote: Joi.string().trim().required().messages({
    'any.required': 'El número de lote es obligatorio',
    'string.empty': 'El número de lote no puede estar vacío'
  }),
  fechaCaducidad: Joi.date().required().messages({
    'any.required': 'La fecha de caducidad es obligatoria',
    'date.base': 'La fecha de caducidad no tiene un formato válido'
  }),
  cantidad: Joi.number().integer().min(1).required().messages({
    'any.required': 'La cantidad de unidades del lote es obligatoria',
    'number.min': 'La cantidad debe ser de al menos 1 unidad'
  }),
  precioCompra: Joi.number().min(0).default(0)
}).unknown(true);

const ajustarStockSchema = Joi.object({
  tipoMovimiento: Joi.string().valid('entrada', 'salida', 'merma', 'ajuste_inventario').required().messages({
    'any.required': 'El tipo de movimiento es obligatorio'
  }),
  cantidad: Joi.number().integer().min(1).required().messages({
    'any.required': 'La cantidad a ajustar es obligatoria',
    'number.min': 'La cantidad debe ser mayor a 0'
  }),
  motivo: Joi.string().trim().min(3).max(300).required().messages({
    'any.required': 'El motivo o justificación del ajuste es obligatorio'
  }),
  numeroLote: Joi.string().trim().allow('')
}).unknown(true);

module.exports = {
  crearFarmacoSchema,
  registrarLoteSchema,
  ajustarStockSchema
};
