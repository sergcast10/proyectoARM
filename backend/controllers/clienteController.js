const clientes = require('../models/cliente');
const clienteValidator = require ('../validators/clienteValidator');
const Paciente = require('../models/paciente');
const mongoose = require('mongoose');
// Obtener todos los clientes
exports.listaClientes = async (req, res) => 
{
    try 
    {
        const clientelista = await clientes.find();
        res.json(clientelista);
    } 
    catch (error) 
    {
        console.error('Error al obtener clientes:', error);
        res.status(500).json({ error: 'Error al obtener clientes', detalle: error.message });
    }
};
 
exports.crearCliente = async (req, res) => {

   try 
   {
    const { error } = clienteValidator.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });
     const nuevoCliente = await clientes.create(req.body);
     res.status(201).json(nuevoCliente);
   } 
   catch (error) 
   {
    console.error('Error al crear cliente:', error);
    res.status(500).json({ error: 'Error al crear cliente', detalle: error.message });
  }
};

// Actualizar un cliente
exports.actualizarCliente = async (req, res) => {
    try 
    {
      const clienteActualizado = await clientes.findByIdAndUpdate(req.params.id,req.body, { new: true });
      res.json(clienteActualizado);
    } 
    catch (error) 
    {
      console.error('Error al actualizar cliente:', error);
      res.status(500).json({ error: 'No se pudo actualizar el cliente' });
    }
};

exports.eliminarCliente = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: `ID inválido: ${id}` });
  }

  try {
    const cliente = await clientes.findById(id);
    if (!cliente) 
      {
      return res.status(404).json({ error: 'Cliente no encontrado' });
    }

    // ✅ Verifica que el nombre esté disponible
    if (!cliente.nombre || typeof cliente.nombre !== 'string') 
    {
      return res.status(400).json({ error: 'Nombre del cliente no disponible para trazabilidad' });
    }
    console.log('Actualizando pacientes vinculados con nombre:', cliente.nombre);
    // ✅ Preservar trazabilidad en pacientes
 
    try 
    {
      await Paciente.updateMany(
        { 'cliente.id': new mongoose.Types.ObjectId(id) }, // ← aquí va la conversión
        {
          $unset: { 'cliente.id': 1 },
          $set: { 'cliente.nombre': cliente.nombre }
        },
        { strict: false }
      );
    } 
    catch (updateError) 
    {
      console.error('Error al actualizar pacientes:', updateError);
      return res.status(500).json({ error: 'Error al preservar trazabilidad en pacientes' });
    }
    // ✅ Eliminar cliente
    await clientes.findByIdAndDelete(id);

    res.json({ mensaje: 'Cliente eliminado correctamente y trazabilidad preservada' });
  } 
  catch (error) 
  {
    console.error('Error al eliminar cliente:', error);
    res.status(500).json({ error: 'Error al eliminar cliente', detalle: error.message });
  }
};

exports.obtenerClientePorId = async (req, res) => {
  try {
    const cliente = await clientes.findById(req.params.id);
    if (!cliente) {
      return res.status(404).json({ error: 'Cliente no encontrado' });
    }
    res.json(cliente);
  } catch (error) {
    console.error('Error al obtener cliente por ID:', error);
    res.status(500).json({ error: 'Error al obtener cliente', detalle: error.message });
  }
}

exports.buscarClientes = async (req, res) => {
  const { nombre } = req.query;
  try {
    const clientesEncontrados = await clientes.find({ nombre: new RegExp(nombre, 'i') });
    res.json(clientesEncontrados);
  } catch (error) {
    console.error('Error al buscar clientes:', error);
    res.status(500).json({ error: 'Error al buscar clientes', detalle: error.message });
  }
}


