const mongoose = require('mongoose');
const medico = require('../models/medico');
const Orden = require('../models/ordenes');
const Resultado = require('../models/resultado');
const logAction = require('../utils/logAction');

exports.filtrarServiciosOrdenados = async (req, res) => {
  console.log('📥 Filtro recibido:', req.query); // ✅ log defensivo

  const { cliente, medico, iva } = req.query;

  if (!medico || String(medico).trim() === '') {
    return res.status(400).json({ error: 'Falta parámetro requerido: medico' });
  }

  // Limpieza y extracción del nombre base del médico (quitar Dr., Dra., sufijos)
  const medicoStr = String(medico).trim();
  const medicoLimpio = medicoStr.replace(/^(Dr\.|Dra\.|Doctor|Doctora)\s*/i, '').split('-')[0].trim();
  const medicoRegex = new RegExp(medicoLimpio.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

  const esClienteUniversal = (c) => {
    if (!c) return true;
    const str = String(c).toLowerCase().trim();
    return str === '' || 
           str === 'todos' || 
           str.includes('público general') || 
           str.includes('publico general') || 
           str.includes('sin cliente') || 
           str === 'todos (público general)' ||
           str === 'cualquiera';
  };

  try {
    // Buscar órdenes que coincidan con el médico
    const ordenes = await Orden.find({
      $or: [
        { "grupoServicio.medico": { $regex: medicoRegex } },
        { medico: { $regex: medicoRegex } },
        { "grupoServicio.medico": medicoStr }
      ]
    });

    console.log(`🔍 Ordenes encontradas para médico (${medicoLimpio}): ${ordenes.length}`);

    const servicios = ordenes.flatMap(orden =>
      (orden.grupoServicio || [])
        .filter(gs => {
          if (!gs) return false;
          
          // Coincidencia de médico flexible
          const gsMedico = String(gs.medico || orden.medico || '');
          const coincideMedico = medicoRegex.test(gsMedico) || gsMedico.toLowerCase().includes(medicoLimpio.toLowerCase());

          if (!coincideMedico) return false;

          // Coincidencia de cliente: si se pide cliente específico, aceptar si coincide O si es universal
          if (cliente && cliente.trim() !== '' && !esClienteUniversal(cliente)) {
            const gsCliente = String(gs.cliente || orden.cliente || '');
            const coincideCliente = new RegExp(cliente.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(gsCliente) || esClienteUniversal(gsCliente);
            if (!coincideCliente) return false;
          }

          // Coincidencia de IVA
          if (iva !== undefined && iva !== '') {
            const ivaNum = Number(iva);
            if (!isNaN(ivaNum) && Number(gs.iva) !== ivaNum) return false;
          }

          return true;
        })
        .map((gs, idx) => {
          const nombreConcepto = gs.estudio || gs.servicio || orden.servicio || `Servicio #${idx + 1}`;
          const nombreCompleto = orden.servicio && orden.servicio !== nombreConcepto 
            ? `${orden.servicio} (${nombreConcepto})` 
            : nombreConcepto;

          return {
            _id: `${orden._id}_${idx}`,
            ordenId: orden._id,
            nombre: nombreCompleto,
            servicioOriginal: orden.servicio,
            estudio: gs.estudio || nombreConcepto,
            precio: Number(gs.precio || 0),
            iva: Number(gs.iva != null ? gs.iva : 16),
            total: Number(gs.total || 0),
            cliente: gs.cliente || 'Todos (Público General)',
            medico: gs.medico || orden.medico
          };
        })
    );

    console.log(`✅ Servicios filtrados devueltos: ${servicios.length}`);
    res.json(servicios);
  } catch (error) {
    console.error('🛡️ Error al filtrar servicios:', error);
    res.status(500).json({ error: 'Error al obtener servicios filtrados' });
  }
};


exports.obtenerOrdenes = async (req, res) => {
    try 
    {
        const { campo, valor } = req.query;
        let filtro = {};

        if (campo && valor) {
          if (campo === 'cliente' || campo === 'paciente') {
            filtro[`${campo}.nombre`] = new RegExp(valor, 'i');
          } else {
            filtro[campo] = new RegExp(valor, 'i');
          }
        }

        const ordenes = await Orden.find(filtro).sort({ createdAt: -1 });
        res.json(ordenes);
    } 
    catch (error) 
    {
        console.error('Error al obtener órdenes:', error);
        res.status(500).json({ error: 'Error al obtener ordenes' });
    }
};

exports.crearOrden = async (req, res) => {
  try {
    console.log('📦 Payload recibido:', JSON.stringify(req.body, null, 2));

    const ordenData = { ...req.body };

    // Normalizar servicio requerido
    if (!ordenData.servicio) {
      if (Array.isArray(ordenData.servicios) && ordenData.servicios.length > 0) {
        ordenData.servicio = ordenData.servicios.map(s => s.nombre || s.servicio || s).join(', ');
      } else if (Array.isArray(ordenData.grupoServicio) && ordenData.grupoServicio.length > 0) {
        ordenData.servicio = ordenData.grupoServicio.map(gs => gs.servicio || 'Servicio').join(', ');
      } else {
        ordenData.servicio = 'Estudio de Laboratorio';
      }
    }

    // Normalizar paciente si viene como string
    if (typeof ordenData.paciente === 'string') {
      ordenData.paciente = { nombre: ordenData.paciente };
    }

    const nuevaOrden = await Orden.create(ordenData);

    // Despacho automático de analitos hacia el analizador LIS correspondiente
    try {
      const laboratorioDespachoService = require('../services/laboratorioDespachoService');
      await laboratorioDespachoService.despacharOrdenAutomatica(nuevaOrden, req.app.get('io'));
    } catch (despachoErr) {
      console.error('⚠️ Error no bloqueante en despacho automático a analizador:', despachoErr.message);
    }
    
    await logAction({
      userId: req.user?.id || null,
      nickname: req.user?.nickname || 'Sistema',
      action: `Nueva orden creada: ${nuevaOrden.cliente?.nombre || nuevaOrden.cliente || 'Cliente'} (Folio: ${nuevaOrden.folio || 'S/F'})`,
      req,
      io: req.app.get('io')
    });

    res.status(201).json(nuevaOrden);
  } catch (error) {
    console.error('🛡️ Error al crear orden:', error);
    res.status(500).json({ error: error.message || 'Error al crear orden' });
  }
};
exports.obtenerOrdenPorId = async (req, res) => {
    try 
    {
        const orden = await Orden.findById(req.params.id);
        if (!orden) 
        {
            return res.status(404).json({ error: 'Orden no encontrada' });
        }
        res.json(orden);
    } 
    catch (error) 
    {
        res.status(500).json({ error: 'Error al obtener orden' });
    }
};

exports.actualizarOrden = async (req, res) => {
    try 
    {
        const ordenActualizada = await Orden.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!ordenActualizada) 
        {
            return res.status(404).json({ error: 'Orden no encontrada' });
        }

        await logAction({
          userId: req.user?.id || null,
          nickname: req.user?.nickname || 'Sistema',
          action: `Orden actualizada: ${ordenActualizada.cliente?.nombre || 'ID: ' + ordenActualizada._id}`,
          req,
          io: req.app.get('io')
        });

        res.json(ordenActualizada);
    } 
    catch (error) 
    {
        res.status(500).json({ error: 'Error al actualizar orden' });
    }
};

exports.eliminarOrden = async (req, res) => {
    try 
    {
        const ordenEliminada = await Orden.findByIdAndDelete(req.params.id);
        if (!ordenEliminada) 
        {
            return res.status(404).json({ error: 'Orden no encontrada' });
        }

        await logAction({
          userId: req.user?.id || null,
          nickname: req.user?.nickname || 'Sistema',
          action: `Orden eliminada: ${ordenEliminada.cliente?.nombre || 'ID: ' + ordenEliminada._id}`,
          req,
          io: req.app.get('io')
        });

        res.status(204).send();
    } 
    catch (error) 
    {
        res.status(500).json({ error: 'Error al eliminar orden' });
    }
};

// 🔬 Obtener resultados analíticos vinculados a la orden
exports.obtenerResultadosDeOrden = async (req, res) => {
  try {
    const { id } = req.params;
    const orden = await Orden.findById(id);
    if (!orden) {
      return res.status(404).json({ error: 'Orden no encontrada' });
    }

    let resultado = null;
    if (orden.resultadoId) {
      resultado = await Resultado.findById(orden.resultadoId);
    }
    if (!resultado && orden.folio) {
      resultado = await Resultado.findOne({ folioOrden: orden.folio }).sort({ createdAt: -1 });
      if (resultado && !orden.resultadoId) {
        orden.resultadoId = resultado._id;
        if (orden.estado === 'pendiente') orden.estado = 'resultados_listos';
        await orden.save();
      }
    }

    res.json({
      orden,
      resultado: resultado || null
    });
  } catch (error) {
    console.error('Error al obtener resultados de la orden:', error);
    res.status(500).json({ error: 'Error al consultar resultados de la orden' });
  }
};

// ✍️ Guardar o actualizar resultados analíticos desde la orden
exports.guardarResultadosOrden = async (req, res) => {
  try {
    const { id } = req.params;
    const { resultados, estado, rawOutput } = req.body;
    const orden = await Orden.findById(id);
    if (!orden) {
      return res.status(404).json({ error: 'Orden no encontrada' });
    }

    // 1. Asegurar que la orden cuente con folio válido
    if (!orden.folio) {
      const rand = Math.floor(1000 + Math.random() * 9000);
      const hoy = new Date();
      const yy = String(hoy.getFullYear()).slice(-2);
      const mm = String(hoy.getMonth() + 1).padStart(2, '0');
      orden.folio = `LAB-${yy}${mm}-${rand}`;
      await orden.save();
    }

    // 2. Sanear y validar la estructura de parámetros analíticos
    const rawList = Array.isArray(resultados) ? resultados : [];
    let resultadosSaneados = rawList
      .filter(r => r && (r.codigoPrueba || r.nombrePrueba || r.valor))
      .map((r, idx) => ({
        codigoPrueba: String(r.codigoPrueba || `ANALITO_${idx + 1}`).trim(),
        nombrePrueba: String(r.nombrePrueba || r.codigoPrueba || `Parámetro ${idx + 1}`).trim(),
        valor: String(r.valor !== undefined && r.valor !== null ? r.valor : '').trim() || '0.00',
        unidades: String(r.unidades || '').trim(),
        rangoReferencia: String(r.rangoReferencia || '').trim(),
        flag: ['Normal', 'Alto', 'Bajo', 'Crítico', 'H', 'L', 'N', 'PANIC'].includes(r.flag) ? r.flag : 'Normal'
      }));

    if (resultadosSaneados.length === 0) {
      resultadosSaneados = [{
        codigoPrueba: 'PARAM_1',
        nombrePrueba: orden.servicio || 'Análisis Clínico',
        valor: 'Pendiente',
        unidades: '',
        rangoReferencia: 'Normal',
        flag: 'Normal'
      }];
    }

    let resultado = null;
    if (orden.resultadoId) {
      resultado = await Resultado.findById(orden.resultadoId);
    }
    if (!resultado && orden.folio) {
      resultado = await Resultado.findOne({ folioOrden: orden.folio });
    }

    const estadoFinal = estado || 'PENDIENTE_VALIDACION';
    const esValidado = estadoFinal === 'VALIDADO';

    // Determinar ObjectId válido para usuario validador si aplica
    const userId = req.user?.id || req.usuario?.id;
    const validadoPorId = (esValidado && userId && mongoose.Types.ObjectId.isValid(userId)) ? userId : null;

    if (resultado) {
      resultado.resultados = resultadosSaneados;
      resultado.estado = estadoFinal;
      if (rawOutput) resultado.rawOutput = rawOutput;
      if (esValidado) {
        resultado.validadoPor = validadoPorId;
        resultado.fechaValidacion = new Date();
      }
      await resultado.save();
    } else {
      resultado = new Resultado({
        folioOrden: orden.folio,
        idMaquina: 'CAPTURA_CLINICA',
        paciente: orden.paciente?.nombre || orden.cliente || 'Paciente Particular',
        resultados: resultadosSaneados,
        rawOutput: rawOutput || '',
        estado: estadoFinal,
        validadoPor: validadoPorId,
        fechaValidacion: esValidado ? new Date() : null
      });
      await resultado.save();
      orden.resultadoId = resultado._id;
    }

    orden.estado = esValidado ? 'validada' : 'resultados_listos';
    await orden.save();

    const io = req.app.get('io');
    if (io) {
      io.emit('orden:actualizada', orden);
      io.emit('laboratorio:nuevo_resultado', {
        folioOrden: orden.folio,
        paciente: orden.paciente?.nombre || orden.cliente,
        resultado
      });
    }

    // 📱 Si se validó, disparar notificación automática por WhatsApp si el paciente tiene número
    if (esValidado) {
      try {
        const whatsappService = require('../services/whatsappService');
        whatsappService.notificarResultadoValidado(resultado, req.tenantId || resultado.tenantId).catch(err => {
          console.warn('⚠️ No se pudo enviar WhatsApp automático:', err.message);
        });
      } catch (err) {
        console.warn('⚠️ whatsappService no disponible para validación:', err.message);
      }
    }

    res.json({
      message: 'Resultados procesados correctamente',
      orden,
      resultado
    });
  } catch (error) {
    console.error('Error al guardar resultados en la orden:', error);
    res.status(500).json({ error: error.message || 'Error al guardar resultados' });
  }
};

// 🔄 Actualizar únicamente el estado de la orden
exports.actualizarEstadoOrden = async (req, res) => {
  try {
    const { id } = req.params;
    const { estado } = req.body;
    const orden = await Orden.findByIdAndUpdate(
      id,
      { estado },
      { new: true }
    );
    if (!orden) {
      return res.status(404).json({ error: 'Orden no encontrada' });
    }

    const io = req.app.get('io');
    if (io) {
      io.emit('orden:actualizada', orden);
    }

    res.json(orden);
  } catch (error) {
    console.error('Error al actualizar estado de la orden:', error);
    res.status(500).json({ error: 'Error al actualizar estado' });
  }
};

// 📊 Exportar órdenes a Excel
exports.exportarExcel = async (req, res) => {
  try {
    const { campo, valor, tipo } = req.query;
    let query = {};
    if (campo && valor) {
      query[campo] = { $regex: String(valor).trim(), $options: 'i' };
    }

    const ordenes = await Orden.find(query).sort({ createdAt: -1 });
    const { generarExcelOrdenes } = require('../utils/excelExportUtils');
    const buffer = await generarExcelOrdenes(ordenes, { filtroTipo: tipo });

    await logAction({
      userId: req.user?.id || null,
      nickname: req.user?.nickname || 'Sistema',
      action: `Exportación de ${ordenes.length} órdenes a Excel`,
      req,
      io: req.app.get('io')
    });

    const filename = `ordenes_${new Date().toISOString().slice(0, 10)}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  } catch (error) {
    console.error('Error al exportar órdenes a Excel:', error);
    res.status(500).json({ error: 'Error al generar el archivo Excel de órdenes' });
  }
};

// 📥 Descargar plantilla oficial para importación de órdenes
exports.descargarPlantilla = async (req, res) => {
  try {
    const { generarPlantillaOrdenesExcel } = require('../utils/excelExportUtils');
    const buffer = await generarPlantillaOrdenesExcel();

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="plantilla_ordenes_oficial.xlsx"');
    res.send(buffer);
  } catch (error) {
    console.error('Error al generar plantilla de órdenes:', error);
    res.status(500).json({ error: 'Error al generar la plantilla de órdenes' });
  }
};