const mongoose = require('mongoose');
const tenantPlugin = require('../utils/tenantPlugin');

const MovimientoInventarioSchema = new mongoose.Schema({
  farmaco: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Farmaco', 
    required: true 
  },
  tipo: { 
    type: String, 
    enum: ['ENTRADA_COMPRA', 'DISPENSACION_RECETA', 'AJUSTE_MANUAL', 'MERMA_CADUCIDAD', 'DEVOLUCION'], 
    required: true 
  },
  cantidad: { 
    type: Number, 
    required: true 
  }, // Positivo para ingresos, negativo para salidas
  stockAnterior: { 
    type: Number, 
    required: true 
  },
  stockPosterior: { 
    type: Number, 
    required: true 
  },
  numeroLote: { 
    type: String, 
    trim: true,
    default: 'General'
  },
  fechaCaducidad: { 
    type: Date 
  },
  recetaId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Receta' 
  },
  folioReceta: { 
    type: String, 
    trim: true 
  },
  motivo: { 
    type: String, 
    trim: true 
  },
  usuario: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Usuario' 
  },
  usuarioNombre: { 
    type: String, 
    trim: true, 
    default: 'Sistema' 
  }
}, {
  timestamps: true
});

MovimientoInventarioSchema.plugin(tenantPlugin);

module.exports = mongoose.model('MovimientoInventario', MovimientoInventarioSchema);
