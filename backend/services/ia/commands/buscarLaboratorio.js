const Resultado = require('../../../models/resultado');

module.exports = {
  accion: 'BUSCAR_LABORATORIO',
  execute: async (intencion) => {
    let resultado = null;
    let respuestaVoz = intencion.respuestaVoz;

    if (intencion.busqueda) {
      resultado = await Resultado.find({
        paciente: new RegExp(intencion.busqueda, 'i')
      }).limit(10);
      
      if (resultado && resultado.length > 0) {
        respuestaVoz = `He recuperado ${resultado.length} reportes de laboratorio para ese paciente.`;
      } else {
        resultado = await Resultado.find({ folioOrden: new RegExp(intencion.busqueda, 'i') });
        if (resultado && resultado.length > 0) {
          respuestaVoz = "Reporte de laboratorio encontrado por folio.";
        } else {
          respuestaVoz = "No encontré resultados de laboratorio con ese término.";
        }
      }
    } else {
      resultado = await Resultado.find().sort({ createdAt: -1 }).limit(5);
      respuestaVoz = "Te muestro los últimos resultados de los analizadores de laboratorio.";
    }

    return { data: resultado, respuestaVoz };
  }
};
