const mongoose = require('mongoose');

const DispositivoKioscoSchema = new mongoose.Schema({
  token: { 
    type: String, 
    required: true, 
    unique: true,
    index: true 
  },
  nombre: { 
    type: String, 
    trim: true,
    default: 'Tableta Kiosco' 
  },
  ip: { 
    type: String, 
    default: '' 
  },
  userAgent: { 
    type: String, 
    default: '' 
  },
  activo: { 
    type: Boolean, 
    default: true 
  },
  ultimoUso: { 
    type: Date, 
    default: Date.now 
  },
  tenantId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Organizacion',
    default: null 
  }
}, { 
  timestamps: true 
});

module.exports = mongoose.model('DispositivoKiosco', DispositivoKioscoSchema);
