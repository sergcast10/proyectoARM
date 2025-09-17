const Usuario = require('../models/usuario');

exports.obtenerUsuarios = async (req, res) => {
  try {
    const usuarios = await Usuario.find();
    res.json(usuarios);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.crearUsuario = async (req, res) => {
  try {
    const { nombre, nickname, email, password, rol } = req.body;

    const existeNickname = await Usuario.findOne({ nickname });
    const existeEmail = await Usuario.findOne({ email });

    if (existeNickname) {
      return res.status(400).json({ error: 'El nickname ya está en uso' });
    }
    if (existeEmail) {
      return res.status(400).json({ error: 'El email ya está en uso' });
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
    res.status(201).json(nuevoUsuario);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ error: 'Nickname duplicado' });
    }
    res.status(400).json({ error: error.message });
  }
};

exports.actualizarUsuario = async (req, res) => {
  try 
  {
    const { nickname, email } = req.body;
    const { id } = req.params;

    const existeNickname = await Usuario.findOne({ nickname, _id: { $ne: id } });
    const existeEmail = await Usuario.findOne({ email, _id: { $ne: id } });

    if (existeNickname) 
    {
      return res.status(400).json({ error: 'El nickname ya está en uso' });
    }
    if (existeEmail) 
    {
      return res.status(400).json({ error: 'El email ya está en uso' });
    }

    const usuarioActualizado = await Usuario.findByIdAndUpdate(id, req.body, { new: true });
    res.json(usuarioActualizado);
  } 
  
  catch (error) 
  {
    res.status(400).json({ error: error.message });
  }
};

exports.eliminarUsuario = async (req, res) => {
  try {
    await Usuario.findByIdAndDelete(req.params.id);
    res.json({ mensaje: 'Usuario eliminado' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};