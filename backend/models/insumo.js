const mongoose = require('mongoose');

const InsumoSchema = new mongoose.Schema({
  grupo: { 
    type: String, 
    required: [true, 'El grupo es obligatorio'], 
    trim: true 
  },
  clave: { 
    type: String, 
    required: [true, 'La clave es obligatoria'], 
    trim: true,
    unique: true
  },
  insumo: { 
    type: String, 
    required: [true, 'El nombre del insumo es obligatorio'], 
    trim: true 
  },
  descripcion: { 
    type: String, 
    trim: true 
  },
  indicaciones: { 
    type: String, 
    trim: true 
  },
  activo: { 
    type: Boolean, 
    default: true 
  }
}, {
  timestamps: true
});

// Índices para mejorar las búsquedas por clave o texto
InsumoSchema.index({ clave: 1 });
InsumoSchema.index({ insumo: 'text', grupo: 'text' });

module.exports = mongoose.model('Insumo', InsumoSchema);
