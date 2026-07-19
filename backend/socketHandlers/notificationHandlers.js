// socketHandlers/notificationHandlers.js
const Notification = require('@models/Notification'); // Si tienes modelo de notificación

module.exports.setupNotificationHandlers = function(socket) {
  console.log(`🔔 Notification handler para: ${socket.id}`);
  
  // Suscribirse a notificaciones
  socket.on('subscribe-notifications', () => {
    if (socket.user?.id) {
      socket.join(`notifications:${socket.user.id}`);
      console.log(`🔔 ${socket.user.email} suscrito a notificaciones`);
      
      socket.emit('notifications-subscribed', {
        userId: socket.user.id,
        timestamp: new Date().toISOString()
      });
    }
  });
  
  // Obtener notificaciones no leídas
  socket.on('get-unread-notifications', async () => {
    try {
      // En desarrollo, devolver notificaciones mock
      const mockNotifications = [
        {
          id: Date.now() - 1000,
          type: 'system',
          title: 'Bienvenido al sistema',
          message: 'Tu cuenta ha sido activada exitosamente',
          read: false,
          timestamp: new Date(Date.now() - 86400000).toISOString() // 1 día atrás
        },
        {
          id: Date.now() - 2000,
          type: 'message',
          title: 'Nuevo mensaje',
          message: 'Tienes un nuevo mensaje en el chat general',
          read: false,
          timestamp: new Date(Date.now() - 3600000).toISOString() // 1 hora atrás
        }
      ];
      
      socket.emit('unread-notifications', {
        count: mockNotifications.length,
        notifications: mockNotifications
      });
      
    } catch (error) {
      console.error('Error obteniendo notificaciones:', error);
      socket.emit('notifications-error', 'Error al obtener notificaciones');
    }
  });
  
  // Marcar notificación como leída
  socket.on('mark-notification-read', async (notificationId) => {
    try {
      console.log(`📌 Notificación marcada como leída: ${notificationId}`);
      
      socket.emit('notification-read', {
        notificationId,
        success: true,
        timestamp: new Date().toISOString()
      });
      
    } catch (error) {
      console.error('Error marcando notificación:', error);
      socket.emit('notification-error', 'Error al marcar notificación');
    }
  });
  
  // Enviar notificación (para admin)
  socket.on('send-notification', (data) => {
    const { userId, title, message, type = 'info' } = data;
    
    // Verificar permisos
    if (socket.user?.role !== 'admin') {
      return socket.emit('permission-error', 'Solo administradores pueden enviar notificaciones');
    }
    
    if (!userId || !title || !message) {
      return socket.emit('validation-error', 'Datos incompletos');
    }
    
    const notification = {
      id: Date.now(),
      userId: userId,
      from: socket.user.id,
      fromName: socket.user.name || socket.user.email,
      title: title,
      message: message,
      type: type,
      timestamp: new Date().toISOString(),
      read: false
    };
    
    // Enviar a usuario específico
    socket.to(`notifications:${userId}`).emit('new-notification', notification);
    
    socket.emit('notification-sent', {
      success: true,
      to: userId,
      notification: notification
    });
    
    console.log(`📤 ${socket.user.email} envió notificación a ${userId}`);
  });
};