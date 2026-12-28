const fs = require('fs');
const path = require('path');
const Configuracion = require('../models/configuracion');
const Organizacion = require('../models/Organizacion');
const logAction = require('../utils/logAction');
const { tunelConfigSchema } = require('../validators/configuracionValidator');

exports.obtenerConfiguracion = async (req, res) => {
  try {
    let org = null;
    if (req.tenantId) {
      org = await Organizacion.findById(req.tenantId);
    }

    let config = await Configuracion.findOne();
    if (!config) {
      config = new Configuracion({});
      await config.save();
    }

    // Si hay una clínica activa (Tenant), superponer sus datos específicos
    if (org) {
      const configData = config.toObject();
      configData.nombreClinica = org.nombre;
      configData.razonSocial = org.razonSocial || org.nombre;
      configData.rfc = org.rfc || configData.rfc;
      configData.direccion = org.direccion || configData.direccion;
      configData.telefono = org.telefono || configData.telefono;
      configData.email = org.email || configData.email;
      configData.regimenFiscal = org.regimenFiscalPredeterminado || configData.regimenFiscal;
      configData.noCertificadoSAT = org.noCertificadoSAT || configData.noCertificadoSAT;
      configData.seriePredeterminada = org.seriePredeterminada || configData.seriePredeterminada;
      configData.folioInicial = org.folioInicial || configData.folioInicial;
      configData.modoImpresion = org.modoImpresion || configData.modoImpresion;
      configData.ipImpresora = org.ipImpresora || configData.ipImpresora;
      configData.puertoImpresora = org.puertoImpresora || configData.puertoImpresora;
      configData.anchoPapel = org.anchoPapel || configData.anchoPapel;
      configData.autoImprimirKiosco = org.autoImprimirKiosco !== undefined ? org.autoImprimirKiosco : configData.autoImprimirKiosco;
      configData.nombreDispositivoBT = org.nombreDispositivoBT || configData.nombreDispositivoBT;

      if (org.logo && org.logo.data) {
        configData.logo = org.logo;
      }
      return res.json(configData);
    }

    res.json(config);
  } catch (error) {
    console.error('❌ Error en obtenerConfiguracion:', error);
    res.status(500).json({ error: 'Error al obtener la configuración' });
  }
};

exports.actualizarConfiguracion = async (req, res) => {
  try {
    const { 
      rfc, razonSocial, direccion, telefono, email, regimenFiscal, noCertificadoSAT,
      modoImpresion, ipImpresora, puertoImpresora, anchoPapel, autoImprimirKiosco, nombreDispositivoBT,
      nombreClinica
    } = req.body;

    // 1. Si hay un tenant activo, actualizar la organización
    if (req.tenantId) {
      const updateData = {};
      if (nombreClinica) updateData.nombre = nombreClinica;
      if (razonSocial) updateData.razonSocial = razonSocial;
      if (rfc) updateData.rfc = rfc;
      if (direccion) updateData.direccion = direccion;
      if (telefono) updateData.telefono = telefono;
      if (email) updateData.email = email;
      if (regimenFiscal) updateData.regimenFiscalPredeterminado = regimenFiscal;
      if (noCertificadoSAT) updateData.noCertificadoSAT = noCertificadoSAT;
      if (modoImpresion) updateData.modoImpresion = modoImpresion;
      if (ipImpresora) updateData.ipImpresora = ipImpresora;
      if (puertoImpresora) updateData.puertoImpresora = puertoImpresora;
      if (anchoPapel) updateData.anchoPapel = anchoPapel;
      if (autoImprimirKiosco !== undefined) updateData.autoImprimirKiosco = autoImprimirKiosco;
      if (nombreDispositivoBT) updateData.nombreDispositivoBT = nombreDispositivoBT;

      if (req.file) {
        updateData.logo = {
          data: req.file.buffer,
          contentType: req.file.mimetype
        };
      }

      await Organizacion.findByIdAndUpdate(req.tenantId, updateData);
    }

    // 2. Actualizar también el documento global Configuracion para compatibilidad
    let config = await Configuracion.findOne();
    if (!config) {
      config = new Configuracion(req.body);
    } else {
      if (rfc) config.rfc = rfc;
      if (razonSocial) config.razonSocial = razonSocial;
      if (direccion) config.direccion = direccion;
      if (telefono) config.telefono = telefono;
      if (email) config.email = email;
      if (regimenFiscal) config.regimenFiscal = regimenFiscal;
      if (noCertificadoSAT) config.noCertificadoSAT = noCertificadoSAT;
      if (modoImpresion) config.modoImpresion = modoImpresion;
      if (ipImpresora) config.ipImpresora = ipImpresora;
      if (puertoImpresora) config.puertoImpresora = puertoImpresora;
      if (anchoPapel) config.anchoPapel = anchoPapel;
      if (autoImprimirKiosco !== undefined) config.autoImprimirKiosco = autoImprimirKiosco;
      if (nombreDispositivoBT) config.nombreDispositivoBT = nombreDispositivoBT;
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
      action: `Configuración de clínica actualizada`,
      req,
      io: req.app.get('io')
    });

    res.json({ message: 'Configuración actualizada correctamente', config });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar la configuración' });
  }
};

