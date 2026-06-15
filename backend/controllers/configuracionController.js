const Configuracion = require('../models/configuracion');
const logAction = require('../utils/logAction');

exports.obtenerConfiguracion = async (req, res) => {
  try {
    let config = await Configuracion.findOne();
    if (!config) {
      console.log('🆕 No se encontró configuración, creando una con valores por defecto...');
      // Crear una configuración con valores por defecto (provistos por el esquema)
      config = new Configuracion({});
      await config.save();
    }
    res.json(config);
  } catch (error) {
    console.error('❌ Error en obtenerConfiguracion:', error);
    res.status(500).json({ error: 'Error al obtener la configuración' });
  }
};

exports.actualizarConfiguracion = async (req, res) => {
  try {
    let config = await Configuracion.findOne();
    if (!config) {
      config = new Configuracion(req.body);
    } else {
      // 🛡️ Solo permitir campos de negocio, evitar inyectar campos internos
      const { rfc, razonSocial, direccion, telefono, email, regimenFiscal, noCertificadoSAT } = req.body;
      if (rfc) config.rfc = rfc;
      if (razonSocial) config.razonSocial = razonSocial;
      if (direccion) config.direccion = direccion;
      if (telefono) config.telefono = telefono;
      if (email) config.email = email;
      if (regimenFiscal) config.regimenFiscal = regimenFiscal;
      if (noCertificadoSAT) config.noCertificadoSAT = noCertificadoSAT;
    }

    if (req.file) {
      config.logo = {
        data: req.file.buffer,
        contentType: req.file.mimetype
      };
    }

    await config.save();
    
    await logAction({
      userId: req.user?.id || null,
      nickname: req.user?.nickname || 'Sistema',
      action: `Configuración actualizada`,
      req,
      io: req.app.get('io')
    });

    res.json({ message: 'Configuración actualizada correctamente', config });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar la configuración' });
  }
};
