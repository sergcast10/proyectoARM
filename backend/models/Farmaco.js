const mongoose = require('mongoose');

const FarmacoSchema = new mongoose.Schema({
  nombreComercial: { type: String, required: true, trim: true },
  nombreGenerico: { type: String, required: true, trim: true },
  claveInsumo: { type: String, trim: true }, // Clave oficial compendio
  sustanciaActiva: { type: String, trim: true }, 
  formaFarmaceutica: { type: String }, // Cápsulas, Tabletas, etc.
  concentracion: { type: String }, // 500mg, 10mg/ml, etc.
  presentacion: { type: String, required: true }, // Ej: Tabletas 500mg, Suspensión 250mg/5ml
  categoria: { 
    type: String, 
    enum: ['antivirales', 'antibioticos', 'antiinflamatorios', 'analgesicos', 'antihistaminicos', 'neurologicos', 'cardiovasculares', 'oncologicos', 'endocrinos', 'antidepresivos', 'gastrointestinales', 'vacunas', 'inmunosupresores', 'otros'], 
    required: true 
  },
  descripcion: { type: String },
  contraindicaciones: [String],
  indicacionesIA: { type: String }, // Información extra para que Gemini sepa cuándo recomendarlo
  disponibilidadLocal: [{
    tienda: { type: String }, // Ej: Farmacias Guadalajara
    sucursal: { type: String } // Ej: Sucursal Centro / Avenida Juarez
  }],
  activo: { type: Boolean, default: true },
  requiereReceta: { type: Boolean, default: false },
  enFarmacia: { type: Boolean, default: true },
  origenGlobal: { type: Boolean, default: false }
}, {
  timestamps: true
});

FarmacoSchema.index({ nombreComercial: 'text', nombreGenerico: 'text' });

module.exports = mongoose.model('Farmaco', FarmacoSchema);
