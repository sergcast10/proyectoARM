const backupService = require('../services/backupService');
const Log = require('../models/log');
const getClientIp = require('../utils/obtenerIp');

/**
 * 📊 1. Obtener estadísticas actuales de la base de datos
 */
const obtenerEstadisticas = async (req, res) => {
  try {
    const stats = await backupService.getDBStats();
    res.status(200).json({
      status: 'success',
      data: stats
    });
  } catch (error) {
    console.error('❌ Error al obtener estadísticas de la BD:', error.message);
    res.status(500).json({
      status: 'error',
      message: error.message || 'Error al consultar métricas de la base de datos'
    });
  }
};

/**
 * 📜 2. Listar copias de seguridad existentes en el servidor
 */
const listarBackups = async (req, res) => {
  try {
    const backups = backupService.listBackups();
    res.status(200).json({
      status: 'success',
      total: backups.length,
      data: backups
    });
  } catch (error) {
    console.error('❌ Error al listar backups:', error.message);
    res.status(500).json({
      status: 'error',
      message: error.message || 'Error al obtener la lista de respaldos'
    });
  }
};

/**
 * 💾 3. Generar una nueva copia de seguridad
 */
const crearBackup = async (req, res) => {
  const ip = getClientIp(req);
  try {
    const { descripcion, incluirLogs = true } = req.body;
    const resultado = await backupService.createBackup({ descripcion, incluirLogs });

    // Registro de Auditoría
    try {
      await Log.create({
        userId: req.user?.id || req.usuario?.id,
        tenantId: req.tenantId,
        nickname: req.user?.nickname || req.usuario?.nickname || 'Administrador',
        action: `BACKUP_CREADO: ${resultado.filename} (${resultado.tamanoLegible})`,
        ip,
        userAgent: req.headers['user-agent'] || 'App'
      });
    } catch (logErr) {
      console.warn('⚠️ No se pudo registrar log de backup:', logErr.message);
    }

    res.status(201).json({
      status: 'success',
      message: 'Copia de seguridad generada exitosamente',
      data: resultado
    });
  } catch (error) {
    console.error('❌ Error al crear backup:', error.message);
    res.status(500).json({
      status: 'error',
      message: error.message || 'Error al generar la copia de seguridad'
    });
  }
};

/**
 * 📥 4. Descargar archivo de copia de seguridad
 */
const descargarBackup = async (req, res) => {
  try {
    const { filename } = req.params;
    const filePath = backupService.getBackupFilePath(filename);

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.download(filePath, filename);
  } catch (error) {
    console.error('❌ Error al descargar backup:', error.message);
    res.status(404).json({
      status: 'error',
      message: error.message || 'Archivo de respaldo no encontrado'
    });
  }
};

/**
 * 🔄 5. Restaurar base de datos desde un archivo subido o backup existente
 */
const restaurarBackup = async (req, res) => {
  const ip = getClientIp(req);
  try {
    let backupPayload = null;
    const { modo = 'replace', filename } = req.body;

    // Si viene de un archivo local existente en el servidor
    if (filename) {
      const fs = require('fs');
      const filePath = backupService.getBackupFilePath(filename);
      const raw = fs.readFileSync(filePath, 'utf8');
      backupPayload = JSON.parse(raw);
    } 
    // Si viene por subida de archivo multipart (req.file)
    else if (req.file) {
      const raw = req.file.buffer.toString('utf8');
      backupPayload = JSON.parse(raw);
    } 
    // Si viene directamente en el body JSON
    else if (req.body.backupData) {
      backupPayload = req.body.backupData;
    } else {
      return res.status(400).json({
        status: 'error',
        message: 'No se proporcionó ningún archivo ni datos válidos de respaldo para restaurar'
      });
    }

    const resultado = await backupService.restoreBackup(backupPayload, { modo });

    // Registro de Auditoría
    try {
      await Log.create({
        userId: req.user?.id || req.usuario?.id,
        tenantId: req.tenantId,
        nickname: req.user?.nickname || req.usuario?.nickname || 'Administrador',
        action: `BACKUP_RESTAURADO: ${resultado.coleccionesRestauradas} colecciones, ${resultado.documentosRestaurados} docs (Modo: ${modo})`,
        ip,
        userAgent: req.headers['user-agent'] || 'App'
      });
    } catch (logErr) {
      console.warn('⚠️ No se pudo registrar log de restauración:', logErr.message);
    }

    res.status(200).json({
      status: 'success',
      message: 'Base de datos restaurada exitosamente',
      data: resultado
    });
  } catch (error) {
    console.error('❌ Error al restaurar base de datos:', error.message);
    res.status(500).json({
      status: 'error',
      message: error.message || 'Error al procesar la restauración de la base de datos'
    });
  }
};

/**
 * 🗑️ 6. Eliminar archivo de respaldo del servidor
 */
const eliminarBackup = async (req, res) => {
  const ip = getClientIp(req);
  try {
    const { filename } = req.params;
    const resultado = backupService.deleteBackup(filename);

    // Registro de Auditoría
    try {
      await Log.create({
        userId: req.user?.id || req.usuario?.id,
        tenantId: req.tenantId,
        nickname: req.user?.nickname || req.usuario?.nickname || 'Administrador',
        action: `BACKUP_ELIMINADO: ${filename}`,
        ip,
        userAgent: req.headers['user-agent'] || 'App'
      });
    } catch (logErr) {
      console.warn('⚠️ No se pudo registrar log:', logErr.message);
    }

    res.status(200).json({
      status: 'success',
      message: resultado.message
    });
  } catch (error) {
    console.error('❌ Error al eliminar backup:', error.message);
    res.status(500).json({
      status: 'error',
      message: error.message || 'Error al eliminar el archivo de respaldo'
    });
  }
};

module.exports = {
  obtenerEstadisticas,
  listarBackups,
  crearBackup,
  descargarBackup,
  restaurarBackup,
  eliminarBackup
};
