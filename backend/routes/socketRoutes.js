const express = require('express');
const router = express.Router();
const auth = require('../middleware/validar');
const { permitirRoles } = require('../middleware/validar');

/**
 * @desc    Enviar mensaje broadcast a través de Socket.io
 * @route   POST /api/socket/broadcast
 * @access  Private (Admin / SuperAdmin)
 */
router.post('/broadcast', auth, permitirRoles('admin', 'superadmin'), (req, res) => {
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
