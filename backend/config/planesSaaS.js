/**
 * Catálogo maestro y configuración de Planes SaaS y Facturación Recurrente
 */
const PLANES_SAAS = [
  {
    id: 'basico',
    nombre: 'Plan Básico',
    precioMensual: 499,
    precioAnual: 4990,
    limiteUsuarios: 5,
    caracteristicas: [
      'Hasta 5 Usuarios',
      'Gestión de Citas y Turnos',
      'Recetas Médicas Digitales',
      'Soporte Estándar'
    ]
  },
  {
    id: 'profesional',
    nombre: 'Plan Profesional (Recomendado)',
    precioMensual: 999,
    precioAnual: 9990,
    limiteUsuarios: 25,
    caracteristicas: [
      'Hasta 25 Usuarios',
      'Módulo de Laboratorio Clínico',
      'Facturación Electrónica CFDI 4.0',
      'Agente de WhatsApp Automatizado',
      'Soporte Prioritario'
    ]
  },
  {
    id: 'enterprise',
    nombre: 'Plan Enterprise Hospitalario',
    precioMensual: 1999,
    precioAnual: 19990,
    limiteUsuarios: 100,
    caracteristicas: [
      'Usuarios Ilimitados',
      'Interfaces LIS y Analizadores en Tiempo Real',
      'Asistente Médico IA Multimodal',
      'Múltiples Sucursales y Sedes',
      'SLA 99.9% y Soporte 24/7'
    ]
  }
];

const PRECIOS_PLANES = {
  basico: 499,
  profesional: 999,
  enterprise: 1999
};

const DIAS_GRACIA_DEFAULT = 3;
const DIAS_VIGENCIA_BASE = 30;

module.exports = {
  PLANES_SAAS,
  PRECIOS_PLANES,
  DIAS_GRACIA_DEFAULT,
  DIAS_VIGENCIA_BASE
};
