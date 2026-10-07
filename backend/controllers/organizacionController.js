const Organizacion = require('../models/Organizacion');
const Usuario = require('../models/usuario');
const Log = require('../models/log');
const getClientIp = require('../utils/obtenerIp');

// 🏢 1. Obtener la organización (clínica) del usuario actual
const obtenerMiOrganizacion = async (req, res) => {
  try {
    const tenantId = req.tenantId;
    if (!tenantId) {
      return res.status(400).json({ error: 'No se encontró un identificador de clínica para tu usuario' });
    }

    const org = await Organizacion.findById(tenantId);
    if (!org) {
      return res.status(404).json({ error: 'Organización no encontrada' });
    }

    res.status(200).json({ status: 'success', data: org });
  } catch (error) {
    console.error('❌ Error al obtener organización actual:', error.message);
    res.status(500).json({ error: 'Error interno al consultar datos de la clínica' });
  }
};

// 📝 2. Actualizar configuración de la clínica actual (Logo, Fiscal, Impresora)
const actualizarMiOrganizacion = async (req, res) => {
  const ip = getClientIp(req);
  try {
    const tenantId = req.tenantId;
    if (!tenantId) {
      return res.status(400).json({ error: 'No se encontró un identificador de clínica' });
    }

    const camposPermitidos = [
      'nombre', 'razonSocial', 'rfc', 'direccion', 'telefono', 'email',
      'seriePredeterminada', 'folioInicial', 'noCertificado', 'noCertificadoSAT',
      'lugarExpedicion', 'regimenFiscalPredeterminado', 'facturapiApiKey',
      'modoImpresion', 'ipImpresora', 'puertoImpresora', 'anchoPapel',
      'autoImprimirKiosco', 'nombreDispositivoBT'
    ];

    const updates = {};
    camposPermitidos.forEach(campo => {
      if (req.body[campo] !== undefined) {
        updates[campo] = req.body[campo];
      }
    });

    // Soporte para subir logo
    if (req.file) {
      updates.logo = {
        data: req.file.buffer,
        contentType: req.file.mimetype
      };
    }

    const orgActualizada = await Organizacion.findByIdAndUpdate(tenantId, updates, { new: true, runValidators: true });
    if (!orgActualizada) {
      return res.status(404).json({ error: 'Organización no encontrada' });
    }

    await Log.create({
      userId: req.usuario?.id,
      tenantId: tenantId,
      nickname: req.usuario?.nickname || 'Admin',
      action: 'actualizar_configuracion_clinica',
      ip: ip,
      userAgent: req.headers['user-agent']
    });

    res.status(200).json({
      status: 'success',
      message: 'Configuración de la clínica actualizada exitosamente',
      data: orgActualizada
    });
  } catch (error) {
    console.error('❌ Error al actualizar organización actual:', error.message);
    res.status(500).json({ error: 'Error interno al actualizar datos de la clínica' });
  }
};

// 🌐 3. (SuperAdmin) Listar todas las organizaciones/clínicas
const listarOrganizaciones = async (req, res) => {
  try {
    const organizaciones = await Organizacion.find().sort({ createdAt: -1 });

    // Enriquecer con métricas de usuarios por clínica
    const orgsConMetricas = await Promise.all(organizaciones.map(async (org) => {
      const totalUsuarios = await Usuario.countDocuments({ tenantId: org._id });
      const orgObj = org.toObject();
      orgObj.totalUsuarios = totalUsuarios;
      return orgObj;
    }));

    res.status(200).json({ status: 'success', data: orgsConMetricas });
  } catch (error) {
    console.error('❌ Error al listar organizaciones:', error.message);
    res.status(500).json({ error: 'Error al listar las organizaciones registradas' });
  }
};

