const mongoose = require('mongoose');

// Schema genérico para resultados individuales
const ResultItemSchema = new mongoose.Schema({
  valor: { type: mongoose.Schema.Types.Mixed, required: true }, // Puede ser número o texto
  unidad: { type: String, default: '' },
  rangoReferencia: { type: String, default: '' },
  esAnormal: { type: Boolean, default: false },
  fuente: { type: String, enum: ['Manual', 'Maquina'], default: 'Manual' },
  fechaProcesamiento: { type: Date, default: Date.now }
}, { _id: false });

// 1. Biometría Hemática
const BiometriaHematicaSchema = new mongoose.Schema({
  eritrocitos: ResultItemSchema,
  hemoglobina: ResultItemSchema,
  hematocrito: ResultItemSchema,
  vcm: ResultItemSchema,
  hcm: ResultItemSchema,
  chcm: ResultItemSchema,
  plaquetas: ResultItemSchema,
  leucocitos: ResultItemSchema,
  neutrofilos: ResultItemSchema,
  linfocitos: ResultItemSchema,
  monocitos: ResultItemSchema,
  eosinofilos: ResultItemSchema,
  basofilos: ResultItemSchema
}, { _id: false });

// 2. Química Sanguínea
const QuimicaSanguineaSchema = new mongoose.Schema({
  glucosa: ResultItemSchema,
  urea: ResultItemSchema,
  creatinina: ResultItemSchema,
  acidoUrico: ResultItemSchema,
  colesterolTotal: ResultItemSchema,
  trigliceridos: ResultItemSchema,
  hdl: ResultItemSchema,
  ldl: ResultItemSchema,
  bilirrubinaTotal: ResultItemSchema,
  bilirrubinaDirecta: ResultItemSchema,
  bilirrubinaIndirecta: ResultItemSchema,
  ast: ResultItemSchema, // GOT
  alt: ResultItemSchema, // GPT
  fosfatasaAlcalina: ResultItemSchema,
  sodio: ResultItemSchema,
  potasio: ResultItemSchema,
  cloro: ResultItemSchema
}, { _id: false });

// 3. Coagulación
const CoagulacionSchema = new mongoose.Schema({
  tp: ResultItemSchema, // Tiempo de Protrombina
  ttp: ResultItemSchema, // Tiempo de Tromboplastina Parcial
  inr: ResultItemSchema,
  fibrinogeno: ResultItemSchema
}, { _id: false });

// 4. Inmunología
const InmunologiaSchema = new mongoose.Schema({
  grupoSanguineo: ResultItemSchema,
  rh: ResultItemSchema,
  pruebaEmbarazo: ResultItemSchema,
  vih: ResultItemSchema,
  vdrl: ResultItemSchema,
  factorReumatoide: ResultItemSchema,
  proteinaCReactiva: ResultItemSchema
}, { _id: false });

// 5. Examen General de Orina (EGO)
const ExamenOrinaSchema = new mongoose.Schema({
  fisico: {
    color: ResultItemSchema,
    aspecto: ResultItemSchema,
    densidad: ResultItemSchema,
    ph: ResultItemSchema
  },
  quimico: {
    glucosa: ResultItemSchema,
    proteinas: ResultItemSchema,
    cetonas: ResultItemSchema,
    bilirrubina: ResultItemSchema,
    urobilinogeno: ResultItemSchema,
    hemoglobina: ResultItemSchema,
    nitritos: ResultItemSchema,
    leucocitos: ResultItemSchema
  },
  microscopico: {
    eritrocitos: ResultItemSchema,
    leucocitos: ResultItemSchema,
    celulasEpiteliales: ResultItemSchema,
    cristales: ResultItemSchema,
    cilindros: ResultItemSchema,
    bacterias: ResultItemSchema,
    levaduras: ResultItemSchema
  }
}, { _id: false });

// Esquema Principal: Reporte de Laboratorio
const ReporteLaboratorioSchema = new mongoose.Schema({
  paciente: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Paciente',
    required: true 
  },
  medicoSolicitante: { 
    type: mongoose.Schema.Types.ObjectId,
    ref: 'medico',
    required: true 
  },
  expedienteClinico: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ExpedienteClinico'
  },
  fechaOrden: { type: Date, default: Date.now },
  fechaResultado: { type: Date },
  estado: { 
    type: String, 
    enum: ['pendiente', 'en_proceso', 'completado', 'cancelado'],
    default: 'pendiente'
  },

  // Gestión de Muestras de Laboratorio
  muestras: [{
    tipoMuestra: { type: String, required: true }, // Ej: Sangre, Orina, Heces, etc.
    codigoBarras: { type: String }, // Identificador único del tubo/contenedor
    estado: { 
      type: String, 
      enum: ['pendiente', 'recolectada', 'rechazada', 'procesada'], 
      default: 'pendiente' 
    },
    fechaRecoleccion: { type: Date },
    observaciones: { type: String }
  }],
  
  // Áreas del laboratorio (opcionales, solo se llenan las solicitadas)
  biometriaHematica: BiometriaHematicaSchema,
  quimicaSanguinea: QuimicaSanguineaSchema,
  coagulacion: CoagulacionSchema,
  inmunologia: InmunologiaSchema,
  examenOrina: ExamenOrinaSchema,

  observacionesGenerales: { type: String },

  // Firma Electrónica (SAT / e.firma)
  firmaElectronica: {
    cadenaOriginal: { type: String }, // Datos concatenados del reporte
    selloDigital: { type: String },   // La firma generada con la FIEL
    noCertificado: { type: String },  // Número de serie del certificado
    fechaFirma: { type: Date },
    hashQr: { type: String }          // Datos para generar el QR validador
  }
}, {
  timestamps: true // crea createdAt y updatedAt automáticamente
});

// Índices para búsquedas rápidas
ReporteLaboratorioSchema.index({ paciente: 1, fechaOrden: -1 });
ReporteLaboratorioSchema.index({ estado: 1 });

const tenantPlugin = require('../utils/tenantPlugin');
ReporteLaboratorioSchema.plugin(tenantPlugin);

module.exports = mongoose.model('ReporteLaboratorio', ReporteLaboratorioSchema);
