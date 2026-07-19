const Receta = require('../../../models/receta');
const Paciente = require('../../../models/paciente');

module.exports = {
  accion: 'BUSCAR_RECETAS',
  execute: async (intencion) => {
    let resultado = null;
    let respuestaVoz = intencion.respuestaVoz;

    if (intencion.busqueda) {
      const pacientesRecetas = await Paciente.find({
        $or: [
          { nombre: new RegExp(intencion.busqueda, 'i') },
          { apellidoPaterno: new RegExp(intencion.busqueda, 'i') }
        ]
      }).select('_id');
      
      if (pacientesRecetas.length > 0) {
        resultado = await Receta.find({
          paciente: { $in: pacientesRecetas.map(p => p._id) }
        }).populate('paciente', 'nombre apellidoPaterno').limit(10);
        
        if (resultado && resultado.length > 0) {
          respuestaVoz = `Encontré ${resultado.length} recetas médicas. Abriendo el visor en pantalla.`;
        } else {
          respuestaVoz = "Encontré al paciente, pero no tiene recetas médicas registradas.";
        }
      } else {
        respuestaVoz = "No encontré a ningún paciente con ese nombre para buscar sus recetas.";
      }
    } else {
      resultado = await Receta.find().populate('paciente', 'nombre apellidoPaterno').sort({ createdAt: -1 }).limit(5);
      respuestaVoz = "Te muestro las últimas recetas registradas en el sistema.";
    }

    return { data: resultado, respuestaVoz };
  }
};
