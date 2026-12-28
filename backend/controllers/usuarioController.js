const Usuario = require('../models/usuario');
const logAction = require('../utils/logAction');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const usuarioSchema = require('../validators/usuarioValidator');

exports.obtenerUsuarios = catchAsync(async (req, res, next) => {
  const { campo, valor } = req.query;
  let filtro = {};

  if (campo && valor) {
    // 🛡️ Sanitizar valor para evitar inyección NoSQL vía Regex
    const sanitizedValue = valor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filtro[campo] = new RegExp(sanitizedValue, 'i');
  }

  // 🛡️ Si no es superadmin, restringir estrictamente al tenantId de la clínica actual
  if (!req.isSuperAdmin && req.tenantId) {
    filtro.tenantId = req.tenantId;
  }

  const usuarios = await Usuario.find(filtro).select('-password'); // 🛡️ Nunca devolver passwords
  res.json(usuarios);
});

exports.crearUsuario = catchAsync(async (req, res, next) => {
  const { error } = usuarioSchema.validate(req.body);
  if (error) {
    return next(new AppError(error.details[0].message, 400));
  }

  const { nombre, nickname, email, password, rol, referenciaId, telefono, activo } = req.body;

  const existeNickname = await Usuario.findOne({ nickname });
  const existeEmail = await Usuario.findOne({ email });

  if (existeNickname) {
    return next(new AppError('El nickname ya está en uso', 400));
  }
  if (existeEmail) {
    return next(new AppError('El email ya está en uso', 400));
  }

  let tenantAsignado = (req.isSuperAdmin && req.body.tenantId) 
    ? req.body.tenantId 
    : (req.tenantId || req.body.tenantId || null);

  // 🛡️ Si el rol no es superadmin y no se tiene un tenantId, asociar a la organización activa automáticamente
  if (!tenantAsignado && rol !== 'superadmin') {
    const Organizacion = require('../models/Organizacion');
    let org = await Organizacion.findOne({ activo: true });
    if (!org) {
      org = await Organizacion.create({
        nombre: 'Clínica Principal',
        slug: 'clinica-principal',
        activo: true
      });
    }
    tenantAsignado = org._id;
  }

  const nuevoUsuario = new Usuario({
    nombre,
    nickname,
    email,
    password,
    rol: rol || 'cliente',
    tenantId: tenantAsignado,
    referenciaId: referenciaId || null,
    telefono: telefono || '',
    activo: typeof activo === 'boolean' ? activo : true
  });

  await nuevoUsuario.save();
  
  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Usuario creado: ${nuevoUsuario.nickname}`,
    req,
    io: req.app.get('io')
  });

  res.status(201).json(nuevoUsuario);
});

exports.actualizarUsuario = catchAsync(async (req, res, next) => {
  const { nickname, email, nombre, password, passwordActual, rol, referenciaId, telefono, activo } = req.body;
  const { id } = req.params;

  const esAdmin = ['superadmin', 'admin'].includes(req.user?.rol?.toLowerCase());
  const esDuenio = String(req.user?.id) === String(id);

  // 🛡️ Prevenir IDOR: Solo el dueño de la cuenta o un administrador pueden modificar el perfil
  if (!esAdmin && !esDuenio) {
    return next(new AppError('No tienes permisos para modificar este usuario', 403));
  }

  const usuario = await Usuario.findById(id);
  if (!usuario) {
    return next(new AppError('No se encontró el usuario con ese ID', 404));
  }

  // 🛡️ Si no es superadmin, no permitir modificar usuarios de otra clínica
  if (!req.isSuperAdmin && req.tenantId && usuario.tenantId && String(usuario.tenantId) !== String(req.tenantId)) {
    return next(new AppError('No tienes permisos para modificar usuarios de otra clínica', 403));
  }

  if (nickname && nickname !== usuario.nickname) {
    const existeNickname = await Usuario.findOne({ nickname, _id: { $ne: id } });
    if (existeNickname) {
      return next(new AppError('El nickname ya está en uso', 400));
    }
    usuario.nickname = nickname;
  }

  if (email && email !== usuario.email) {
    const existeEmail = await Usuario.findOne({ email, _id: { $ne: id } });
    if (existeEmail) {
      return next(new AppError('El email ya está en uso', 400));
    }
    usuario.email = email;
  }

  if (nombre) usuario.nombre = nombre;

  // 🛡️ Cambio de contraseña seguro: un usuario regular debe comprobar su contraseña actual
  if (password && String(password).trim().length >= 6) {
    if (!esAdmin) {
      if (!passwordActual) {
        return next(new AppError('Debes ingresar tu contraseña actual para cambiarla', 400));
      }
      const esPasswordCorrecta = await usuario.compararPassword(passwordActual);
      if (!esPasswordCorrecta) {
        return next(new AppError('La contraseña actual es incorrecta', 401));
      }
    }
    usuario.password = password; // Se hashea en pre('save') con Argon2
  }

  // 🛡️ Solo administradores pueden cambiar roles, cuentas activas o referencias
  if (esAdmin) {
    if (rol) usuario.rol = rol;
    if (referenciaId !== undefined) usuario.referenciaId = referenciaId || null;
    if (typeof activo === 'boolean') usuario.activo = activo;
  }

  if (telefono !== undefined) {
    usuario.telefono = telefono || '';
  }

  await usuario.save();

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Usuario actualizado: ${usuario.nickname}`,
    req,
    io: req.app.get('io')
  });

  const usuarioRes = usuario.toObject();
  delete usuarioRes.password;
  res.json(usuarioRes);
});

exports.eliminarUsuario = catchAsync(async (req, res, next) => {
  const usuarioABorrar = await Usuario.findById(req.params.id);
  if (!usuarioABorrar) {
    return next(new AppError('No se encontró el usuario con ese ID', 404));
  }

  // 🛡️ Si no es superadmin, no permitir eliminar usuarios de otra clínica
  if (!req.isSuperAdmin && req.tenantId && usuarioABorrar.tenantId && String(usuarioABorrar.tenantId) !== String(req.tenantId)) {
    return next(new AppError('No tienes permisos para eliminar usuarios de otra clínica', 403));
  }

  await Usuario.findByIdAndDelete(req.params.id);
  
  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Usuario eliminado: ${usuarioABorrar.nickname}`,
    req,
    io: req.app.get('io')
  });

  res.json({ mensaje: 'Usuario eliminado' });
});