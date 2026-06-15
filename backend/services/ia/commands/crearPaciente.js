const Paciente = require('../../../models/paciente');

module.exports = {
  accion: 'CREAR_PACIENTE',
  execute: async (intencion) => {
    if (intencion.datos && intencion.datos.nombre) {
      const pacienteData = {
        nombre: intencion.datos.nombre,
        apellidoPaterno: intencion.datos.apellidoPaterno || 'No especificado',
        sexo: intencion.datos.sexo || 'Otro',
        fechaNacimiento: intencion.datos.fechaNacimiento || new Date()
      };
      const nuevoPaciente = new Paciente(pacienteData);
      const resultado = await nuevoPaciente.save();
      return { data: resultado };
    } else {
      return { respuestaVoz: "Me falta el nombre del paciente para poder registrarlo." };
    }
  }
};
