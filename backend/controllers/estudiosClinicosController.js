const estudioClinico = require("../models/estudioClinico");
const { CATALOGO_MAESTRO_LIS } = require("../constants/catalogoLIS");
const Log = require("../models/log");
const getClientIp = require("../utils/obtenerIp");

class EstudiosClinicosController {
  
  // 📋 1. Listar todos los estudios clínicos (con auto-sembrado inicial si está vacío)
  listarEstudiosClinicos = async (req, res) => {
    try {
      const { campo, valor } = req.query;
      const filtro = {};

      if (campo && valor) {
        filtro[campo] = new RegExp(valor, 'i');
      }

      const totalCount = await estudioClinico.countDocuments({});
      if (totalCount === 0) {
        console.log('🌱 Inicializando catálogo maestro de estudios clínicos LIS...');
        await estudioClinico.insertMany(CATALOGO_MAESTRO_LIS);
      }

      const estudiosClinicos = await estudioClinico.find(filtro).sort({ area: 1, nombreAnalisis: 1 });
      res.status(200).json(estudiosClinicos);
    } catch (error) {
      console.error('❌ Error al listar estudios clínicos:', error.message);
      res.status(500).json({ error: 'Error al listar estudios clínicos' });
    }
  };

  // 🌱 2. Sembrar o restablecer catálogo estándar LIS
  sembrarCatalogo = async (req, res) => {
    const ip = getClientIp(req);
    try {
      for (const item of CATALOGO_MAESTRO_LIS) {
        await estudioClinico.findOneAndUpdate(
          { codigoEstudio: item.codigoEstudio },
          { $set: item },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );
      }

      const todos = await estudioClinico.find({}).sort({ area: 1, nombreAnalisis: 1 });

      await Log.create({
        userId: req.usuario?.id,
        tenantId: req.tenantId,
        nickname: req.usuario?.nickname || 'Laboratorio',
        action: 'sembrar_catalogo_lis',
        ip,
        userAgent: req.headers['user-agent']
      }).catch(err => console.warn('Aviso: No se pudo registrar log:', err.message));

      res.status(200).json({
        message: 'Catálogo de estudios clínicos LIS sembrado con éxito',
        estudios: todos
      });
    } catch (error) {
      console.error('❌ Error al sembrar catálogo LIS:', error.message);
      res.status(500).json({ error: 'Error al inicializar catálogo LIS' });
    }
  };

  // 🧪 3. Crear una nueva ficha técnica de estudio clínico
  crearEstudioClinico = async (req, res) => {
    const ip = getClientIp(req);
    try {
      const nuevoEstudioClinico = new estudioClinico(req.body);
      const guardado = await nuevoEstudioClinico.save();

      await Log.create({
        userId: req.usuario?.id,
        tenantId: req.tenantId,
        nickname: req.usuario?.nickname || 'Laboratorio',
        action: 'crear_estudio_clinico',
        ip,
        userAgent: req.headers['user-agent']
      }).catch(err => console.warn('Aviso: No se pudo registrar log:', err.message));

      res.status(201).json(guardado);
    } catch (error) {
      console.error('❌ Error al crear estudio clínico:', error.message);
      res.status(400).json({ error: 'Error al crear estudio clínico', detalle: error.message });
    }
  };

  // ✏️ 4. Actualizar ficha técnica existente
  actualizarEstudioClinico = async (req, res) => {
    const { id } = req.params;
    const ip = getClientIp(req);

    try {
      const estudioActualizado = await estudioClinico.findByIdAndUpdate(
        id,
        { $set: req.body },
        { new: true, runValidators: true }
      );

      if (!estudioActualizado) {
        return res.status(404).json({ error: 'Estudio clínico no encontrado' });
      }

      await Log.create({
        userId: req.usuario?.id,
        tenantId: req.tenantId,
        nickname: req.usuario?.nickname || 'Laboratorio',
        action: 'actualizar_estudio_clinico',
        ip,
        userAgent: req.headers['user-agent']
      }).catch(err => console.warn('Aviso: No se pudo registrar log:', err.message));

      res.status(200).json(estudioActualizado);
    } catch (error) {
      console.error('❌ Error al actualizar estudio clínico:', error.message);
      res.status(400).json({ error: 'Error al actualizar estudio clínico', detalle: error.message });
    }
  };

  // 🗑️ 5. Eliminar ficha técnica
  eliminarEstudioClinico = async (req, res) => {
    const { id } = req.params;
    const ip = getClientIp(req);

    try {
      const estudioEliminado = await estudioClinico.findByIdAndDelete(id);

      if (!estudioEliminado) {
        return res.status(404).json({ error: 'Estudio clínico no encontrado' });
      }

      await Log.create({
        userId: req.usuario?.id,
        tenantId: req.tenantId,
        nickname: req.usuario?.nickname || 'Laboratorio',
        action: 'eliminar_estudio_clinico',
        ip,
        userAgent: req.headers['user-agent']
      }).catch(err => console.warn('Aviso: No se pudo registrar log:', err.message));

      res.status(200).json({ message: 'Estudio clínico eliminado con éxito' });
    } catch (error) {
      console.error('❌ Error al eliminar estudio clínico:', error.message);
      res.status(500).json({ error: 'Error al eliminar estudio clínico' });
    }
  };
}

module.exports = new EstudiosClinicosController();