// utils/generateTempFilePath.js
const path = require('path');
const { v4: uuidv4 } = require('uuid');

/**
 * Genera una ruta temporal única para archivos
 * @param {String} prefix - Prefijo del nombre del archivo
 * @param {String} extension - Extensión del archivo (ej. 'pdf')
 * @returns {String} Ruta completa del archivo temporal
 */
exports.generarArchivoTemporal = (prefix = 'file', extension = 'pdf') => {
  const uniqueName = `${prefix}-${uuidv4()}.${extension}`;
  return path.join(__dirname, '../temp', uniqueName);
};

 