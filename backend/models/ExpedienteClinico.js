const mongoose = require('mongoose');

const ExpedienteClinicoSchema = new mongoose.Schema({
  paciente: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Paciente',
    required: true,
    unique: true // Generalmente, un paciente tiene solo un expediente
  },
  fechaApertura: { type: Date, default: Date.now },
  
  // Antecedentes Heredofamiliares
  antecedentesHeredofamiliares: { type: String, default: '' },
  
  // Antecedentes Personales Patológicos
  antecedentesPatologicos: { type: String, default: '' },
  
  // Antecedentes Personales No Patológicos
  antecedentesNoPatologicos: { type: String, default: '' },
  
  // Alergias
  alergias: { type: String, default: 'Ninguna' },
  
  // Tipificación Sanguínea
  tipoSangre: { 
    type: String, 
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Desconocido'],
    default: 'Desconocido'
  },
  
  // Notas generales o evolución
  notasEvolucion: [{
    fecha: { type: Date, default: Date.now },
    medico: { type: mongoose.Schema.Types.ObjectId, ref: 'medico' },
    nota: { type: String, required: true },
    signosVitales: {
      presionArterial: String,
      frecuenciaCardiaca: Number,
      frecuenciaRespiratoria: Number,
      temperatura: Number,
      peso: Number,
      talla: Number
    }
  }]
}, {
  timestamps: true // crea createdAt y updatedAt automáticamente
});

module.exports = mongoose.model('ExpedienteClinico', ExpedienteClinicoSchema);
