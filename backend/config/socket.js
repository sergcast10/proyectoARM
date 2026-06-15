const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

const initSocket = (httpServer, app, config) => {
  if (!config.SOCKET_ENABLED) {
    console.log('\n⚠️  Socket.io DESHABILITADO (SOCKET_ENABLED=false)');
    return null;
  }

  console.log('\n🔌 Configurando Socket.io...');
  
  const io = new Server(httpServer, {
    cors: {
      origin: config.FRONTEND_URL,
      methods: ["GET", "POST"],
      credentials: true
    },
    transports: ['websocket', 'polling'],
    pingTimeout: 60000,
    pingInterval: 25000
  });

  // Middleware de autenticación
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth.token || 
                   socket.handshake.headers.authorization?.replace('Bearer ', '');
      
      if (!token) {
        if (config.NODE_ENV === 'development') {
          socket.isAuthenticated = false;
          socket.user = {
            id: 'anonymous_' + socket.id,
            name: 'Usuario Anónimo',
            role: 'guest',
            status: 'online'
          };
          return next();
        }
        return next(new Error('Autenticación requerida'));
      }
      
      const decoded = jwt.verify(token, config.JWT_SECRET);
      socket.isAuthenticated = true;
      socket.user = {
        id: decoded.userId || decoded.id,
        email: decoded.email,
        name: decoded.name || decoded.email?.split('@')[0] || 'Usuario',
        role: decoded.role || 'user',
        status: 'online'
      };
      
      next();
    } catch (error) {
      console.error('❌ Error de autenticación socket:', error.message);
      if (config.NODE_ENV === 'development') {
        socket.isAuthenticated = false;
        socket.user = {
          id: 'anonymous_' + socket.id,
          name: 'Usuario Anónimo',
          role: 'guest',
          status: 'online'
        };
        return next();
      }
      next(new Error('Token inválido o expirado'));
    }
  });

  // Manejo de eventos
  io.on('connection', (socket) => {
    console.log(`🎯 Cliente conectado: ${socket.id} (${socket.user?.name || 'Anónimo'})`);
    
    socket.emit('server:connected', {
      message: 'Conectado al servidor WebSocket',
      socketId: socket.id,
      authenticated: socket.isAuthenticated,
      user: socket.isAuthenticated ? socket.user : null
    });
    
    socket.join(`user:${socket.user.id}`);
    
    socket.on('join', (room) => {
      if (room && typeof room === 'string') {
        socket.join(room);
        socket.to(room).emit('user:joined', { user: socket.user, room });
      }
    });
    
    socket.on('leave', (room) => socket.leave(room));
    
    socket.on('disconnect', () => {
        // console.log(`🔌 Cliente desconectado: ${socket.id}`);
    });
  });

  // Hacer io disponible en la app Express
  app.set('io', io);
  
  console.log('✅ Socket.io configurado e inicializado');
  return io;
};

module.exports = initSocket;
