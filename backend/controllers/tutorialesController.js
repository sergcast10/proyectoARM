const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');
const Log = require('../models/log');

exports.obtenerGrabaciones = async (req, res) => {
  try {
    const videoDir = path.resolve(__dirname, '../../frontend/public/tutoriales');
    if (!fs.existsSync(videoDir)) {
      return res.json({ success: true, rutaCarpeta: videoDir, videos: [] });
    }

    const files = fs.readdirSync(videoDir);
    const videoFiles = files
      .filter(f => f.endsWith('.webm') || f.endsWith('.mp4'))
      .map(f => {
        const fullPath = path.join(videoDir, f);
        const stats = fs.statSync(fullPath);
        return {
          nombre: f,
          url: `/tutoriales/${f}`,
          tamanoMb: (stats.size / (1024 * 1024)).toFixed(2),
          mtime: stats.mtime
        };
      })
      .sort((a, b) => new Date(b.mtime) - new Date(a.mtime));

    res.json({
      success: true,
      rutaCarpeta: videoDir,
      videos: videoFiles
    });
  } catch (error) {
    console.error('Error al obtener grabaciones:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.abrirCarpetaGrabaciones = async (req, res) => {
  try {
    const videoDir = path.resolve(__dirname, '../../frontend/public/tutoriales');
    if (!fs.existsSync(videoDir)) {
      fs.mkdirSync(videoDir, { recursive: true });
    }

    // Registrar log
    try {
      await Log.create({
        userId: req.usuario?._id || req.usuario?.id,
        tenantId: req.usuario?.tenantId,
        nickname: req.usuario?.nickname || 'Usuario',
        action: 'ABRIR_CARPETA_TUTORIALES',
        ip: req.ip || req.connection?.remoteAddress || '127.0.0.1',
        userAgent: req.headers['user-agent'] || 'App'
      });
    } catch (logErr) {
      console.warn('No se pudo registrar log:', logErr.message);
    }

    // En Windows abre el Explorador de Archivos en esa carpeta
    exec(`explorer.exe "${videoDir}"`, (err) => {
      if (err) {
        console.error('Error al ejecutar explorer.exe:', err);
      }
    });

    res.json({
      success: true,
      message: 'Carpeta abierta en el explorador de Windows',
      ruta: videoDir
    });
  } catch (error) {
    console.error('Error al abrir carpeta:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};
