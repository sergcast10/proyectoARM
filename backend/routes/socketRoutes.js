const express = require('express');
const router = express.Router();

/**
 * @desc    Enviar mensaje broadcast a través de Socket.io
 * @route   POST /api/socket/broadcast
 * @access  Private (Requeriría auth middleware en un escenario real)
 */
router.post('/broadcast', (req, res) => {
  const { message, room } = req.body;
  const io = req.app.get('io');
  
  if (!message) {
    return res.status(400).json({ error: 'El mensaje es requerido' });
  }
  
  if (io) {
    const broadcastData = {
      message: message,
      from: 'server',
      timestamp: new Date().toISOString(),
      type: 'broadcast'
    };
    
    if (room) {
      io.to(room).emit('server:broadcast', broadcastData);
    } else {
      io.emit('server:broadcast', broadcastData);
    }
    
    res.json({
      success: true,
      message: 'Broadcast enviado',
      recipients: room ? `sala: ${room}` : 'todos los clientes'
    });
  } else {
    res.status(503).json({ error: 'Socket.io no disponible' });
  }
});

module.exports = router;
