/**
 * Genera un archivo en memoria y lo envía como respuesta HTTP.
 * @param {Object} options
 * @param {Function} options.generator - Función que genera el archivo (recibe datos y devuelve Buffer)
 * @param {Object} options.data - Datos para generar el archivo
 * @param {Object} options.res - Objeto response de Express
 * @param {String} options.contentType - Tipo de contenido (ej. 'application/pdf')
 * @param {Boolean} options.download - Si es true, se fuerza descarga
 */
exports.enviarArchivoGenerado = async ({ generator, data, res, contentType, download = false }) => {
  try {
    const buffer = await generator(data);

    res.setHeader('Content-Type', contentType);
    res.setHeader(
      'Content-Disposition',
      `${download ? 'attachment' : 'inline'}; filename=factura.${contentType.includes('excel') ? 'xlsx' : 'pdf'}`
    );

    res.send(buffer);
  } catch (error) {
    console.error('❌ Error al generar y enviar archivo:', error);
    res.status(500).json({ error: 'Error al generar archivo' });
  }
};