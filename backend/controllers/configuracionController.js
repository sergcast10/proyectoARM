const Configuracion = require('../models/configuracion');

exports.obtenerConfiguracion = async (req, res) => {
  try {
    let config = await Configuracion.findOne();
    if (!config) {
      // Crear una configuración por defecto si no existe
      config = new Configuracion({});
      await config.save();
    }
    res.json(config);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener la configuración' });
  }
};

exports.actualizarConfiguracion = async (req, res) => {
  try {
    let config = await Configuracion.findOne();
    if (!config) {
      config = new Configuracion(req.body);
    } else {
      Object.assign(config, req.body);
    }

    if (req.file) {
      config.logo = {
        data: req.file.buffer,
        contentType: req.file.mimetype
      };
    }

    await config.save();
    res.json({ message: 'Configuración actualizada correctamente', config });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar la configuración' });
  }
};
