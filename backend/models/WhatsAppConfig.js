const mongoose = require('mongoose');

const OpcionMenuSchema = new mongoose.Schema({
  id: { type: String, required: true },
  clave: { type: String, default: '' },
  titulo: { type: String, required: true },
  descripcion: { type: String, default: '' },
  respuesta: { type: String, required: true },
  activo: { type: Boolean, default: true }
}, { _id: false });

const WhatsAppConfigSchema = new mongoose.Schema({
  botActivo: { 
    type: Boolean, 
    default: true 
  },
  nombreClinica: { 
    type: String, 
    default: 'Clínica & Laboratorio LABSYS' 
  },
  mensajeBienvenida: { 
    type: String, 
    default: '👋 ¡Hola! Bienvenido al asistente virtual de la clínica. Por favor escribe el número o la opción que necesitas:' 
  },
  horarios: { 
    type: String, 
    default: 'Lunes a Viernes de 7:00 AM a 7:00 PM. Sábados de 7:00 AM a 2:00 PM.' 
  },
  ubicacion: { 
    type: String, 
    default: 'Av. Principal #123, Colonia Centro, Mérida, Yucatán.' 
  },
  instruccionesAyuno: { 
    type: String, 
    default: 'Para análisis de Sangre, Perfil Lipídico y Glucosa se requieren de 8 a 12 horas de ayuno con agua simple únicamente.' 
  },
  notificarLlamadoTurno: {
    type: Boolean,
    default: true
  },
  notificarResultadoValidado: {
    type: Boolean,
    default: true
  },
  notificarCitaPaciente: {
    type: Boolean,
    default: true
  },
  notificarCitaDoctor: {
    type: Boolean,
    default: true
  },
  tiempoPausaHumanaMinutos: {
    type: Number,
    default: 30
  },
  sesionActiva: {
    type: Boolean,
    default: false
  },
  autoConectarAlIniciar: {
    type: Boolean,
    default: true
  },
  clienteConectado: {
    nombre: { type: String, default: '' },
    numero: { type: String, default: '' },
    platform: { type: String, default: '' },
    conectadoEn: { type: Date, default: null },
    ultimaConexion: { type: Date, default: null }
  },
  iaActiva: {
    type: Boolean,
    default: true
  },
  agendarCitasConIA: {
    type: Boolean,
    default: true
  },
  promptPersonalizadoIA: {
    type: String,
    default: ''
  },
  opcionesMenu: {
    type: [OpcionMenuSchema],
    default: [
      {
        id: 'opt-1',
        clave: '1',
        titulo: '📅 Citas de Consulta Médica',
        descripcion: 'Agendar o consultar disponibilidad con especialistas',
        respuesta: '🗓️ *Citas de Consulta Médica*\n\nPara agendar tu consulta médica, puedes indicarnos tu nombre y la especialidad médica deseada, o ingresar a nuestro portal de citas.',
        activo: true
      },
      {
        id: 'opt-2',
        clave: '2',
        titulo: '🧪 Laboratorio Clínico y Ayunos',
        descripcion: 'Requisitos de preparación y envío de resultados',
        respuesta: '🧪 *Laboratorio Clínico y Análisis de Sangre*\n\n• Horario de toma: Lun-Sáb 7:00 AM a 11:00 AM.\n• Ayuno: 8 a 12 horas con agua natural.\n• Si deseas consultar tus estudios, escribe *mis resultados* seguido de tu folio.',
        activo: true
      },
      {
        id: 'opt-3',
        clave: '3',
        titulo: '🚨 Atención de Urgencias Médicas',
        descripcion: 'Servicio de urgencias y triage médico',
        respuesta: '🚨 *Servicio de Urgencias Médicas*\n\nNuestra área de urgencias está disponible las 24 horas. Si estás sufriendo una emergencia médica crítica, por favor acude inmediatamente a nuestras instalaciones o comunícate al 911.',
        activo: true
      },
      {
        id: 'opt-4',
        clave: '4',
        titulo: '🎟️ Estado de Turnos y Sala de Espera',
        descripcion: 'Consultar el avance de tu turno en sala',
        respuesta: '🎟️ *Gestión de Turnos y Sala de Espera*\n\nPara conocer el estado de tu turno en tiempo real, escribe *turno* seguido de tu número de ticket (ejemplo: *turno A-001*).',
        activo: true
      },
      {
        id: 'opt-5',
        clave: '5',
        titulo: '💬 Hablar con Recepción / Asesor',
        descripcion: 'Atención personalizada con nuestro personal',
        respuesta: '👨‍💼 *Atención Personalizada*\n\nUn asesor de recepción ha recibido tu solicitud y te atenderá a la brevedad. Por favor indícanos tu nombre completo y motivo de consulta.',
        activo: true
      }
    ]
  }
}, {
  timestamps: true
});

const tenantPlugin = require('../utils/tenantPlugin');
WhatsAppConfigSchema.plugin(tenantPlugin);

module.exports = mongoose.model('WhatsAppConfig', WhatsAppConfigSchema);
