const Cliente = require('../../../models/cliente');

module.exports = {
  accion: 'BUSCAR_CLIENTE',
  execute: async (intencion) => {
    if (intencion.busqueda) {
      const resultado = await Cliente.find({
        nombre: new RegExp(intencion.busqueda, 'i') 
      }).limit(5);
      
      let respuestaVoz = intencion.respuestaVoz;
      if (resultado && resultado.length > 0) {
        respuestaVoz = `Encontré al cliente ${resultado[0].nombre}.`;
      } else {
        respuestaVoz = "No hay resultados para ese corporativo.";
      }
      return { data: resultado, respuestaVoz };
    }
    return { data: null };
  }
};
