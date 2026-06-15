const Cotizacion = require('../../../models/cotizaciones');

module.exports = {
  accion: 'BUSCAR_COTIZACIONES',
  execute: async (intencion) => {
    let resultado = null;
    let respuestaVoz = intencion.respuestaVoz;

    if (intencion.busqueda) {
      resultado = await Cotizacion.find({
        $or: [
          { cliente: new RegExp(intencion.busqueda, 'i') },
          { folio: new RegExp(intencion.busqueda, 'i') }
        ]
      }).limit(10);
      
      if (resultado && resultado.length > 0) {
        respuestaVoz = `Encontré ${resultado.length} cotizaciones que coinciden con la búsqueda.`;
      } else {
        respuestaVoz = "No encontré cotizaciones con esos datos.";
      }
    } else {
      resultado = await Cotizacion.find().sort({ createdAt: -1 }).limit(5);
      respuestaVoz = "Abriendo las cotizaciones más recientes.";
    }

    return { data: resultado, respuestaVoz };
  }
};
