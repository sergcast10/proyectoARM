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
    trim: true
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
InsumoSchema.index({ tenantId: 1, clave: 1 });
InsumoSchema.index({ insumo: 'text', grupo: 'text' });

const tenantPlugin = require('../utils/tenantPlugin');
InsumoSchema.plugin(tenantPlugin);

module.exports = mongoose.model('Insumo', InsumoSchema);
