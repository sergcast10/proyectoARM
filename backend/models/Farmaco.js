const mongoose = require('mongoose');

const LoteSubSchema = new mongoose.Schema({
  numeroLote: { type: String, required: true, trim: true },
  fechaCaducidad: { type: Date, required: true },
  cantidad: { type: Number, required: true, min: 0 },
  precioCompra: { type: Number, default: 0, min: 0 },
  fechaIngreso: { type: Date, default: Date.now },
  activo: { type: Boolean, default: true }
}, { _id: true });

const FarmacoSchema = new mongoose.Schema({
  nombreComercial: { type: String, required: true, trim: true },
  nombreGenerico: { type: String, required: true, trim: true },
  claveInsumo: { type: String, trim: true }, // Clave oficial compendio / SSA
  codigoBarras: { type: String, trim: true }, // EAN-13 o UPC
  sustanciaActiva: { type: String, trim: true }, 
  formaFarmaceutica: { type: String }, // Cápsulas, Tabletas, etc.
  concentracion: { type: String }, // 500mg, 10mg/ml, etc.
  presentacion: { type: String, required: true }, // Ej: Tabletas 500mg, Suspensión 250mg/5ml
  categoria: { 
    type: String, 
    enum: ['antivirales', 'antibioticos', 'antiinflamatorios', 'analgesicos', 'antihistaminicos', 'neurologicos', 'cardiovasculares', 'oncologicos', 'endocrinos', 'antidepresivos', 'gastrointestinales', 'vacunas', 'inmunosupresores', 'otros'], 
    required: true 
  },
  fraccionControl: {
    type: String,
    enum: ['libre_venta', 'receta', 'antibiotico', 'controlado_f1', 'controlado_f2', 'controlado_f3'],
    default: 'libre_venta'
  },
  precioCosto: { type: Number, default: 0, min: 0 },
  precioVenta: { type: Number, default: 0, min: 0 },
  stockActual: { type: Number, default: 0, min: 0 },
  stockMinimo: { type: Number, default: 5, min: 0 },
  puntoReorden: { type: Number, default: 10, min: 0 },
  ubicacionAlmacen: { type: String, trim: true, default: 'Estante General' },
  lotes: [LoteSubSchema],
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

// Sincronizar automáticamente stockActual con la suma de lotes si existen
FarmacoSchema.pre('save', function(next) {
  if (this.lotes && this.lotes.length > 0) {
    this.stockActual = this.lotes
      .filter(l => l.activo !== false)
      .reduce((sum, l) => sum + (Number(l.cantidad) || 0), 0);
  }
  next();
});

const tenantPlugin = require('../utils/tenantPlugin');
FarmacoSchema.plugin(tenantPlugin);

module.exports = mongoose.model('Farmaco', FarmacoSchema);

