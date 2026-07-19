const mongoose = require('mongoose');

const configuracionSchema = new mongoose.Schema({
  nombreClinica: {
    type: String,
    required: true,
    trim: true,
    default: 'UNIDAD DE DIAGNOSTICO SALUD+PLUS'
  },
  razonSocial: {
    type: String,
    required: true,
    trim: true,
    default: 'UNIDAD DE DIAGNOSTICO SALUD+PLUS'
  },
  rfc: {
    type: String,
    required: true,
    trim: true,
    default: 'XAXX010101000'
  },
  direccion: {
    type: String,
    required: true,
    trim: true,
    default: 'Guerrero #2750 INT. 2, Juarez, Nuevo Laredo, TAM, MEX'
  },
  telefono: {
    type: String,
    trim: true,
    default: ''
  },
  correo: {
    type: String,
    trim: true,
    default: ''
  },
  logo: {
    data: Buffer,
    contentType: String
  },
  // Datos para facturación global
  seriePredeterminada: { type: String, default: 'A' },
  folioInicial: { type: Number, default: 1 },
  noCertificado: { type: String, default: '00001000000504465028' },
  noCertificadoSAT: { type: String, default: '00001000000504204441' },
  lugarExpedicion: { type: String, default: '88000' },
  regimenFiscalPredeterminado: { type: String, default: '601' }
}, {
  timestamps: true
});

module.exports = mongoose.model('Configuracion', configuracionSchema);
