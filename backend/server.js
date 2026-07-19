const { createServer } = require('http');
const mongoose = require('mongoose');
const CONFIG = require('./config/env');
const connectDB = require('./config/db');
const initSocket = require('./config/socket');
const app = require('./app');
const socketRoutes = require('./routes/socketRoutes');

// ============================================
// INICIALIZACIÓN DEL SERVIDOR
// ============================================

console.log('\n' + '='.repeat(60));
console.log('🚀 DASHBOARD BACKEND - INICIANDO');
console.log('='.repeat(60));
console.log(`📅 ${new Date().toLocaleString()}`);
console.log(`⚙️  Entorno: ${CONFIG.NODE_ENV}`);

const startServer = async () => {
  try {
    // 1. Conectar a Base de Datos
    await connectDB(CONFIG.MONGO_URI);

    // Auto-sembrar administrador si no existe
    const { seedAdmin } = require('./utils/seedAdmin');
    await seedAdmin();

    // 2. Crear Servidor HTTP
    const httpServer = createServer(app);

    // 3. Inicializar Socket.io
    const io = initSocket(httpServer, app, CONFIG);

    // 4. Configurar Rutas dependientes de Socket (Broadcast)
    app.use('/api/socket', socketRoutes);

    // 5. Iniciar Listen
    httpServer.listen(CONFIG.PORT, '0.0.0.0', () => {
      console.log('\n' + '='.repeat(60));
      console.log('✅ SERVIDOR INICIADO EXITOSAMENTE');
      console.log('='.repeat(60));
      console.log(`🌐 HTTP Server:     http://localhost:${CONFIG.PORT}`);
      
      if (CONFIG.SOCKET_ENABLED) {
        console.log(`🔌 WebSocket:       ws://localhost:${CONFIG.PORT}`);
      }
      
      console.log(`🎯 Frontend URL:    ${CONFIG.FRONTEND_URL}`);
      console.log('\n🚀 Servidor listo para recibir peticiones...\n');
    });

    // 6. Manejo de Cierre Elegante
    const gracefulShutdown = (signal) => {
      console.log(`\n${signal} recibido. Cerrando servidor...`);
      
      httpServer.close(() => {
        console.log('✅ Servidor HTTP cerrado');
        
        if (io) {
          io.close();
          console.log('✅ Socket.io cerrado');
        }
        
        mongoose.connection.close(false, () => {
          console.log('✅ MongoDB desconectado');
          console.log('👋 Servidor cerrado exitosamente');
          process.exit(0);
        });
      });
      
      // Forzar cierre si tarda mucho
      setTimeout(() => {
        console.error('❌ Cierre forzado después de timeout');
        process.exit(1);
      }, 10000);
    };
    
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  } catch (error) {
    console.error('❌ Error fatal al iniciar el servidor:', error);
    process.exit(1);
  }
};

startServer();