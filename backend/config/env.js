const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

console.log('🔄 Cargando configuración de entorno...');

const nodeEnv = process.env.NODE_ENV || 'development';

// Prioridad de nombres de archivos según el entorno actual
const envFiles = nodeEnv === 'production'
  ? ['.env.production', '.env', '.env.development']
  : ['.env.development', '.env', '.env.production'];

const searchDirs = [
  path.resolve(__dirname, '..'),     // backend/
  process.cwd(),                     // Directorio de ejecución
  path.resolve(__dirname, '../..')   // Raíz del proyecto
];

let envLoaded = false;
let envFileUsed = '';

// Buscar y cargar el primer archivo de configuración de entorno válido
outerLoop:
for (const file of envFiles) {
  for (const dir of searchDirs) {
    const envPath = path.resolve(dir, file);
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath });
      envFileUsed = envPath;
      envLoaded = true;
      console.log(`✅ Entorno cargado desde: ${envPath}`);
      break outerLoop;
    }
  }
}

if (!envLoaded) {
  console.log('ℹ️  No se cargó ningún archivo .env, se usarán las variables del sistema.');
}

// ✅ Valores por defecto a prueba de fallos para producción si no se inyectan variables
process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://mongo:27017/dashboardDB';
process.env.FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5200';

if (!process.env.JWT_SECRET) {
  if (nodeEnv === 'production') {
    throw new Error('❌ ERROR FATAL: La variable de entorno JWT_SECRET es obligatoria en producción.');
  } else {
    console.error('❌ ADVERTENCIA DE SEGURIDAD: JWT_SECRET no está definida en el entorno.');
  }
}

// Validación de variables críticas
const REQUIRED_ENV = ['MONGO_URI', 'JWT_SECRET', 'FRONTEND_URL'];
const missingEnv = REQUIRED_ENV.filter(env => !process.env[env]);

if (missingEnv.length > 0) {
  console.warn('\n⚠️ ADVERTENCIA: Faltan variables de entorno críticas:');
  missingEnv.forEach(env => console.warn(`   - ${env}`));
  console.warn(`\nPor favor, revisa tu archivo .env o las variables inyectadas al contenedor.\n`);
}

// Exportar configuración centralizada
const CONFIG = {
  PORT: process.env.PORT || 3000,
  MONGO_URI: process.env.MONGO_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5000',
  NODE_ENV: nodeEnv,
  SOCKET_ENABLED: process.env.SOCKET_ENABLED !== 'false',
  ENV_FILE: envFileUsed
};

module.exports = CONFIG;

