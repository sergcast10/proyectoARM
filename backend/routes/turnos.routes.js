const express = require('express');
const router = express.Router();
const turnoController = require('../controllers/turnoController');
const auth = require('../middleware/validar');
const { validarTokenOpcional } = require('../middleware/validar');
const validate = require('../middleware/validateMiddleware');
const { 
  crearTurnoSchema, 
  cambiarEstadoTurnoSchema, 
  activarKioscoSchema, 
  actualizarPinKioscoSchema 
} = require('../validators/turnoValidator');
const os = require('os');
const fs = require('fs');
const path = require('path');
const https = require('https');

let cachedTunnelState = {
  url: '',
  isValid: false,
  lastChecked: 0
};

// 🌐 Detección de Red e IP para Kiosco de Turnos y Ticket Digital
router.get('/turnos/red-info', async (req, res) => {
  const ifaces = os.networkInterfaces();
  let localIp = 'localhost';
  const candidatos = [];

  for (const name of Object.keys(ifaces)) {
    const isVirtual = /vmware|virtual|vethernet|loopback|pseudo/i.test(name);
    for (const net of ifaces[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        candidatos.push({ ip: net.address, isVirtual });
      }
    }
  }

  const fisico = candidatos.find(c => !c.isVirtual);
  if (fisico) {
    localIp = fisico.ip;
  } else if (candidatos.length > 0) {
    localIp = candidatos[0].ip;
  }

  // Leer si hay un túnel configurado
  let candidateTunnel = process.env.PUBLIC_TUNNEL_URL || '';
  if (!candidateTunnel) {
    const candidatePaths = [
      path.resolve(__dirname, '../../scratch/tunnel_url.txt'),
      path.resolve(__dirname, '../scratch/tunnel_url.txt'),
      '/app/scratch/tunnel_url.txt'
    ];
    for (const p of candidatePaths) {
      try {
        if (fs.existsSync(p)) {
          const val = fs.readFileSync(p, 'utf8').trim();
          if (val) {
            candidateTunnel = val;
            break;
          }
        }
      } catch (e) {
        // Ignorar
      }
    }
  }

  // Health check del túnel con caché
  const now = Date.now();
  let validTunnelUrl = '';

  if (candidateTunnel) {
    if (cachedTunnelState.url === candidateTunnel && (now - cachedTunnelState.lastChecked) < 15000) {
      if (cachedTunnelState.isValid) validTunnelUrl = candidateTunnel;
    } else {
      const isAlive = await new Promise((resolve) => {
        try {
          const reqPing = https.get(candidateTunnel, { timeout: 1800 }, (resPing) => {
            resolve(resPing.statusCode >= 200 && resPing.statusCode < 500);
          });
          reqPing.on('timeout', () => { reqPing.destroy(); resolve(false); });
          reqPing.on('error', () => resolve(false));
        } catch {
          resolve(false);
        }
      });

      cachedTunnelState = {
        url: candidateTunnel,
        isValid: isAlive,
        lastChecked: now
      };

      if (isAlive) {
        validTunnelUrl = candidateTunnel;
      }
    }
  }

  res.json({
    success: true,
    localIp,
    tunnelUrl: validTunnelUrl,
    modo: validTunnelUrl ? 'internet_tunnel' : 'local_wifi'
  });
});

router.get('/turnos/publico/:numero', turnoController.consultarTurnoPublico); // Pública para Ticket Digital
router.get('/turnos/hoy', auth, turnoController.obtenerTurnosHoy);
router.get('/turnos/resumen', auth, turnoController.obtenerResumenTurnos);
router.post('/turnos', validarTokenOpcional, validate(crearTurnoSchema), turnoController.crearTurno);
router.put('/turnos/:id/estado', auth, validate(cambiarEstadoTurnoSchema), turnoController.cambiarEstadoTurno);

// 📱 Rutas de Kiosco / Tabletas Autorizadas
router.post('/turnos/kiosco/activar', validate(activarKioscoSchema), turnoController.activarKiosco);
router.get('/turnos/kiosco/verificar', turnoController.verificarKiosco);
router.get('/turnos/kiosco/dispositivos', auth, turnoController.listarDispositivosKiosco);
router.delete('/turnos/kiosco/dispositivos/:id', auth, turnoController.revocarDispositivoKiosco);
router.get('/turnos/kiosco/pin', auth, turnoController.obtenerPinKiosco);
router.put('/turnos/kiosco/pin', auth, validate(actualizarPinKioscoSchema), turnoController.actualizarPinKiosco);

module.exports = router;
