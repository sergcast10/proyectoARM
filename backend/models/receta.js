const mongoose = require('mongoose');
const crypto = require('crypto');
const auditPlugin = require('../utils/auditPlugin');

const recetaSchema = new mongoose.Schema({
  paciente: { type: mongoose.Schema.Types.ObjectId, ref: 'Paciente', required: true },
  medico: { type: mongoose.Schema.Types.ObjectId, ref: 'medico', required: true },
  fecha: { type: Date, default: Date.now },
  medicamentos: [{
    nombre: { type: String, required: true },
    dosis: { type: String, required: true }, // Texto libre "500 mg"
    valorDosis: { type: Number }, // Estructurado: 500
    unidadDosis: { type: String }, // Estructurado: mg
    frecuencia: { type: String, required: true }, // Texto libre "Cada 8 horas"
    periodoFrecuencia: { type: Number }, // Estructurado: 8
    unidadPeriodo: { type: String, default: 'h' }, // Estructurado: h
    duracion: { type: String, required: true },
    indicaciones: { type: String },
    claveInsumo: { type: String }, // Mantenimiento de trazabilidad con Vademécum
    cantidadSurtida: { type: Number, default: 0 },
    surtido: { type: Boolean, default: false }
  }],
  diagnostico: { type: String },
  estadoDispensacion: { 
    type: String, 
    enum: ['pendiente', 'parcial', 'surtida'], 
    default: 'pendiente' 
  },
  fechaDispensacion: { type: Date },
  dispensadoPor: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario' },
  hashValidacion: { type: String, unique: true }
}, { timestamps: true });

recetaSchema.pre('save', function(next) {
  if (this.isNew && !this.hashValidacion) {
    this.hashValidacion = crypto.randomBytes(16).toString('hex');
  }
  next();
});

recetaSchema.plugin(auditPlugin);
const tenantPlugin = require('../utils/tenantPlugin');
recetaSchema.plugin(tenantPlugin);

module.exports = mongoose.model('Receta', recetaSchema);
