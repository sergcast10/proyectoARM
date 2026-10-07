const AppError = require('../utils/AppError');

/**
 * Normaliza recursivamente valores provenientes de componentes de interfaz (Selects, HeadlessUI, React Hook Form)
 * donde un dropdown envía un objeto { value, label } o { _id, nombre } en lugar de un valor escalar,
 * o envía números para campos de texto como teléfonos, códigos postales o regímenes fiscales.
 */
function normalizarPayload(data) {
  if (data === null || data === undefined) return data;
  if (Array.isArray(data)) return data.map(normalizarPayload);
  if (typeof data !== 'object') return data;

  const isSelectOption = (obj) => {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
    const keys = Object.keys(obj);
    if (keys.length <= 5) {
      if (obj.value !== undefined && (keys.includes('label') || keys.includes('name') || keys.length === 1)) {
        return obj.value;
      }
      if (obj._id !== undefined && (keys.includes('nombre') || keys.includes('name') || keys.includes('label') || keys.length <= 3)) {
        return String(obj._id);
      }
      if (obj.id !== undefined && (keys.includes('label') || keys.includes('name') || keys.length <= 3)) {
        return String(obj.id);
      }
    }
    return false;
  };

  const res = {};
  for (const [k, v] of Object.entries(data)) {
    const unwrapped = isSelectOption(v);
    if (unwrapped !== false) {
      res[k] = unwrapped;
    } else if (v && typeof v === 'object') {
      res[k] = normalizarPayload(v);
    } else {
      // Coerción defensiva de campos comunes que llegan como número desde selects o inputs numéricos
      if (['telefono', 'codigoPostal', 'regimenFiscal', 'cedulaProfesional'].includes(k) && typeof v === 'number') {
        res[k] = String(v);
      } else if (k === 'objetoImp' && typeof v === 'number') {
        res[k] = String(v).padStart(2, '0');
      } else {
        res[k] = v;
      }
    }
  }
  return res;
}

module.exports = (schema) => (req, res, next) => {
  const sanitizedBody = normalizarPayload(req.body);
  const { error, value } = schema.validate(sanitizedBody, { stripUnknown: true, convert: true });
  if (error) {
    const message = error.details.map((el) => el.message).join('. ');
    return next(new AppError(message, 400));
  }
  req.body = value; // Inyecta el objeto validado y limpio de campos no definidos
  next();
};
