// 🛡️ Script institucional de validación defensiva para backend
require('dotenv').config();
const http = require('http');
const { MongoClient } = require('mongodb');

const {
  MONGO_URI,
  PORT,
  FRONTEND_PRODUCTION_ORIGIN,
  FRONTEND_DEVELOPMENT_ORIGIN,
  FRONTEND_RAW_LOCAL_ORIGIN
} = process.env;

// ✅ Validación de variables críticas
const requiredVars = { MONGO_URI, PORT, FRONTEND_PRODUCTION_ORIGIN };
for (const [key, value] of Object.entries(requiredVars)) {
  if (!value) {
    console.error(`🔴 Variable faltante en .env: ${key}`);
    process.exit(1);
  }
}
console.log('✅ Variables de entorno cargadas correctamente');

// ✅ Validación de conexión MongoDB
(async () => {
  try {
    const client = new MongoClient(MONGO_URI);
    await client.connect();
    await client.db().admin().ping();
    console.log('✅ Conexión MongoDB exitosa');
    await client.close();
  } catch (err) {
    console.error('🔴 Error de conexión a MongoDB:', err.message);
    process.exit(1);
  }
})();

// ✅ Validación de puerto backend
http.get(`http://localhost:${PORT}/`, (res) => {
  if (res.statusCode === 200) {
    console.log(`✅ Backend responde en puerto ${PORT}`);
  } else {
    console.error(`🔴 Backend activo pero responde con código ${res.statusCode}`);
    process.exit(1);
  }
}).on('error', (err) => {
  console.error(`🔴 Backend no responde en puerto ${PORT}:`, err.message);
  process.exit(1);
});

// ✅ Validación de ruta crítica /login
http.get(`http://localhost:${PORT}/login`, (res) => {
  if (res.statusCode === 200 || res.statusCode === 401) {
    console.log('✅ Ruta /login activa');
  } else {
    console.warn(`⚠️ Ruta /login responde con código ${res.statusCode}`);
  }
}).on('error', () => {
  console.warn('🔴 Ruta /login no disponible');
});

// ✅ Validación de CORS institucional
const allowedOrigins = [
  FRONTEND_PRODUCTION_ORIGIN,
  FRONTEND_DEVELOPMENT_ORIGIN,
  FRONTEND_RAW_LOCAL_ORIGIN
].filter(Boolean);

console.log('✅ Orígenes CORS permitidos:', allowedOrigins);