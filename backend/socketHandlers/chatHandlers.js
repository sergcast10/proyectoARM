// socketHandlers/chatHandlers.js
const Message = require('@models/Message');

module.exports.setupChatHandlers = function(socket) {
  console.log(`💬 Chat handler para: ${socket.id}`);
  
  // Unirse a sala de chat
  socket.on('join-chat-room', async (roomId) => {
    try {
      socket.join(`chat:${roomId}`);
      
      // Cargar historial de mensajes
      const messages = await Message.find({ room: roomId })
        .sort({ createdAt: -1 })
        .limit(50)
        .populate('sender', 'name avatar');
      
      socket.emit('chat-history', messages.reverse());
      
      // Notificar a otros en la sala
      socket.to(`chat:${roomId}`).emit('user-joined-chat', {
        userId: socket.user?.id,
        socketId: socket.id,
        timestamp: new Date()
      });
    } catch (error) {
      console.error('Error uniendo a sala de chat:', error);
      socket.emit('chat-error', 'No se pudo unir a la sala');
    }
  });
  
  // Enviar mensaje
  socket.on('send-message', async (data) => {
    try {
      const { roomId, content } = data;
      
      if (!socket.isAuthenticated) {
        return socket.emit('auth-error', 'Debes estar autenticado para enviar mensajes');
      }
      
      // Guardar en MongoDB
      const message = new Message({
        content,
        sender: socket.user.id,
        room: roomId,
        readBy: [socket.user.id]
      });
      
      await message.save();
      
      // Populate sender info
      await message.populate('sender', 'name avatar email');
      
      // Emitir a todos en la sala (incluyendo al remitente)
      socket.to(`chat:${roomId}`).emit('new-message', message);
      socket.emit('message-sent', message);
      
    } catch (error) {
      console.error('Error enviando mensaje:', error);
      socket.emit('send-error', 'Error al enviar mensaje');
    }
  });
  
  // Marcar como leído
  socket.on('mark-read', async (messageId) => {
    try {
      await Message.findByIdAndUpdate(messageId, {
        $addToSet: { readBy: socket.user.id }
      });
      
      socket.emit('read-confirmed', messageId);
    } catch (error) {
      console.error('Error marcando como leído:', error);
    }
  });
  
  // Usuario escribiendo
  socket.on('typing', ({ roomId, isTyping }) => {
    socket.to(`chat:${roomId}`).emit('user-typing', {
      userId: socket.user?.id,
      isTyping,
      timestamp: new Date()
    });
  });
};