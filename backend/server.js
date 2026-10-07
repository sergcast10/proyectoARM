const { createServer } = require('http');
const mongoose = require('mongoose');
const CONFIG = require('./config/env');
const connectDB = require('./config/db');
const initSocket = require('./config/socket');
const app = require('./app');
const socketRoutes = require('./routes/socketRoutes');
const whatsappService = require('./services/whatsappService');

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

    // 2. Crear Servidor HTTP con soporte extendido de cabeceras (prevenir 431)
    const httpServer = createServer({ maxHeaderSize: 65536 }, app);

    // 3. Inicializar Socket.io
    const io = initSocket(httpServer, app, CONFIG);

    // 4. Configurar Rutas dependientes de Socket (Broadcast)
    app.use('/api/socket', socketRoutes);

    // 5. Iniciar Listen y manejo de errores de puerto
    httpServer.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`❌ Puerto ${CONFIG.PORT} ocupado. Cerrando procesos anteriores...`);
      } else {
        console.error('❌ Error en el servidor HTTP:', err);
      }
    });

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

      // 🤖 Reanudar sesiones de WhatsApp guardadas en segundo plano
      if (CONFIG.SOCKET_ENABLED && io) {
        whatsappService.setIO(io);
        whatsappService.autoConectarSesionesGuardadas(io).catch(err => {
          console.error('⚠️ Error al auto-conectar WhatsApp:', err.message);
        });
        whatsappService.iniciarCronRecordatorios();
      }

      // 💾 Inicializar programador automático de copias de seguridad
      const backupService = require('./services/backupService');
      backupService.iniciarCronBackups();
    });

    // 6. Manejo de Cierre Elegante y reinicios de Nodemon
    const gracefulShutdown = async (signal) => {
      console.log(`\n${signal} recibido. Cerrando servidor limpiamente...`);
      
      // Forzar cierre si tarda mucho
      const forceTimeout = setTimeout(() => {
        console.error('❌ Cierre forzado después de timeout');
        process.exit(1);
      }, 5000);

      try {
        if (httpServer) {
          await new Promise((resolve) => httpServer.close(resolve));
          console.log('✅ Servidor HTTP cerrado');
        }
        if (io) {
          io.close();
          console.log('✅ Socket.io cerrado');
        }
        if (whatsappService) {
          await whatsappService.cerrarTodasLasSesiones();
        }
        await mongoose.connection.close();
        console.log('✅ MongoDB desconectado');
        console.log('👋 Servidor cerrado exitosamente');
      } catch (err) {
        console.error('Error durante el apagado:', err?.message || err);
      } finally {
        clearTimeout(forceTimeout);
        if (signal === 'SIGUSR2') {
          process.kill(process.pid, 'SIGUSR2');
        } else {
          process.exit(0);
        }
      }
    };
    
    process.once('SIGUSR2', () => gracefulShutdown('SIGUSR2'));
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  } catch (error) {
    console.error('❌ Error fatal al iniciar el servidor:', error);
    process.exit(1);
  }
};

startServer();