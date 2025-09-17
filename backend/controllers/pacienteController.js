const Orden = require('../models/ordenes');
const paciente = require("../models/paciente");
const Cliente = require("../models/cliente");
const pacienteValidator = require('../validators/pacienteValidator');
const mongoose = require('mongoose');
    // Método para listar todos los estudios clínicos
    exports.listaPacientes = async (req, res) => 
    {
      try 
      {
          const pacientes = await paciente.find().populate('cliente');
          
          res.json(pacientes);
      } 
      catch (error) 
      {
          res.status(500).json({ error: 'Error al obtener pacientes' });
      }
    }

        // Método para obtener un estudio clínico por ID
    exports.obtenerPacientePorId = async (req, res) => 
    {
        try 
        {
            const { id } = req.params;
            const paciente = await paciente.findById(id);
            if (!paciente) 
            {
                return res.status(404).json({ error: 'paciente no encontrado' });
            }
            res.json(paciente);
        } 
        catch (error) 
        {
            res.status(400).json({ error: 'Error al obtener paciente' });
        }
    }
    // Método para buscar pacientes por nombre
    exports.buscarPacientesPorNombre = async (req, res) => 
    {
        try 
        {
            const { nombre } = req.query;
            const pacientes = await paciente.find({ nombre: new RegExp(nombre, 'i') });
            res.json(pacientes);
        } 
        catch (error) 
        {
            res.status(500).json({ error: 'Error al buscar pacientes' });
        }
    }

    // Método para obtener todas las órdenes con información del paciente
    exports.obtenerOrdenesConPaciente = async (req, res) => 
    {
        // Método para obtener todas las órdenes con información del paciente
        try 
        {
            const ordenes = await Orden.find().populate('pacienteId', 'nombre');
            res.json(ordenes);
        } 
        catch (error) 
        {
            res.status(500).json({ error: 'Error al obtener órdenes' });
        }

    };
    // Método para crear un estudio clínico
 
exports.crearPaciente = async (req, res) => {
  // Validación con Joi/Zod
  const { error } = pacienteValidator.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const {
    clienteId,
    nombre,
    apellido,
    genero,
    fechaNacimiento,
    telefono,
    direccion,
    email,
    padreTutor,
    comentarios,
    ofertas,
    activo
  } = req.body;

  // Validación defensiva del clienteId
  if (!mongoose.Types.ObjectId.isValid(clienteId)) {
    return res.status(400).json({ error: 'ID de cliente inválido' });
  }

  // Validación defensiva de fechaNacimiento
  const fecha = new Date(fechaNacimiento);
  if (isNaN(fecha.getTime()) || fecha > new Date()) {
    return res.status(400).json({ error: 'Fecha de nacimiento inválida o futura' });
  }

  try {
    const cliente = await Cliente.findById(clienteId);
    if (!cliente) {
      return res.status(404).json({ error: 'Cliente no encontrado' });
    }

    const nuevoPaciente = new paciente({
      nombre,
      apellido,
      genero,
      fechaNacimiento: fecha,
      telefono,
      direccion,
      email,
      padreTutor,
      comentarios: typeof comentarios === 'string' ? comentarios.trim() : '',
      ofertas: Boolean(ofertas),
      activo: activo !== undefined ? activo : true,
      cliente: {
        id: cliente._id,
        nombre: cliente.nombre
      }
    });

    await nuevoPaciente.save();

    console.log(`[AUDITORÍA] Paciente creado: ${nombre} (${cliente._id}) - ${fecha.toISOString()}`);
    res.status(201).json(nuevoPaciente);
  } catch (error) {
    console.error(`[ERROR] Fallo al crear paciente: ${nombre} (${clienteId})`, error);
    res.status(500).json({ error: 'Error al guardar paciente', detalle: error.message });
  }
};

    // Método para actualizar un estudio clínico

    exports.actualizarPaciente = async (req, res) => 
    {
        try 
        {
            const { id } = req.params;
            const pacienteActualizado = await paciente.findByIdAndUpdate(id, req.body, { new: true });
            res.json(pacienteActualizado);
        } 
        catch (error) 
        {
            res.status(400).json({ error: 'Error al actualizar estudio clínico', message: error.message });
        }
    }

    // Método para eliminar un estudio clínico
    exports.eliminarPaciente = async (req, res) => 
    {
        try 
        {
            const { id } = req.params;
            const pacienteEliminado = await paciente.findByIdAndDelete(id);
            res.json(pacienteEliminado);
        } 
        catch (error) 
        {
            res.status(400).json({ error: 'Error al eliminar estudio clínico' });
        }
    }
