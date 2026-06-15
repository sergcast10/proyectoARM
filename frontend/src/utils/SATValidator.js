/**
 * SATValidator.js
 * Utilidades para validación y normalización de datos fiscales bajo normatividad CFDI 4.0 (México).
 */

export const SATValidator = {
  /**
   * Valida la estructura de un RFC (Persona Física o Moral)
   */
  validarRFC: (rfc) => {
    if (!rfc) return false;
    const regex = /^([A-ZÑ&]{3,4}) ?(?:- ?)?(\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])) ?(?:- ?)?([A-Z\d]{2})([A\d])$/;
    return regex.test(rfc.toUpperCase().trim());
  },

  /**
   * Normaliza nombres para el SAT (Mayúsculas, sin S.A. de C.V., sin puntos)
   */
  normalizarNombre: (nombre) => {
    if (!nombre) return '';
    return nombre
      .toUpperCase()
      .trim()
      .replace(/S\.A\. DE C\.V\.|S\.A\.S\.|S\.A\.|S\.C\.|S\. DE R\.L\./g, '')
      .replace(/[.,]/g, '')
      .trim();
  },

  /**
   * Valida Código Postal (5 dígitos)
   */
  validarCP: (cp) => {
    return /^\d{5}$/.test(cp);
  },

  /**
   * Catálogos Comunes SAT
   */
  catalogos: {
    usoCFDI: [
      { id: 'G03', nombre: 'G03 — Gastos en general' },
      { id: 'D01', nombre: 'D01 — Honorarios médicos' },
      { id: 'S01', nombre: 'S01 — Sin efectos fiscales' },
      { id: 'CP01', nombre: 'CP01 — Pagos' }
    ],
    regimenFiscal: [
      { id: '601', nombre: '601 — General de Ley Personas Morales' },
      { id: '605', nombre: '605 — Sueldos y Salarios' },
      { id: '612', nombre: '612 — Actividades Empresariales' },
      { id: '626', nombre: '626 — RESICO' }
    ]
  }
};
