require('dotenv').config({ path: 'backend/.env.development' });
const jwt = require('jsonwebtoken');

const secretEnv = process.env.JWT_SECRET;
const fallback = 'clave_secreta_pro_backend';
const secretUsed = secretEnv || fallback;

console.log('--- TEST DE AUTENTICACIÓN ---');
console.log('1. Variable de entorno JWT_SECRET:', secretEnv);
console.log('2. Secreto a usar:', secretUsed);

// Simular generarToken
const usuario = { _id: '123456', nickname: 'testuser' };
const token = jwt.sign(
  { id: usuario._id, nickname: usuario.nickname },
  secretUsed,
  { expiresIn: '8h' }
);
console.log('3. Token generado:', token);

// Simular validar
try {
  const decoded = jwt.verify(token, secretUsed);
  console.log('4. Verificación EXITOSA. Payload:', decoded);
} catch (error) {
  console.error('4. Verificación FALLIDA:', error.message);
}
