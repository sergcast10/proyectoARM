const mongoose = require('mongoose');

const CIE11Schema = new mongoose.Schema({
  idEnfermedad: { type: String, required: true, unique: true }, // Ej: 1A00
  nombre: { type: String, required: true, trim: true },
  descripcion: { type: String },
  categoriaPrincipal: { type: String }, // Ej: Enfermedades infecciosas y parasitarias
  subcategoria: { type: String },
  referenciaOMS: { type: String }
}, {
  timestamps: true
});

CIE11Schema.index({ nombre: 'text', idEnfermedad: 'text' });

module.exports = mongoose.model('CIE11', CIE11Schema);
