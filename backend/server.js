const express = require('express');
const setupSwagger = require('./swagger');
require('module-alias/register');
const path = require('path');

// ✅ Carga dinámica del entorno con trazabilidad
const envFile = process.env.NODE_ENV === 'production'
  ? './.env.production'
  : './.env.development';

require('dotenv').config({ path: path.resolve(__dirname, envFile) });
console.log(`📦 Entorno cargado desde: ${envFile}`);

// ✅ Validación defensiva de variables críticas
const MONGO_URI = process.env.MONGO_URI;
const PORT = process.env.PORT || 3000;

if (!MONGO_URI) {
  console.error('❌ MONGO_URI no está definido en el entorno');
  process.exit(1);
}

if (!process.env.JWT_SECRET) {
  console.warn('⚠️ JWT_SECRET no definido, se usará clave por defecto');
}

const mongoose = require('mongoose');
const app = require('./app');

// ✅ Conexión a MongoDB con trazabilidad extendida
mongoose.connect(MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => {
  console.log('🧬 MongoDB conectado correctamente');

  // ✅ Configuración Swagger (solo si DB está activa)
  setupSwagger(app);

  // ✅ Inicio del servidor
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ Backend activo en puerto ${PORT}`);
    console.log(`🌐 Acceso desde: http://localhost:${PORT}`);
  });
})
.catch((err) => {
  console.error('❌ Error al conectar MongoDB:', err.message);
  process.exit(1);
});