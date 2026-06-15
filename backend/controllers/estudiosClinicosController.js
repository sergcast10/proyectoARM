const estudioClinico = require("../models/estudioClinico");

class EstudiosClinicosController {
   
    // Método para listar todos los estudios clínicos
    listarEstudiosClinicos = async (req, res) => {
        try {
          const { campo, valor } = req.query;
          let filtro = {};

          if (campo && valor) {
            filtro[campo] = new RegExp(valor, 'i');
          }

          const estudiosClinicos = await estudioClinico.find(filtro);
          res.json(estudiosClinicos);
        } catch (error) {
          console.error('Error al listar estudios clínicos:', error);
          res.status(500).json({ error: 'Error al listar estudios clínicos' });
        }
      }

      validarEstudioClinico = (data) => {
        const errores = {};
        if (!data.codigoEstudio) errores.codigoEstudio = 'El código es requerido';
        if (!data.nombreAnalisis) errores.nombreAnalisis = 'El nombre es requerido';
        return errores;
      }

      crearEstudioClinico = async (req, res) => {
        const { codigoEstudio, nombreAnalisis, precio, iva } = req.body;

        // Validación manual
        const errores = this.validarEstudioClinico(req.body);
        if (Object.keys(errores).length > 0) {
          return res.status(400).json({ errores });
        }

        try {
          const nuevoEstudioClinico = new estudioClinico({
            codigoEstudio,
            nombreAnalisis,
            precio: parseFloat(precio) || 0,
            iva: parseFloat(iva) || 0
          });

          await nuevoEstudioClinico.save();
          res.status(201).json(nuevoEstudioClinico);
        } catch (error) {
          console.error('Error al crear estudio:', error);
          res.status(400).json({ error: 'Error al crear estudio clínico' });
        }
      }

      actualizarEstudioClinico = async (req, res) => {
        const { id } = req.params;
        const { codigoEstudio, nombreAnalisis, precio, iva } = req.body;

        try {
          const estudioActualizado = await estudioClinico.findByIdAndUpdate(
            id,
            { codigoEstudio, nombreAnalisis, precio, iva },
            { new: true, runValidators: true }
          );

          if (!estudioActualizado) {
            return res.status(404).json({ error: 'Estudio clínico no encontrado' });
          }

          res.json(estudioActualizado);
        } catch (error) {
          console.error('Error al actualizar estudio:', error);
          res.status(400).json({ error: 'Error al actualizar estudio clínico' });
        }
      }

      eliminarEstudioClinico = async (req, res) => {
        const { id } = req.params;

        try {
          const estudioEliminado = await estudioClinico.findByIdAndDelete(id);

          if (!estudioEliminado) {
            return res.status(404).json({ error: 'Estudio clínico no encontrado' });
          }

          res.json({ message: 'Estudio clínico eliminado' });
        } catch (error) {
          console.error('Error al eliminar estudio:', error);
          res.status(500).json({ error: 'Error al eliminar estudio clínico' });
        }
      }
  }

module.exports = new EstudiosClinicosController();