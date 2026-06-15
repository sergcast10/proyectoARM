const fs = require('fs').promises;
const path = require('path');

/**
 * Guarda un buffer en el sistema de archivos y retorna la ruta relativa.
 * @param {Buffer|String} content - Contenido a guardar.
 * @param {String} type - Tipo (pdf, excel, xml).
 * @param {String} fileName - Nombre del archivo.
 * @returns {Promise<String>} - Ruta relativa guardada.
 */
exports.saveFile = async (content, type, fileName) => {
  const baseDir = path.join(__dirname, '..', 'uploads', type);
  
  // Asegurar que el directorio existe
  await fs.mkdir(baseDir, { recursive: true });
  
  const filePath = path.join(baseDir, fileName);
  await fs.writeFile(filePath, content);
  
  // Retornamos ruta relativa para guardar en DB
  return `uploads/${type}/${fileName}`;
};

/**
 * Retorna la ruta absoluta de un archivo guardado.
 * @param {String} relativePath - Ruta guardada en la DB.
 * @returns {String} - Ruta absoluta.
 */
exports.getAbsolutePath = (relativePath) => {
  if (!relativePath) return null;
  return path.resolve(__dirname, '..', relativePath);
};
