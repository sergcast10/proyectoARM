const Usuario = require('../models/usuario');
const logAction = require('../utils/logAction');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');

exports.obtenerUsuarios = catchAsync(async (req, res, next) => {
  const { campo, valor } = req.query;
  let filtro = {};

  if (campo && valor) {
    // 🛡️ Sanitizar valor para evitar inyección NoSQL vía Regex
    const sanitizedValue = valor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filtro[campo] = new RegExp(sanitizedValue, 'i');
  }

  const usuarios = await Usuario.find(filtro).select('-password'); // 🛡️ Nunca devolver passwords
  res.json(usuarios);
});

exports.crearUsuario = catchAsync(async (req, res, next) => {
  const { nombre, nickname, email, password, rol } = req.body;

  const existeNickname = await Usuario.findOne({ nickname });
  const existeEmail = await Usuario.findOne({ email });

  if (existeNickname) {
    return next(new AppError('El nickname ya está en uso', 400));
  }
  if (existeEmail) {
    return next(new AppError('El email ya está en uso', 400));
  }

  const nuevoUsuario = new Usuario({
    nombre,
    nickname,
    email,
    password,
    rol,
    activo: true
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
  const { nickname, email } = req.body;
  const { id } = req.params;

  const existeNickname = await Usuario.findOne({ nickname, _id: { $ne: id } });
  const existeEmail = await Usuario.findOne({ email, _id: { $ne: id } });

  if (existeNickname) 
  {
    return next(new AppError('El nickname ya está en uso', 400));
  }
  if (existeEmail) 
  {
    return next(new AppError('El email ya está en uso', 400));
  }

  const { nombre, password, rol, activo } = req.body;
  const updateData = {};
  if (nombre) updateData.nombre = nombre;
  if (nickname) updateData.nickname = nickname;
  if (email) updateData.email = email;
  if (password) updateData.password = password;
  if (rol && req.user.rol === 'admin') updateData.rol = rol; // Solo admin cambia roles
  if (typeof activo === 'boolean') updateData.activo = activo;

  const usuarioActualizado = await Usuario.findByIdAndUpdate(id, updateData, { 
    new: true,
    runValidators: true 
  });
  
  if (!usuarioActualizado) {
    return next(new AppError('No se encontró el usuario con ese ID', 404));
  }

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Usuario actualizado: ${usuarioActualizado.nickname}`,
    req,
    io: req.app.get('io')
  });

  res.json(usuarioActualizado);
});

exports.eliminarUsuario = catchAsync(async (req, res, next) => {
  const usuarioEliminado = await Usuario.findByIdAndDelete(req.params.id);
  
  if (!usuarioEliminado) {
    return next(new AppError('No se encontró el usuario con ese ID', 404));
  }

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Usuario eliminado: ${usuarioEliminado.nickname}`,
    req,
    io: req.app.get('io')
  });

  res.json({ mensaje: 'Usuario eliminado' });
});