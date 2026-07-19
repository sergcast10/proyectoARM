const Factura = require('../../../models/factura');

module.exports = {
  accion: 'BUSCAR_FACTURAS',
  execute: async (intencion) => {
    let resultado = null;
    let respuestaVoz = intencion.respuestaVoz;

    if (intencion.busqueda) {
      resultado = await Factura.find({
        $or: [
          { Nombre: new RegExp(intencion.busqueda, 'i') },
          { rfc: new RegExp(intencion.busqueda, 'i') },
          { folio: new RegExp(intencion.busqueda, 'i') },
          { uuid: new RegExp(intencion.busqueda, 'i') }
        ]
      }).limit(10);
      
      if (resultado && resultado.length > 0) {
        respuestaVoz = `Encontré ${resultado.length} facturas que coinciden con esos datos.`;
      } else {
        respuestaVoz = "No encontré facturas con esa información.";
      }
    } else {
      resultado = await Factura.find().sort({ createdAt: -1 }).limit(5);
      respuestaVoz = "Abriendo las facturas fiscales más recientes.";
    }

    return { data: resultado, respuestaVoz };
  }
};
