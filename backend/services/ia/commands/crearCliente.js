const Cliente = require('../../../models/cliente');

module.exports = {
  accion: 'CREAR_CLIENTE',
  execute: async (intencion) => {
    if (intencion.datos && intencion.datos.nombre) {
      const clienteData = {
        nombre: intencion.datos.nombre,
        correo: intencion.datos.correo || 'correo@pendiente.com',
        telefono: intencion.datos.telefono || '0000000000'
      };
      const nuevoCliente = new Cliente(clienteData);
      const resultado = await nuevoCliente.save();
      return { data: resultado };
    } else {
      return { respuestaVoz: "Necesito al menos el nombre de la empresa para crear el cliente corporativo." };
    }
  }
};
