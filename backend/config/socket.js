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
      origin: (origin, callback) => {
        // Permitir conexiones de red local, localhost o FRONTEND_URL devolviendo el origen solicitante
        callback(null, origin || true);
      },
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
      const token = socket.handshake.auth?.token || 
                    socket.handshake.headers?.authorization?.replace('Bearer ', '');
      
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
        email: decoded.email || '',
        name: decoded.nickname || decoded.name || decoded.email?.split('@')[0] || 'Usuario',
        role: decoded.rol || decoded.role || 'user',
        tenantId: decoded.tenantId || null,
        status: 'online'
      };
      
      next();
    } catch (error) {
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

  // 🛰️ Registro dinámico de dispositivos y usuarios conectados en memoria
  const dispositivosConectados = new Map();
  const usuariosConectados = new Map();

  const emitirEstadoEnVivo = () => {
    const listaDispositivos = Array.from(dispositivosConectados.values());
    const listaUsuarios = Array.from(usuariosConectados.values());
    io.emit('sistema:estado_en_vivo', {
      dispositivos: listaDispositivos,
      usuarios: listaUsuarios,
      totalDispositivos: listaDispositivos.length,
      totalUsuarios: listaUsuarios.length,
      timestamp: new Date().toISOString()
    });
  };

  // Manejo de eventos
  io.on('connection', (socket) => {
    const userInfo = socket.user || { name: 'Usuario', role: 'guest' };

    // Extraer y limpiar IP del cliente
    let clientIp = socket.handshake.address || '127.0.0.1';
    if (clientIp.startsWith('::ffff:')) {
      clientIp = clientIp.replace('::ffff:', '');
    } else if (clientIp === '::1' || clientIp === '127.0.0.1') {
      clientIp = '127.0.0.1';
    }

    // Identificar dispositivo y sistema operativo desde User-Agent
    const userAgent = socket.handshake.headers['user-agent'] || '';
    let os = 'PC';
    if (/windows nt 10\.0/i.test(userAgent)) os = 'Windows 10/11';
    else if (/windows/i.test(userAgent)) os = 'Windows';
    else if (/macintosh|mac os x/i.test(userAgent)) os = 'macOS';
    else if (/linux/i.test(userAgent)) os = 'Linux';
    else if (/android/i.test(userAgent)) os = 'Android';
    else if (/iphone|ipad|ipod/i.test(userAgent)) os = 'iOS';

    let browser = '';
    if (/edg/i.test(userAgent)) browser = 'Edge';
    else if (/chrome|crios/i.test(userAgent)) browser = 'Chrome';
    else if (/firefox|fxios/i.test(userAgent)) browser = 'Firefox';
    else if (/safari/i.test(userAgent)) browser = 'Safari';

    const dispositivo = browser ? `${os} · ${browser}` : os;
    const estacion = socket.handshake.auth?.nombreEstacion || socket.handshake.query?.nombreEstacion || null;

    usuariosConectados.set(socket.id, {
      socketId: socket.id,
      id: userInfo.id,
      nombre: userInfo.name,
      email: userInfo.email,
      role: userInfo.role,
      conectadoDesde: new Date().toISOString(),
      ip: clientIp,
      dispositivo: dispositivo,
      estacion: estacion
    });

    const clientType = socket.handshake.query?.clientType || 'web';
    const clientName = socket.handshake.query?.clientName || (clientType === 'kiosco' ? 'Kiosco de Autoservicio' : (clientType === 'tv' ? 'Pantalla TV de Turnos' : 'Estación de Trabajo'));

    dispositivosConectados.set(socket.id, {
      socketId: socket.id,
      tipo: clientType,
      nombre: clientName,
      ip: clientIp,
      dispositivo: dispositivo,
      estado: 'online',
      conectadoDesde: new Date().toISOString()
    });

    emitirEstadoEnVivo();

    socket.emit('server:connected', {
      message: 'Conectado al servidor WebSocket LabSysPro',
      socketId: socket.id,
      authenticated: socket.isAuthenticated,
      user: socket.isAuthenticated ? socket.user : null
    });
    
    socket.join(`user:${socket.user?.id || socket.id}`);

    const initTenantId = socket.handshake.query?.tenantId || socket.handshake.auth?.tenantId || socket.user?.tenantId;
    if (initTenantId) {
      socket.join(`tenant:${initTenantId}`);
    }

    socket.on('join-tenant', (tid) => {
      if (tid) {
        socket.join(`tenant:${tid}`);
      }
    });

    socket.on('leave-tenant', (tid) => {
      if (tid) {
        socket.leave(`tenant:${tid}`);
      }
    });

    socket.on('usuario:asignar_estacion', (nombreEstacion) => {
      if (nombreEstacion && usuariosConectados.has(socket.id)) {
        const u = usuariosConectados.get(socket.id);
        u.estacion = String(nombreEstacion).trim();
        usuariosConectados.set(socket.id, u);
        emitirEstadoEnVivo();
      }
    });
    
    socket.on('dispositivo:registrar', (datos) => {
      if (datos && datos.tipo) {
        dispositivosConectados.set(socket.id, {
          socketId: socket.id,
          tipo: datos.tipo,
          nombre: datos.nombre || `${datos.tipo.toUpperCase()} (${socket.id.slice(0,4)})`,
          ip: socket.handshake.address || '127.0.0.1',
          estado: 'online',
          detalles: datos.detalles || {},
          conectadoDesde: new Date().toISOString()
        });
        emitirEstadoEnVivo();
      }
    });

    socket.on('solicitar:estado_en_vivo', () => {
      socket.emit('sistema:estado_en_vivo', {
        dispositivos: Array.from(dispositivosConectados.values()),
        usuarios: Array.from(usuariosConectados.values()),
        timestamp: new Date().toISOString()
      });
    });

    socket.on('join', (room) => {
      if (room && typeof room === 'string') {
        socket.join(room);
        socket.to(room).emit('user:joined', { user: socket.user, room });
      }
    });
    
    socket.on('leave', (room) => socket.leave(room));
    
    socket.on('disconnect', () => {
      dispositivosConectados.delete(socket.id);
      usuariosConectados.delete(socket.id);
      emitirEstadoEnVivo();
    });
  });

  // Hacer io disponible en la app Express
  app.set('io', io);

  // Vincular servicios de hardware LIS
  try {
    const equipoDetectorService = require('../services/equipoDetectorService');
    equipoDetectorService.setIO(io);
  } catch (err) {
    console.warn('⚠️ No se pudo vincular equipoDetectorService:', err.message);
  }

  return io;
};

module.exports = initSocket;
