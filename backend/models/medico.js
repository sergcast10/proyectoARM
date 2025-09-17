const mongoose = require('mongoose');
 
const medicoSchema = new mongoose.Schema({
  idMedico: { type: mongoose.Schema.Types.ObjectId, auto: true },
  nombre: { type: String, required: true },
  especialidad: { type: String },
  telefono: { type: String },
  email: { type: String },
  activo: { type: Boolean, default: true },
  // cliente: { type: mongoose.Schema.Types.ObjectId, ref: 'cliente', required: true },
  fechaCreacion: { type: Date, default: Date.now },
  fechaActualizacion: { type: Date, default: Date.now },
  precios: [
  {
    servicio: { type: String, required: true },
    precio: { type: Number, required: true },
    tipo:{ type: String,required: true }, // 'consulta', 'procedimiento', etc.
    entidad: { type: String, required: true},
    aplicaIVA: { type: Boolean, default: false },
    porcentajeIVA: { type: Number, enum: [0, 8, 16], default: 0 },
    descuentoBase: { type: Number, min: 0, max: 100, default: 0 }
  }
    ]
  

});

module.exports = mongoose.model('medico', medicoSchema);