const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');

// Intentar cargar .env para ver qué secreto se está usando
const envPath = path.resolve(__dirname, '../.env.development');
if (fs.existsSync(envPath)) {
    require('dotenv').config({ path: envPath });
    console.log('✅ .env cargado desde:', envPath);
} else {
    console.warn('⚠️ No se encontró .env en', envPath);
}

const secret = process.env.JWT_SECRET || 'clave_secreta_pro_backend';
console.log('🔑 Usando secreto:', secret);

const testUser = { id: 'test_id', nickname: 'test_user' };
const token = jwt.sign(testUser, secret, { expiresIn: '1h' });

console.log('🎟️ Token generado:', token);

try {
    const verified = jwt.verify(token, secret);
    console.log('✅ Verificación exitosa:', verified);
} catch (err) {
    console.error('❌ Falló la verificación:', err.message);
}

// Probar con el secreto "default" por si acaso
try {
    console.log('\n🔍 Probando con secreto fallback...');
    const verifiedFallback = jwt.verify(token, 'clave_secreta_pro_backend');
    console.log('✅ Verificación con fallback exitosa');
} catch (err) {
    console.log('❌ Verificación con fallback falló (esperado si el secreto es diferente)');
}
