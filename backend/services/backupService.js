const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const mongoose = require('mongoose');

// Directorio seguro de almacenamiento de backups
const BACKUP_DIR = path.resolve(__dirname, '..', 'backups');

// Asegurar que el directorio de backups exista
if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

/**
 * 📊 Obtiene estadísticas generales de la base de datos
 */
async function getDBStats() {
  if (mongoose.connection.readyState !== 1) {
    throw new Error('La base de datos MongoDB no está conectada');
  }

  const db = mongoose.connection.db;
  const collections = await db.listCollections().toArray();
  
  const statsColecciones = [];
  let totalDocumentos = 0;

  for (const col of collections) {
    // Ignorar colecciones internas de sistema
    if (col.name.startsWith('system.')) continue;

    try {
      const count = await db.collection(col.name).countDocuments();
      totalDocumentos += count;
      statsColecciones.push({
        nombre: col.name,
        documentos: count
      });
    } catch (e) {
      statsColecciones.push({
        nombre: col.name,
        documentos: 0,
        error: e.message
      });
    }
  }

  // Ordenar alfabéticamente
  statsColecciones.sort((a, b) => a.nombre.localeCompare(b.nombre));

  return {
    databaseName: db.databaseName,
    totalColecciones: statsColecciones.length,
    totalDocumentos,
    colecciones: statsColecciones
  };
}

/**
 * 💾 Crea un backup completo de todas las colecciones de la BD
 * @param {Object} options - { descripcion, incluirLogs }
 */
async function createBackup(options = {}) {
  if (mongoose.connection.readyState !== 1) {
    throw new Error('La base de datos MongoDB no está conectada');
  }

  const { descripcion = 'Backup manual', incluirLogs = true } = options;
  const db = mongoose.connection.db;
  const collections = await db.listCollections().toArray();

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `backup-${timestamp}.json`;
  const filePath = path.join(BACKUP_DIR, filename);

  const backupData = {
    metadata: {
      version: '1.0.0',
      creadoEn: new Date().toISOString(),
      databaseName: db.databaseName,
      descripcion,
      totalColecciones: 0,
      totalDocumentos: 0
    },
    colecciones: {}
  };

  let totalDocs = 0;
  let colsCount = 0;

  for (const col of collections) {
    if (col.name.startsWith('system.')) continue;
    if (!incluirLogs && (col.name === 'logs' || col.name === 'auditlogs')) continue;

    const docs = await db.collection(col.name).find({}).toArray();
    backupData.colecciones[col.name] = docs;
    totalDocs += docs.length;
    colsCount++;
  }

  backupData.metadata.totalColecciones = colsCount;
  backupData.metadata.totalDocumentos = totalDocs;

  // Serializar con formato legible
  const jsonContent = JSON.stringify(backupData, null, 2);

  // Calcular Hash SHA-256 para verificación de integridad
  const checksum = crypto.createHash('sha256').update(jsonContent).digest('hex');
  backupData.metadata.checksum = checksum;

  // Guardar archivo final
  fs.writeFileSync(filePath, JSON.stringify(backupData, null, 2), 'utf8');

  const stats = fs.statSync(filePath);

  return {
    filename,
    filePath,
    tamanoBytes: stats.size,
    tamanoLegible: formatBytes(stats.size),
    metadata: backupData.metadata
  };
}

/**
 * 📜 Lista los archivos de backup disponibles en el servidor
 */
function listBackups() {
  if (!fs.existsSync(BACKUP_DIR)) {
    return [];
  }

  const files = fs.readdirSync(BACKUP_DIR);
  const backups = [];

  for (const file of files) {
    if (!file.endsWith('.json')) continue;

    const fullPath = path.join(BACKUP_DIR, file);
    try {
      const stats = fs.statSync(fullPath);
      let metadata = {
        creadoEn: stats.mtime.toISOString(),
        totalColecciones: 'N/A',
        totalDocumentos: 'N/A',
        descripcion: 'Archivo de Respaldo'
      };

      // Leer cabecera rápida para extraer metadatos si es posible
      try {
        const raw = fs.readFileSync(fullPath, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed.metadata) {
          metadata = { ...metadata, ...parsed.metadata };
        }
      } catch (errParse) {
        // En caso de archivo incompleto o corrupto
      }

      backups.push({
        filename: file,
        tamanoBytes: stats.size,
        tamanoLegible: formatBytes(stats.size),
        creadoEn: stats.mtime,
        metadata
      });
    } catch (e) {
      console.warn(`[Backup] No se pudo leer metadatos de ${file}:`, e.message);
    }
  }

  // Ordenar del más reciente al más antiguo
  return backups.sort((a, b) => new Date(b.creadoEn) - new Date(a.creadoEn));
}

/**
 * 📥 Obtiene la ruta física segura de un archivo de backup
 */
function getBackupFilePath(filename) {
  // Prevenir path traversal (../)
  const safeFilename = path.basename(filename);
  const fullPath = path.join(BACKUP_DIR, safeFilename);

  if (!fs.existsSync(fullPath)) {
    throw new Error('El archivo de respaldo solicitado no existe');
  }

  return fullPath;
}

/**
 * 🔄 Restaura la base de datos a partir de un objeto o archivo de backup
 * @param {Object} backupData - Objeto parseado de backup
 * @param {Object} options - { modo: 'replace' | 'merge', coleccionesEspecificas }
 */