// ➕ 4. (SuperAdmin) Crear una nueva clínica/organización
const crearOrganizacion = async (req, res) => {
  const ip = getClientIp(req);
  try {
    const { nombre, slug, razonSocial, rfc, direccion, telefono, email, plan, limiteUsuarios, adminInicial } = req.body;

    const slugFinal = (slug || nombre.toLowerCase().replace(/[^a-z0-9]/g, '-')).replace(/-+/g, '-').trim();

    const existeSlug = await Organizacion.findOne({ slug: slugFinal });
    if (existeSlug) {
      return res.status(400).json({ error: `Ya existe una clínica con el identificador '${slugFinal}'` });
    }

    const nuevaOrg = new Organizacion({
      nombre,
      slug: slugFinal,
      razonSocial: razonSocial || nombre,
      rfc: rfc || 'XAXX010101000',
      direccion: direccion || '',
      telefono: telefono || '',
      email: email || '',
      plan: plan || 'profesional',
      limiteUsuarios: limiteUsuarios || 50
    });

    if (req.file) {
      nuevaOrg.logo = {
        data: req.file.buffer,
        contentType: req.file.mimetype
      };
    }

    await nuevaOrg.save();

    let adminCreado = null;
    // Si se especificó un administrador inicial para la clínica
    if (adminInicial && adminInicial.nickname && adminInicial.password) {
      const existeUsuario = await Usuario.findOne({ 
        $or: [{ nickname: adminInicial.nickname }, { email: adminInicial.email }] 
      });

      if (!existeUsuario) {
        const nuevoAdmin = new Usuario({
          nombre: adminInicial.nombre || `Admin ${nombre}`,
          nickname: adminInicial.nickname,
          email: adminInicial.email,
          password: adminInicial.password,
          rol: 'admin',
          telefono: adminInicial.telefono || '',
          tenantId: nuevaOrg._id
        });
        await nuevoAdmin.save();
        adminCreado = { id: nuevoAdmin._id, nickname: nuevoAdmin.nickname, email: nuevoAdmin.email };
      }
    }

    await Log.create({
      userId: req.usuario?.id,
      tenantId: nuevaOrg._id,
      nickname: req.usuario?.nickname || 'SuperAdmin',
      action: 'crear_organizacion',
      ip: ip,
      userAgent: req.headers['user-agent']
    });

    res.status(201).json({
      status: 'success',
      message: 'Clínica / Organización creada con éxito',
      data: {
        organizacion: nuevaOrg,
        adminInicial: adminCreado
      }
    });
  } catch (error) {
    console.error('❌ Error al crear organización:', error.message);
    res.status(500).json({ error: error.message || 'Error al crear la organización' });
  }
};

// 🔄 5. (SuperAdmin) Cambiar estado (Activar / Suspender clínica)
const cambiarEstadoOrganizacion = async (req, res) => {
  const ip = getClientIp(req);
  try {
    const { id } = req.params;
    const { activo } = req.body;

    if (activo === undefined) {
      return res.status(400).json({ error: 'El estado activo (true/false) es obligatorio' });
    }

    const org = await Organizacion.findByIdAndUpdate(id, { activo: Boolean(activo) }, { new: true });
    if (!org) {
      return res.status(404).json({ error: 'Organización no encontrada' });
    }

    await Log.create({
      userId: req.usuario?.id,
      tenantId: org._id,
      nickname: req.usuario?.nickname || 'SuperAdmin',
      action: activo ? 'activar_organizacion' : 'suspender_organizacion',
      ip: ip,
      userAgent: req.headers['user-agent']
    });

    res.status(200).json({
      status: 'success',
      message: `La organización '${org.nombre}' ha sido ${activo ? 'activada' : 'suspendida'} correctamente`,
      data: org
    });
  } catch (error) {
    console.error('❌ Error al cambiar estado de organización:', error.message);
    res.status(500).json({ error: 'Error al actualizar el estado de la organización' });
  }
};

module.exports = {
  obtenerMiOrganizacion,
  actualizarMiOrganizacion,
  listarOrganizaciones,
  crearOrganizacion,
  cambiarEstadoOrganizacion
};
