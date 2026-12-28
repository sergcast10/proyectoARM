// socketHandlers/index.js
const { setupUserHandlers } = require('./userHandlers');
const { setupChatHandlers } = require('./chatHandlers');
const { setupNotificationHandlers } = require('./notificationHandlers');

let ioInstance = null;

module.exports = function(io) {
  ioInstance = io;
  console.log('🔌 Configurando manejadores de Socket.io');
  
  // Namespaces organizados
  const userNamespace = io.of('/user');
  const chatNamespace = io.of('/chat');
  const adminNamespace = io.of('/admin');
  
  // Middleware específico para cada namespace
  userNamespace.use((socket, next) => {
    if (!socket.isAuthenticated) {
      return next(new Error('Autenticación requerida para /user'));
    }
    next();
  });
  
  // Configurar handlers para cada namespace
  io.on('connection', setupConnectionHandlers);
  userNamespace.on('connection', setupUserHandlers);
  chatNamespace.on('connection', setupChatHandlers);
  adminNamespace.on('connection', setupAdminHandlers);
  
  // Stats y monitoreo
  setInterval(() => {
    const socketsCount = io.engine.clientsCount;
    const namespaces = Object.keys(io._nsps);
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`📊 Stats Sockets: ${socketsCount} conexiones, ${namespaces.length} namespaces`);
    }
  }, 60000); // Cada minuto
};

// Handlers para conexiones generales
function setupConnectionHandlers(socket) {
  console.log(`🔌 Nueva conexión: ${socket.id} | Auth: ${socket.isAuthenticated}`);
  
  // Unir a sala por defecto
  socket.join(`socket:${socket.id}`);
  
  // Evento de bienvenida
  socket.emit('welcome', {
    message: 'Conectado al servidor',
    socketId: socket.id,
    authenticated: socket.isAuthenticated,
    timestamp: new Date().toISOString()
  });
  
  // Heartbeat/ping
  socket.on('ping', (data) => {
    socket.emit('pong', { 
      timestamp: new Date().toISOString(),
      data 
    });
  });
  
  // Unirse a una sala
  socket.on('join', (room) => {
    if (typeof room === 'string' && room.length > 0) {
      socket.join(room);
      console.log(`📍 ${socket.id} se unió a sala: ${room}`);
      socket.to(room).emit('user-joined', {
        socketId: socket.id,
        user: socket.user,
        timestamp: new Date().toISOString()
      });
    }
  });
  
  // Salir de una sala
  socket.on('leave', (room) => {
    socket.leave(room);
    console.log(`📍 ${socket.id} salió de sala: ${room}`);
  });
  
  // Manejar desconexión
  socket.on('disconnect', (reason) => {
    console.log(`❌ Desconexión: ${socket.id} | Razón: ${reason}`);
    
    // Notificar salas que el usuario ha abandonado
    socket.rooms.forEach(room => {
      if (room !== `socket:${socket.id}`) {
        socket.to(room).emit('user-left', {
          socketId: socket.id,
          user: socket.user,
          timestamp: new Date().toISOString()
        });
      }
    });
  });
  
  // Manejar errores
  socket.on('error', (error) => {
    console.error(`💥 Error en socket ${socket.id}:`, error);
  });
}

// Handlers para admin (ejemplo básico)
function setupAdminHandlers(socket) {
  console.log(`👑 Admin conectado: ${socket.user?.email || socket.id}`);
  
  socket.on('broadcast', (message) => {
    // Verificar que sea admin
    if (socket.user?.role === 'admin' && ioInstance) {
      ioInstance.emit('admin-broadcast', {
        message,
        from: socket.user.email,
        timestamp: new Date().toISOString()
      });
    }
  });
  
  socket.on('get-stats', () => {
    const stats = {
      totalConnections: ioInstance?.engine?.clientsCount || 0,
      namespaces: ioInstance ? Object.keys(ioInstance._nsps) : [],
      timestamp: new Date().toISOString()
    };
    socket.emit('server-stats', stats);
  });
}