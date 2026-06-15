// socketHandlers/userHandlers.js
const User = require('@models/User'); // Si tienes modelo de usuario

module.exports.setupUserHandlers = function(socket) {
  console.log(`👤 User handler para: ${socket.id}`);
  
  // Obtener información del usuario
  socket.on('get-user-info', async () => {
    try {
      if (!socket.user?.id) {
        return socket.emit('user-error', 'Usuario no autenticado');
      }
      
      // En desarrollo, devolver datos mock
      const userData = {
        id: socket.user.id,
        email: socket.user.email || 'demo@example.com',
        name: socket.user.name || 'Usuario Demo',
        role: socket.user.role || 'user',
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(socket.user.name || 'User')}&background=random`,
        status: 'online',
        lastSeen: new Date().toISOString()
      };
      
      socket.emit('user-info', userData);
      
    } catch (error) {
      console.error('Error obteniendo info de usuario:', error);
      socket.emit('user-error', 'Error al obtener información');
    }
  });
  
  // Actualizar estado del usuario
  socket.on('update-status', (status) => {
    const validStatuses = ['online', 'away', 'busy', 'offline'];
    
    if (validStatuses.includes(status)) {
      socket.user.status = status;
      socket.user.lastSeen = new Date().toISOString();
      
      // Notificar a contactos
      socket.broadcast.emit('user-status-changed', {
        userId: socket.user.id,
        status: status,
        timestamp: new Date().toISOString()
      });
      
      socket.emit('status-updated', { status, success: true });
    }
  });
  
  // Buscar usuarios
  socket.on('search-users', async (searchTerm) => {
    try {
      // En desarrollo, devolver usuarios mock
      const mockUsers = [
        {
          id: 'user_1',
          email: 'usuario1@example.com',
          name: 'Usuario Uno',
          role: 'user',
          status: 'online'
        },
        {
          id: 'user_2',
          email: 'usuario2@example.com',
          name: 'Usuario Dos',
          role: 'admin',
          status: 'away'
        }
      ];
      
      const filteredUsers = mockUsers.filter(user => 
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
      
      socket.emit('users-found', {
        searchTerm,
        results: filteredUsers,
        count: filteredUsers.length
      });
      
    } catch (error) {
      console.error('Error buscando usuarios:', error);
      socket.emit('search-error', 'Error en la búsqueda');
    }
  });
};