const Paciente = require('../../../models/paciente');

module.exports = {
  accion: 'BUSCAR_PACIENTE',
  execute: async (intencion) => {
    if (intencion.busqueda) {
      const resultado = await Paciente.find({
        $or: [
          { nombre: new RegExp(intencion.busqueda, 'i') },
          { apellidoPaterno: new RegExp(intencion.busqueda, 'i') }
        ]
      }).limit(5);
      
      let respuestaVoz = intencion.respuestaVoz;
      if (resultado && resultado.length > 0) {
        respuestaVoz = `Encontré ${resultado.length} pacientes que coinciden con la búsqueda.`;
      } else {
        respuestaVoz = "No logré encontrar a ningún paciente con ese nombre en la base de datos.";
      }
      return { data: resultado, respuestaVoz };
    }
    return { data: null };
  }
};
