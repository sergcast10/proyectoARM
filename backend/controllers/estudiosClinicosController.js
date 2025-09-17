import estudioClinico from "../models/estudioClinico";


class EstudiosClinicosController {
   
    // Método para listar todos los estudios clínicos
    async listarEstudiosClinicos(req, res) {
        try {
          const estudiosClinicos = await estudioClinico.find();
          res.json(estudiosClinicos);
        } catch (error) {
          res.status(500).json({ error: 'Error al listar estudios clínicos' });
        }
      }

      async crearEstudioClinico(req, res) {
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
            precio: parseFloat(precio),
            iva: parseFloat(iva)
          });

          await nuevoEstudioClinico.save();
          res.status(201).json(nuevoEstudioClinico);
        } catch (error) {
          res.status(400).json({ error: 'Error al crear estudio clínico' });
        }
      }
  }