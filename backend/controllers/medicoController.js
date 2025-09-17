const medicoSchema = require('../models/medico');
const mongoose = require('mongoose');
exports.listarMedicos = async (req, res) => {
    try {
        const medicos = await medicoSchema.find();
        res.json(medicos);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al obtener los medicos' });
    }
}

exports.crearMedico = async (req, res) => {
    const crearMedico = new medicoSchema(req.body);
    try {
        await crearMedico.save();
        res.status(201).json(crearMedico);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al crear el medico' });
    }
}

exports.BuscarMedicoPorId = async (req, res) => {
    const { id } = req.params;
    try {
        const medico = await medicoSchema.findById(id);
        if (!medico) {
            return res.status(404).json({ error: 'Medico no encontrado' });
        }
        res.json(medico);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al obtener el medico' });
    }
}   

exports.actualizarMedico = async (req, res) => {
  const { id } = req.params;


    console.log('ID recibido:', req.params.id);
    console.log('Payload recibido:', req.body);
  // Validación estricta del ObjectId
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'ID inválido para MongoDB' });
  }

  try {
    const actualizado = await medicoSchema.findByIdAndUpdate(id, req.body, { new: true });
    if (!actualizado) {
      return res.status(404).json({ error: 'Médico no encontrado' });
    }
    res.json(actualizado);
  } catch (error) {
    console.error('Error al actualizar médico:', error.message);
    res.status(500).json({ error: 'Error interno al actualizar médico' });
  }
};

 

exports.eliminarMedico = async (req, res) => {
  const { id } = req.params;

  // Validar el ID
  if (!mongoose.Types.ObjectId.isValid(id)) {
    console.warn('ID inválido para MongoDB');
    return res.status(400).json({ error: 'ID inválido' });
  }

  try {
    const medicoEliminado = await medicoSchema.findByIdAndDelete(id);

    if (!medicoEliminado) {
      return res.status(404).json({ error: 'Médico no encontrado' });
    }

    console.log('✅ Médico eliminado:', medicoEliminado);
    res.status(200).json({ mensaje: 'Médico eliminado correctamente' });
  } catch (error) {
    console.error('❌ Error al eliminar médico:', error);
    res.status(500).json({ error: 'Error interno al eliminar médico' });
  }
};