async function restoreBackup(backupData, options = {}) {
  if (mongoose.connection.readyState !== 1) {
    throw new Error('La base de datos MongoDB no está conectada');
  }

  if (!backupData || !backupData.colecciones || typeof backupData.colecciones !== 'object') {
    throw new Error('Estructura de respaldo inválida. No se encontraron colecciones válidas.');
  }

  const { modo = 'replace', coleccionesEspecificas = null } = options;
  const db = mongoose.connection.db;
  const resumen = {
    coleccionesRestauradas: 0,
    documentosRestaurados: 0,
    detalles: []
  };

  const colecciones = Object.keys(backupData.colecciones);

  for (const colName of colecciones) {
    if (coleccionesEspecificas && !coleccionesEspecificas.includes(colName)) {
      continue;
    }

    const docs = backupData.colecciones[colName];
    if (!Array.isArray(docs)) continue;

    const collection = db.collection(colName);

    // 1. Limpiar colección existente si el modo es "replace"
    if (modo === 'replace') {
      try {
        await collection.deleteMany({});
      } catch (errClear) {
        console.warn(`[Backup Restore] Error al limpiar colección ${colName}:`, errClear.message);
      }
    }

    // 2. Insertar documentos con BSON ObjectId e ISO Dates preservados
    let insertados = 0;
    if (docs.length > 0) {
      // Re-hidratar ObjectIds y Fechas
      const hydratedDocs = docs.map(doc => rehydrateDocument(doc));

      // Inserción por lotes para alta eficiencia
      const batchSize = 500;
      for (let i = 0; i < hydratedDocs.length; i += batchSize) {
        const batch = hydratedDocs.slice(i, i + batchSize);
        if (modo === 'replace') {
          await collection.insertMany(batch, { ordered: false });
          insertados += batch.length;
        } else {
          // Modo merge: upsert por _id
          for (const doc of batch) {
            if (doc._id) {
              await collection.replaceOne({ _id: doc._id }, doc, { upsert: true });
            } else {
              await collection.insertOne(doc);
            }
            insertados++;
          }
        }
      }
    }

    resumen.coleccionesRestauradas++;
    resumen.documentosRestaurados += insertados;
    resumen.detalles.push({
      coleccion: colName,
      documentos: insertados
    });
  }

  return resumen;
}

/**
 * 🗑️ Elimina un archivo de backup
 */
function deleteBackup(filename) {
  const filePath = getBackupFilePath(filename);
  fs.unlinkSync(filePath);
  return { success: true, message: `Respaldo ${filename} eliminado con éxito` };
}

/**
 * 🧹 Limpieza automática de backups antiguos (Retención)
 */
function cleanOldBackups(retencionDias = 7) {
  if (!fs.existsSync(BACKUP_DIR)) return;

  const files = fs.readdirSync(BACKUP_DIR);
  const now = Date.now();
  const maxAgeMs = retencionDias * 24 * 60 * 60 * 1000;

  for (const file of files) {
    if (!file.endsWith('.json')) continue;
    const fullPath = path.join(BACKUP_DIR, file);
    try {
      const stats = fs.statSync(fullPath);
      if (now - stats.mtimeMs > maxAgeMs) {
        fs.unlinkSync(fullPath);
        console.log(`[Backup Auto] 🗑️ Copia antigua eliminada por retención: ${file}`);
      }
    } catch (e) {
      // Continuar
    }
  }
}

/**
 * ⏰ Inicia la programación automática de backups (Cron nativo Node.js)
 */
let backupIntervalId = null;
function iniciarCronBackups() {
  if (backupIntervalId) return;

  console.log('⏰ Programador de Backups Automáticos: Activo (Ciclo cada 24 horas)');

  // Ejecutar limpieza inicial
  cleanOldBackups(7);

  // Intervalo cada 24h
  backupIntervalId = setInterval(async () => {
    try {
      console.log('📦 [Backup Auto] Iniciando copia de seguridad programada...');
      const resultado = await createBackup({ descripcion: 'Backup automático programado (24h)' });
      console.log(`✅ [Backup Auto] Respaldo generado con éxito: ${resultado.filename} (${resultado.tamanoLegible})`);
      cleanOldBackups(7);
    } catch (err) {
      console.error('❌ [Backup Auto] Error al crear backup programado:', err.message);
    }
  }, 24 * 60 * 60 * 1000);
}

/**
 * 🛠️ Helpers de Utilidad
 */
function formatBytes(bytes, decimals = 2) {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

function rehydrateDocument(obj) {
  if (!obj || typeof obj !== 'object') return obj;

  if (Array.isArray(obj)) {
    return obj.map(item => rehydrateDocument(item));
  }

  const result = {};
  for (const key of Object.keys(obj)) {
    const val = obj[key];

    // Detectar si es un ObjectId en string con 24 caracteres hexadecimales en campos clave
    if (
      (key === '_id' || key.endsWith('Id') || key.endsWith('_id')) && 
      typeof val === 'string' && 
      /^[0-9a-fA-F]{24}$/.test(val)
    ) {
      result[key] = new mongoose.Types.ObjectId(val);
    } 
    // Detectar strings ISO de fecha
    else if (
      typeof val === 'string' && 
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(val)
    ) {
      const parsedDate = new Date(val);
      result[key] = !isNaN(parsedDate.getTime()) ? parsedDate : val;
    }
    // Recursión para subdocumentos
    else if (typeof val === 'object' && val !== null) {
      result[key] = rehydrateDocument(val);
    } else {
      result[key] = val;
    }
  }

  return result;
}

module.exports = {
  getDBStats,
  createBackup,
  listBackups,
  getBackupFilePath,
  restoreBackup,
  deleteBackup,
  cleanOldBackups,
  iniciarCronBackups
};
