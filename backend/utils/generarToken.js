const jwt = require('jsonwebtoken');

const generarToken = (usuario) => {
  return jwt.sign(
    { id: usuario._id, nickname: usuario.nickname },
    process.env.JWT_SECRET, // 👈 esta línea depende de dotenv
    { expiresIn: '1h' }
  );
};

module.exports = generarToken;