// 🖼️ Servir directamente la imagen del logo de la clínica o configuración
exports.obtenerLogo = async (req, res) => {
  try {
    let org = null;
    if (req.tenantId) {
      org = await Organizacion.findById(req.tenantId).lean();
    }

    let config = await Configuracion.findOne().lean();
    const logoObj = org?.logo?.data ? org.logo : config?.logo;

    if (!logoObj || !logoObj.data) {
      return res.status(404).send('Logo no configurado');
    }

    const contentType = logoObj.contentType || 'image/png';
    const buffer = Buffer.isBuffer(logoObj.data) 
      ? logoObj.data 
      : logoObj.data?.buffer && Buffer.isBuffer(logoObj.data.buffer)
        ? logoObj.data.buffer
        : Buffer.from(logoObj.data);

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buffer);
  } catch (error) {
    console.error('Error al servir logo:', error);
    res.status(500).send('Error al obtener logo');
  }
};

// 🌐 Obtener configuración de Acceso Remoto Cloudflare
exports.obtenerConfiguracionTunel = async (req, res) => {
  try {
    let config = await Configuracion.findOne();
    if (!config) {
      config = new Configuracion({});
      await config.save();
    }

    // Detectar URL activa del túnel
    let urlActiva = process.env.PUBLIC_TUNNEL_URL || '';
    const candidatePaths = [
      path.resolve(__dirname, '../../scratch/tunnel_url.txt'),
      path.resolve(__dirname, '../scratch/tunnel_url.txt'),
      '/app/scratch/tunnel_url.txt'
    ];
    for (const p of candidatePaths) {
      try {
        if (fs.existsSync(p)) {
          const val = fs.readFileSync(p, 'utf8').trim();
          if (val) {
            urlActiva = val;
            break;
          }
        }
      } catch (e) {}
    }

    res.json({
      success: true,
      data: {
        modo: config.tunelCloudflareModo || 'protegido',
        correos: config.tunelCorreosAutorizados || [],
        urlActiva: urlActiva,
        estaActivo: Boolean(urlActiva)
      }
    });
  } catch (error) {
    console.error('❌ Error en obtenerConfiguracionTunel:', error);
    res.status(500).json({ error: 'Error al consultar la configuración de acceso remoto' });
  }
};

// 🌐 Actualizar configuración de Acceso Remoto Cloudflare
exports.actualizarConfiguracionTunel = async (req, res) => {
  try {
    const { error, value } = tunelConfigSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const { modo, correos } = value;

    let config = await Configuracion.findOne();
    if (!config) {
      config = new Configuracion({});
    }

    // Normalizar correos únicos
    const correosUnicos = [...new Set((correos || []).map(c => c.trim().toLowerCase()))].filter(Boolean);

    config.tunelCloudflareModo = modo;
    config.tunelCorreosAutorizados = correosUnicos;
    await config.save();

    // Guardar en scratch/allowed_emails.json para sincronización con scripts/iniciar_tunel.js
    const configPath = path.resolve(__dirname, '../../scratch/allowed_emails.json');
    try {
      fs.mkdirSync(path.dirname(configPath), { recursive: true });
      fs.writeFileSync(configPath, JSON.stringify({
        modo,
        correos: correosUnicos,
        actualizadoEn: new Date().toISOString()
      }, null, 2), 'utf8');
    } catch (e) {
      console.warn('⚠️ No se pudo escribir allowed_emails.json:', e.message);
    }

    await logAction({
      userId: req.user?.id || null,
      nickname: req.user?.nickname || 'Administrador',
      action: `Actualizó configuración de acceso remoto Cloudflare (Modo: ${modo}, Correos: ${correosUnicos.length})`,
      req,
      io: req.app.get('io')
    });

    res.json({
      success: true,
      message: 'Configuración de acceso remoto guardada correctamente',
      data: {
        modo: config.tunelCloudflareModo,
        correos: config.tunelCorreosAutorizados
      }
    });
  } catch (error) {
    console.error('❌ Error en actualizarConfiguracionTunel:', error);
    res.status(500).json({ error: 'Error al actualizar la configuración del túnel' });
  }
};
