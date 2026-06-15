/**
 * backend/utils/satCatalogos.js
 * Centralización de los catálogos y descriptores estáticos del SAT (CFDI 4.0).
 */

const REGIMENES = {
  "601": "General de Ley Personas Morales",
  "603": "Personas Morales con Fines no Lucrativos",
  "605": "Sueldos y Salarios e Ingresos Asimilados a Salarios",
  "606": "Arrendamiento",
  "607": "Enajenación o Adquisición de Bienes",
  "608": "Demás ingresos",
  "610": "Residentes en el Extranjero sin Establecimiento Permanente en México",
  "611": "Ingresos por Dividendos (socios y accionistas)",
  "612": "Personas Físicas con Actividades Empresariales y Profesionales",
  "614": "Ingresos por intereses",
  "615": "Régimen de los ingresos por obtención de premios",
  "616": "Sin obligaciones fiscales",
  "620": "Sociedades Cooperativas de Producción que optan por diferir sus ingresos",
  "621": "Incorporación Fiscal",
  "622": "Actividades Agrícolas, Ganaderas, Silvícolas y Pesqueras",
  "623": "Opcional para Grupos de Sociedades",
  "624": "Coordinados",
  "625": "Régimen de las Actividades Empresariales con ingresos a través de Plataformas Tecnológicas",
  "626": "Régimen Simplificado de Confianza (RESICO)"
};

const USOS_CFDI = {
  "G01": "Adquisición de mercancías",
  "G02": "Devoluciones, descuentos o bonificaciones",
  "G03": "Gastos en general",
  "I01": "Construcciones",
  "I02": "Mobiliario y equipo de oficina por inversiones",
  "I03": "Equipo de transporte",
  "I04": "Equipo de cómputo y accesorios",
  "I05": "Dados, troqueles, moldes, matrices y herramental",
  "I06": "Comunicaciones telefónicas",
  "I07": "Comunicaciones satelitales",
  "I08": "Otra maquinaria y equipo",
  "D01": "Honorarios médicos, dentales y gastos hospitalarios",
  "D02": "Gastos médicos por incapacidad o discapacidad",
  "D03": "Gastos funerales",
  "D04": "Donativos",
  "D05": "Intereses reales efectivamente pagados por créditos hipotecarios (casa habitación)",
  "D06": "Aportaciones voluntarias al SAR",
  "D07": "Primas por seguros de gastos médicos",
  "D08": "Gastos de transportación escolar obligatoria",
  "D09": "Depósitos en cuentas especiales para el ahorro, primas que tengan como base planes de pensiones",
  "D10": "Pagos por servicios educativos (colegiaturas)",
  "CP01": "Pagos",
  "CN01": "Nómina",
  "S01": "Sin efectos fiscales"
};

/**
 * Obtiene la descripción de un Régimen Fiscal del SAT.
 * @param {string} codigo 
 * @param {string} fallback 
 * @returns {string}
 */
const obtenerNombreRegimen = (codigo, fallback = 'General de Ley Personas Morales') => {
  return REGIMENES[codigo] || (codigo ? `${codigo} — Régimen no catalogado` : fallback);
};

/**
 * Obtiene la descripción del Uso de CFDI del SAT.
 * @param {string} codigo 
 * @param {string} fallback 
 * @returns {string}
 */
const obtenerNombreUso = (codigo, fallback = 'G03 — Gastos en general') => {
  return USOS_CFDI[codigo] || (codigo ? `${codigo} — Uso no catalogado` : fallback);
};

module.exports = {
  REGIMENES,
  USOS_CFDI,
  obtenerNombreRegimen,
  obtenerNombreUso
};
