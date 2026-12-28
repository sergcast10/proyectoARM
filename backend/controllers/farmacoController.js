const Farmaco = require('../models/Farmaco');
const MovimientoInventario = require('../models/MovimientoInventario');
const Receta = require('../models/receta');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const logAction = require('../utils/logAction');
const { 
  crearFarmacoSchema, 
  registrarLoteSchema, 
  ajustarStockSchema 
} = require('../validators/farmacoValidator');

// 📋 1. Listar catálogo de fármacos con filtros y búsqueda
exports.listarFarmacos = catchAsync(async (req, res, next) => {
  const { soloActivos, categoria, fraccionControl, busqueda, stockBajo } = req.query;
  const filtro = {};

  if (soloActivos === 'true') filtro.activo = true;
  if (categoria && categoria !== 'todos') filtro.categoria = categoria;
  if (fraccionControl && fraccionControl !== 'todos') filtro.fraccionControl = fraccionControl;

  if (busqueda) {
    filtro.$or = [
      { nombreComercial: new RegExp(busqueda, 'i') },
      { nombreGenerico: new RegExp(busqueda, 'i') },
      { codigoBarras: new RegExp(busqueda, 'i') },
      { claveInsumo: new RegExp(busqueda, 'i') },
      { sustanciaActiva: new RegExp(busqueda, 'i') }
    ];
  }

  // 🚀 Optimización MongoDB: Filtrar stock bajo a nivel de base de datos con $expr
  if (stockBajo === 'true') {
    filtro.$expr = { $lte: ['$stockActual', { $ifNull: ['$stockMinimo', 5] }] };
  }

  const farmacos = await Farmaco.find(filtro).sort({ nombreComercial: 1 });

  res.status(200).json({ 
    status: 'success', 
    results: farmacos.length, 
    data: farmacos 
  });
});

// 📊 2. Obtener Resumen y KPIs de Inventario + Alertas de Caducidad optimizado con Aggregation
exports.obtenerResumenInventario = catchAsync(async (req, res, next) => {
  const hoy = new Date();
  const en30Dias = new Date(hoy.getTime() + 30 * 24 * 60 * 60 * 1000);
  const en60Dias = new Date(hoy.getTime() + 60 * 24 * 60 * 60 * 1000);
  const en90Dias = new Date(hoy.getTime() + 90 * 24 * 60 * 60 * 1000);

  // 🚀 Agregación en MongoDB: Cálculos financieros instantáneos a nivel motor de base de datos
  const [totalesAgg] = await Farmaco.aggregate([
    { $match: { activo: true } },
    {
      $group: {
        _id: null,
        totalFarmacos: { $sum: 1 },
        valorCosto: { $sum: { $multiply: [{ $ifNull: ['$stockActual', 0] }, { $ifNull: ['$precioCosto', 0] }] } },
        valorVenta: { $sum: { $multiply: [{ $ifNull: ['$stockActual', 0] }, { $ifNull: ['$precioVenta', 0] }] } }
      }
    }
  ]);

  const totalFarmacos = totalesAgg?.totalFarmacos || 0;
  const valorInventarioCosto = totalesAgg?.valorCosto || 0;
  const valorInventarioVenta = totalesAgg?.valorVenta || 0;

  // Consultar solo items agotados o con stock bajo
  const itemsEnRiesgo = await Farmaco.find({
    activo: true,
    $expr: { $lte: ['$stockActual', { $ifNull: ['$stockMinimo', 5] }] }
  }).select('nombreComercial nombreGenerico presentacion categoria stockActual stockMinimo').lean();

  const itemsAgotados = [];
  const itemsStockBajo = [];

  itemsEnRiesgo.forEach(f => {
    const stock = Number(f.stockActual) || 0;
    const stockMin = Number(f.stockMinimo) || 5;
    if (stock === 0) {
      itemsAgotados.push({
        _id: f._id,
        nombreComercial: f.nombreComercial,
        nombreGenerico: f.nombreGenerico,
        presentacion: f.presentacion,
        categoria: f.categoria,
        stockMinimo: stockMin
      });
    } else {
      itemsStockBajo.push({
        _id: f._id,
        nombreComercial: f.nombreComercial,
        nombreGenerico: f.nombreGenerico,
        presentacion: f.presentacion,
        stockActual: stock,
        stockMinimo: stockMin,
        categoria: f.categoria
      });
    }
  });

  // Consultar lotes solo de fármacos que tienen lotes registrados
  const farmacosConLotes = await Farmaco.find({
    activo: true,
    'lotes.0': { $exists: true }
  }).select('nombreComercial nombreGenerico presentacion lotes').lean();

  const lotesVencidos = [];
  const lotesProximos30 = [];
  const lotesProximos60 = [];
  const lotesProximos90 = [];

  farmacosConLotes.forEach(f => {
    if (f.lotes && f.lotes.length > 0) {
      f.lotes.forEach(lote => {
        if (lote.activo === false || lote.cantidad <= 0) return;
        const caducidad = new Date(lote.fechaCaducidad);
        const diasRestantes = Math.ceil((caducidad - hoy) / (1000 * 60 * 60 * 24));

        const infoLote = {
          farmacoId: f._id,
          nombreComercial: f.nombreComercial,
          nombreGenerico: f.nombreGenerico,
          presentacion: f.presentacion,
          loteId: lote._id,
          numeroLote: lote.numeroLote,
          fechaCaducidad: lote.fechaCaducidad,
          cantidad: lote.cantidad,
          diasRestantes
        };

        if (caducidad < hoy) {
          lotesVencidos.push(infoLote);
        } else if (caducidad <= en30Dias) {
          lotesProximos30.push(infoLote);
        } else if (caducidad <= en60Dias) {
          lotesProximos60.push(infoLote);
        } else if (caducidad <= en90Dias) {
          lotesProximos90.push(infoLote);
        }
      });
    }
  });

  res.status(200).json({
    status: 'success',
    data: {
      totalFarmacos,
      valorInventarioCosto: Math.round(valorInventarioCosto * 100) / 100,
      valorInventarioVenta: Math.round(valorInventarioVenta * 100) / 100,
      conteoStockBajo: itemsStockBajo.length,
      conteoAgotados: itemsAgotados.length,
      itemsStockBajo,
      itemsAgotados,
      alertasCaducidad: {
        totalAlertas: lotesVencidos.length + lotesProximos30.length + lotesProximos60.length + lotesProximos90.length,
        vencidos: lotesVencidos,
        proximos30Dias: lotesProximos30,
        proximos60Dias: lotesProximos60,
        proximos90Dias: lotesProximos90
      }
    }
  });
});

// ➕ 3. Crear Fármaco
exports.crearFarmaco = catchAsync(async (req, res, next) => {
  const { error } = crearFarmacoSchema.validate(req.body);
  if (error) return next(new AppError(error.details[0].message, 400));

  const nuevoFarmaco = await Farmaco.create(req.body);

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Nuevo fármaco añadido al catálogo: ${nuevoFarmaco.nombreComercial} (${nuevoFarmaco.presentacion})`,
    req,
    io: req.app.get('io')
  });

  res.status(201).json({ status: 'success', data: nuevoFarmaco });
});

// ✏️ 4. Actualizar Fármaco
exports.actualizarFarmaco = catchAsync(async (req, res, next) => {
  const farmaco = await Farmaco.findById(req.params.id);
  if (!farmaco) return next(new AppError('Fármaco no encontrado', 404));

  Object.assign(farmaco, req.body);
  await farmaco.save();

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Fármaco actualizado: ${farmaco.nombreComercial}`,
    req,
    io: req.app.get('io')
  });

  res.status(200).json({ status: 'success', data: farmaco });
});

// 🗑️ 5. Eliminar Fármaco
exports.eliminarFarmaco = catchAsync(async (req, res, next) => {
  const farmaco = await Farmaco.findByIdAndDelete(req.params.id);
  if (!farmaco) return next(new AppError('Fármaco no encontrado', 404));

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Fármaco eliminado del catálogo: ${farmaco.nombreComercial}`,
    req,
    io: req.app.get('io')
  });

  res.status(204).json({ status: 'success', data: null });
});

// 📦 6. Registrar Nuevo Lote (Entrada de Inventario)
exports.registrarLote = catchAsync(async (req, res, next) => {
  const { error } = registrarLoteSchema.validate(req.body);
  if (error) return next(new AppError(error.details[0].message, 400));

  const { numeroLote, fechaCaducidad, cantidad, precioCompra } = req.body;
  const farmaco = await Farmaco.findById(req.params.id);
  if (!farmaco) return next(new AppError('Fármaco no encontrado', 404));

  // Verificar si ya existe el número de lote para sumar cantidad
  const loteExistente = (farmaco.lotes || []).find(l => l.numeroLote.toLowerCase() === numeroLote.trim().toLowerCase());

  if (loteExistente) {
    loteExistente.cantidad += Number(cantidad);
    loteExistente.fechaCaducidad = new Date(fechaCaducidad);
    if (precioCompra) loteExistente.precioCompra = Number(precioCompra);
  } else {
    farmaco.lotes.push({
      numeroLote: numeroLote.trim(),
      fechaCaducidad: new Date(fechaCaducidad),
      cantidad: Number(cantidad),
      precioCompra: Number(precioCompra) || 0,
      fechaIngreso: new Date()
    });
  }

  // Actualizar precio de costo si se especificó
  if (precioCompra && Number(precioCompra) > 0) {
    farmaco.precioCosto = Number(precioCompra);
  }

  const stockAntes = farmaco.stockActual || 0;
  await farmaco.save();
  const stockDespues = farmaco.stockActual;

  // 📝 Registrar en Kardex
  try {
    await MovimientoInventario.create({
      farmaco: farmaco._id,
      tipo: 'ENTRADA_COMPRA',
      cantidad: Number(cantidad),
      stockAnterior: stockAntes,
      stockPosterior: stockDespues,
      numeroLote: numeroLote.trim(),
      fechaCaducidad: new Date(fechaCaducidad),
      motivo: `Ingreso de lote ${numeroLote.trim()} (+${cantidad} uds)`,
      usuario: req.user?.id || req.user?._id || null,
      usuarioNombre: req.user?.nickname || req.user?.nombre || 'Personal de Farmacia'
    });
  } catch (errMov) {
    console.error('⚠️ Error registrando movimiento en Kardex:', errMov.message);
  }

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Lote ingresado [${numeroLote}] (+${cantidad} uds) para ${farmaco.nombreComercial}`,
    req,
    io: req.app.get('io')
  });

  res.status(201).json({
    status: 'success',
    message: `Lote ${numeroLote} registrado exitosamente (+${cantidad} uds).`,
    data: farmaco
  });
});

// ⚙️ 7. Ajustar Stock Manualmente o por Merma
exports.ajustarStock = catchAsync(async (req, res, next) => {
  const { error } = ajustarStockSchema.validate(req.body);
  if (error) return next(new AppError(error.details[0].message, 400));

  const { tipoMovimiento, cantidad, motivo, numeroLote } = req.body;
  const farmaco = await Farmaco.findById(req.params.id);
  if (!farmaco) return next(new AppError('Fármaco no encontrado', 404));

  const cant = Number(cantidad);

  if (tipoMovimiento === 'entrada') {
    if (numeroLote) {
      const lote = (farmaco.lotes || []).find(l => l.numeroLote === numeroLote);
      if (lote) lote.cantidad += cant;
    } else {
      farmaco.stockActual += cant;
    }
  } else if (tipoMovimiento === 'salida' || tipoMovimiento === 'merma' || tipoMovimiento === 'ajuste_inventario') {
    if (numeroLote) {
      const lote = (farmaco.lotes || []).find(l => l.numeroLote === numeroLote);
      if (!lote || lote.cantidad < cant) {
        return next(new AppError(`El lote ${numeroLote} no tiene suficiente stock disponible.`, 400));
      }
      lote.cantidad -= cant;
    } else {
      if (farmaco.stockActual < cant) {
        return next(new AppError(`Stock insuficiente para realizar la salida. Disponible: ${farmaco.stockActual}`, 400));
      }
      // Si tiene lotes, descontar usando método FEFO (el que vence primero se descuenta primero)
      if (farmaco.lotes && farmaco.lotes.length > 0) {
        let restanteADescontar = cant;
        // Ordenar lotes por fecha de caducidad ascendente
        farmaco.lotes.sort((a, b) => new Date(a.fechaCaducidad) - new Date(b.fechaCaducidad));

        for (const lote of farmaco.lotes) {
          if (restanteADescontar <= 0) break;
          if (lote.cantidad > 0) {
            const tomar = Math.min(lote.cantidad, restanteADescontar);
            lote.cantidad -= tomar;
            restanteADescontar -= tomar;
          }
        }
      } else {
        farmaco.stockActual -= cant;
      }
    }
  }

  const stockAntes = farmaco.stockActual || 0;
  await farmaco.save();
  const stockDespues = farmaco.stockActual;

  // 📝 Registrar en Kardex
  try {
    const tipoMovKardex = tipoMovimiento === 'entrada' 
      ? 'ENTRADA_COMPRA' 
      : tipoMovimiento === 'merma' 
        ? 'MERMA_CADUCIDAD' 
        : 'AJUSTE_MANUAL';

    await MovimientoInventario.create({
      farmaco: farmaco._id,
      tipo: tipoMovKardex,
      cantidad: tipoMovimiento === 'entrada' ? cant : -cant,
      stockAnterior: stockAntes,
      stockPosterior: stockDespues,
      numeroLote: numeroLote || 'General',
      motivo: motivo || `Ajuste manual de stock (${tipoMovimiento})`,
      usuario: req.user?.id || req.user?._id || null,
      usuarioNombre: req.user?.nickname || req.user?.nombre || 'Personal de Farmacia'
    });
  } catch (errMov) {
    console.error('⚠️ Error registrando ajuste en Kardex:', errMov.message);
  }

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Ajuste de Stock (${tipoMovimiento} de ${cant} uds) en ${farmaco.nombreComercial}. Motivo: ${motivo}`,
    req,
    io: req.app.get('io')
  });

  res.status(200).json({
    status: 'success',
    message: `Ajuste de inventario aplicado correctamente.`,
    data: farmaco
  });
});

// 🤖 8. Sincronización Global con Gemini IA (Centro de Inteligencia Farmacéutica)
exports.syncFarmacosIA = catchAsync(async (req, res, next) => {
  const geminiService = require('../services/geminiService');
  const { accion } = req.body || {}; // 'enriquecer' | 'reabastecimiento' | 'nuevos'

  if (accion === 'enriquecer') {
    // Buscar hasta 15 fármacos que no tengan descripción o con contraindicaciones vacías
    const farmacosIncompletos = await Farmaco.find({
      activo: true,
      $or: [
        { descripcion: { $in: ['', null] } },
        { contraindicaciones: { $size: 0 } },
        { fraccionControl: 'libre_venta', requiereReceta: true }
      ]
    }).limit(15).lean();

    if (farmacosIncompletos.length === 0) {
      return res.status(200).json({
        status: 'success',
        tipo: 'enriquecer',
        message: '¡Excelente! Todas las fichas de tu catálogo ya cuentan con información clínica completa.',
        actualizados: 0
      });
    }

    const { farmacosEnriquecidos, isFallback } = await geminiService.auditarYEnriquecerCatalogo(farmacosIncompletos);

    let actualizados = 0;
    for (const item of farmacosEnriquecidos) {
      if (item._id) {
        await Farmaco.findByIdAndUpdate(item._id, {
          $set: {
            descripcion: item.descripcion,
            sustanciaActiva: item.sustanciaActiva,
            contraindicaciones: item.contraindicaciones || [],
            indicacionesIA: item.indicacionesIA || '',
            fraccionControl: item.fraccionControl || 'libre_venta',
            requiereReceta: item.requiereReceta !== undefined ? item.requiereReceta : false
          }
        });
        actualizados++;
      }
    }

    await logAction({
      userId: req.user?.id || null,
      nickname: req.user?.nickname || 'Sistema',
      action: `Auditoría y enriquecimiento clínico de ${actualizados} fármacos con IA`,
      req,
      io: req.app.get('io')
    });

    return res.status(200).json({
      status: 'success',
      tipo: 'enriquecer',
      results: actualizados,
      message: `Auditoría completada. Se enriquecieron las fichas de ${actualizados} medicamentos con contraindicaciones y fracciones COFEPRIS.`,
      isFallback
    });
  }

  if (accion === 'reabastecimiento') {
    // Obtener fármacos con stock <= stockMinimo o stock === 0
    const farmacosCriticos = await Farmaco.find({
      activo: true,
      $expr: { $lte: ['$stockActual', '$stockMinimo'] }
    }).sort({ stockActual: 1 }).limit(25).lean();

    const { reporte, isFallback } = await geminiService.predecirReabastecimiento(farmacosCriticos);

    await logAction({
      userId: req.user?.id || null,
      nickname: req.user?.nickname || 'Sistema',
      action: `Generación de predicción y orden de reabastecimiento con IA`,
      req,
      io: req.app.get('io')
    });

    return res.status(200).json({
      status: 'success',
      tipo: 'reabastecimiento',
      reporte,
      totalCriticos: farmacosCriticos.length,
      isFallback
    });
  }

  // Por defecto o accion === 'nuevos': sincronizar fármacos innovadores globales
  const { farmacos, isFallback } = await geminiService.sincronizarFarmacosGlobales();
  
  try {
    const creados = await Farmaco.insertMany(farmacos);

    await logAction({
      userId: req.user?.id || null,
      nickname: req.user?.nickname || 'Sistema',
      action: `Sincronización de ${creados.length} fármacos con IA Global`,
      req,
      io: req.app.get('io')
    });

    res.status(201).json({ 
      status: 'success', 
      tipo: 'nuevos',
      results: creados.length,
      message: 'Sincronización completada. Se han integrado nuevos fármacos globales.',
      data: creados,
      isFallback
    });
  } catch (dbError) {
    console.error("❌ Error de validación al insertar fármacos de la IA:", dbError.message);
    return next(new AppError('Los datos devueltos por la IA no pasaron la validación médica del sistema.', 400));
  }
});

// 💊 9. Dispensar / Surtir Receta con Algoritmo FEFO (First Expired, First Out)
exports.dispensarReceta = catchAsync(async (req, res, next) => {
  const { recetaId, medicamentosADispensar } = req.body;

  if (!recetaId) {
    return next(new AppError('Debes proporcionar el ID de la receta a dispensar.', 400));
  }

  const receta = await Receta.findById(recetaId).populate('paciente medico');
  if (!receta) {
    return next(new AppError('Receta no encontrada en el sistema.', 404));
  }

  if (receta.estadoDispensacion === 'surtida') {
    return next(new AppError('Esta receta ya fue surtida previamente en su totalidad.', 400));
  }

  const hoy = new Date();
  const detalleDispensacion = [];
  let medicamentosSurtidosCount = 0;
  const listaMedicamentos = receta.medicamentos || [];

  for (let idx = 0; idx < listaMedicamentos.length; idx++) {
    const medReceta = listaMedicamentos[idx];
    
    // Si el usuario especificó medicamentos a dispensar y este no está, omitir
    const configItem = Array.isArray(medicamentosADispensar) 
      ? medicamentosADispensar.find(m => m.medicamentoId === String(medReceta._id) || m.nombre?.toLowerCase() === medReceta.nombre?.toLowerCase())
      : null;

    if (Array.isArray(medicamentosADispensar) && !configItem) {
      continue;
    }

    const cantidadSolicitada = configItem?.cantidad && Number(configItem.cantidad) > 0 
      ? Number(configItem.cantidad) 
      : 1; // 1 empaque/unidad por defecto

    // 1. Buscar el fármaco en el inventario por claveInsumo o coincidencia de nombre
    let farmaco = null;
    if (medReceta.claveInsumo) {
      farmaco = await Farmaco.findOne({ claveInsumo: medReceta.claveInsumo, activo: true });
    }
    if (!farmaco) {
      farmaco = await Farmaco.findOne({
        $or: [
          { nombreComercial: new RegExp(`^${medReceta.nombre.trim()}$`, 'i') },
          { nombreGenerico: new RegExp(`^${medReceta.nombre.trim()}$`, 'i') },
          { nombreComercial: new RegExp(medReceta.nombre.trim(), 'i') },
          { nombreGenerico: new RegExp(medReceta.nombre.trim(), 'i') }
        ],
        activo: true
      });
    }

    if (!farmaco) {
      detalleDispensacion.push({
        medicamento: medReceta.nombre,
        exito: false,
        motivo: 'Fármaco no encontrado en el inventario activo de farmacia.'
      });
      continue;
    }

    if (farmaco.stockActual < cantidadSolicitada) {
      detalleDispensacion.push({
        medicamento: medReceta.nombre,
        farmacoId: farmaco._id,
        nombreComercial: farmaco.nombreComercial,
        exito: false,
        stockDisponible: farmaco.stockActual,
        cantidadRequerida: cantidadSolicitada,
        motivo: `Stock insuficiente en farmacia (Disponible: ${farmaco.stockActual}, Requerido: ${cantidadSolicitada}).`
      });
      continue;
    }

    const stockAntes = farmaco.stockActual;
    let restantePorDescontar = cantidadSolicitada;
    const lotesDescontados = [];

    // 2. Algoritmo FEFO: Filtrar lotes activos, no vencidos, ordenados ascendentemente por fechaCaducidad
    if (farmaco.lotes && farmaco.lotes.length > 0) {
      farmaco.lotes.sort((a, b) => new Date(a.fechaCaducidad) - new Date(b.fechaCaducidad));

      for (const lote of farmaco.lotes) {
        if (restantePorDescontar <= 0) break;
        if (lote.activo === false || lote.cantidad <= 0) continue;

        // Comprobar si está vencido
        const caducidadLote = new Date(lote.fechaCaducidad);
        if (caducidadLote < hoy) {
          console.warn(`⚠️ Lote ${lote.numeroLote} de ${farmaco.nombreComercial} vencido el ${lote.fechaCaducidad}. Omitido por seguridad sanitaria.`);
          continue;
        }

        const tomar = Math.min(lote.cantidad, restantePorDescontar);
        lote.cantidad -= tomar;
        restantePorDescontar -= tomar;

        lotesDescontados.push({
          numeroLote: lote.numeroLote,
          fechaCaducidad: lote.fechaCaducidad,
          cantidadDescontada: tomar
        });

        // Registrar en Kardex por lote
        try {
          await MovimientoInventario.create({
            farmaco: farmaco._id,
            tipo: 'DISPENSACION_RECETA',
            cantidad: -tomar,
            stockAnterior: stockAntes,
            stockPosterior: stockAntes - tomar,
            numeroLote: lote.numeroLote,
            fechaCaducidad: lote.fechaCaducidad,
            recetaId: receta._id,
            folioReceta: receta.hashValidacion || String(receta._id).slice(-8),
            motivo: `Surtido de receta médica [${receta.hashValidacion?.slice(0, 8) || 'Receta'}] a paciente: ${receta.paciente?.nombre || 'Paciente'}`,
            usuario: req.user?.id || req.user?._id || null,
            usuarioNombre: req.user?.nickname || req.user?.nombre || 'Farmacéutico'
          });
        } catch (kardexErr) {
          console.error("⚠️ Error en Kardex:", kardexErr.message);
        }
      }
    }

    // Si aún quedó remanente sin lote específico
    if (restantePorDescontar > 0) {
      farmaco.stockActual -= restantePorDescontar;
      try {
        await MovimientoInventario.create({
          farmaco: farmaco._id,
          tipo: 'DISPENSACION_RECETA',
          cantidad: -restantePorDescontar,
          stockAnterior: stockAntes,
          stockPosterior: farmaco.stockActual,
          numeroLote: 'Sin Lote Asignado',
          recetaId: receta._id,
          folioReceta: receta.hashValidacion || String(receta._id).slice(-8),
          motivo: `Surtido de receta médica a paciente: ${receta.paciente?.nombre || 'Paciente'}`,
          usuario: req.user?.id || req.user?._id || null,
          usuarioNombre: req.user?.nickname || req.user?.nombre || 'Farmacéutico'
        });
      } catch (kardexErr) {}
    }

    await farmaco.save();

    medReceta.surtido = true;
    medReceta.cantidadSurtida = cantidadSolicitada;
    medicamentosSurtidosCount++;

    detalleDispensacion.push({
      medicamento: medReceta.nombre,
      farmacoId: farmaco._id,
      nombreComercial: farmaco.nombreComercial,
      presentacion: farmaco.presentacion,
      cantidadSurtida: cantidadSolicitada,
      lotesDescontados,
      stockRestante: farmaco.stockActual,
      exito: true
    });
  }

  // Actualizar estado de la receta
  if (medicamentosSurtidosCount === listaMedicamentos.length) {
    receta.estadoDispensacion = 'surtida';
  } else if (medicamentosSurtidosCount > 0) {
    receta.estadoDispensacion = 'parcial';
  }
  receta.fechaDispensacion = new Date();
  receta.dispensadoPor = req.user?.id || req.user?._id || null;
  await receta.save();

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Farmacia',
    action: `Receta dispensada [Folio: ${receta.hashValidacion || receta._id}]. Estado: ${receta.estadoDispensacion}. Medicamentos: ${medicamentosSurtidosCount}/${listaMedicamentos.length}`,
    req,
    io: req.app.get('io')
  });

  res.status(200).json({
    status: 'success',
    message: `Receta procesada con éxito. Estado final: ${receta.estadoDispensacion.toUpperCase()}`,
    data: {
      recetaId: receta._id,
      folio: receta.hashValidacion,
      paciente: receta.paciente ? `${receta.paciente.nombre} ${receta.paciente.apellidoPaterno || ''}` : 'Paciente',
      estadoDispensacion: receta.estadoDispensacion,
      fechaDispensacion: receta.fechaDispensacion,
      itemsProcesados: detalleDispensacion
    }
  });
});

// 📜 10. Consultar Kardex General de Movimientos
exports.obtenerKardex = catchAsync(async (req, res, next) => {
  const { farmacoId, tipo, fechaInicio, fechaFin, limit = 50, page = 1 } = req.query;
  const filtro = {};

  if (farmacoId) filtro.farmaco = farmacoId;
  if (tipo && tipo !== 'todos') filtro.tipo = tipo;

  if (fechaInicio || fechaFin) {
    filtro.createdAt = {};
    if (fechaInicio) filtro.createdAt.$gte = new Date(fechaInicio);
    if (fechaFin) {
      const fFin = new Date(fechaFin);
      fFin.setHours(23, 59, 59, 999);
      filtro.createdAt.$lte = fFin;
    }
  }

  const skip = (Number(page) - 1) * Number(limit);
  const [movimientos, total] = await Promise.all([
    MovimientoInventario.find(filtro)
      .populate('farmaco', 'nombreComercial nombreGenerico presentacion categoria codigoBarras')
      .populate('recetaId', 'hashValidacion fecha')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    MovimientoInventario.countDocuments(filtro)
  ]);

  res.status(200).json({
    status: 'success',
    results: movimientos.length,
    total,
    page: Number(page),
    totalPages: Math.ceil(total / Number(limit)) || 1,
    data: movimientos
  });
});

// 📜 11. Consultar Kardex Específico de un Fármaco
exports.obtenerKardexFarmaco = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const farmaco = await Farmaco.findById(id);
  if (!farmaco) return next(new AppError('Fármaco no encontrado', 404));

  const movimientos = await MovimientoInventario.find({ farmaco: id })
    .populate('recetaId', 'hashValidacion fecha')
    .sort({ createdAt: -1 })
    .limit(100);

  res.status(200).json({
    status: 'success',
    farmaco: {
      _id: farmaco._id,
      nombreComercial: farmaco.nombreComercial,
      nombreGenerico: farmaco.nombreGenerico,
      presentacion: farmaco.presentacion,
      stockActual: farmaco.stockActual
    },
    movimientos
  });
});

// 🔍 12. Búsqueda Clínica Inteligente y Semántica de Fármacos con Inventario en Vivo
exports.busquedaInteligente = catchAsync(async (req, res, next) => {
  const { q } = req.query;
  if (!q || q.trim().length === 0) {
    const topFarmacos = await Farmaco.find({ activo: true })
      .sort({ stockActual: -1, nombreComercial: 1 })
      .limit(10)
      .lean();
    return res.status(200).json({ status: 'success', data: topFarmacos });
  }

  const queryRaw = q.trim();
  const queryNormalizada = queryRaw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  // Mapa Clínico: Síntomas y Necesidades a Fármacos Genéricos Clave
  const SINTOMAS_MAP = {
    'acidez': ['omeprazol', 'pantoprazol', 'ranitidina', 'famotidina', 'almagato', 'magaldrato'],
    'gastritis': ['omeprazol', 'pantoprazol', 'sucralfato', 'famotidina', 'almagato'],
    'reflujo': ['omeprazol', 'pantoprazol', 'esomeprazol', 'metoclopramida'],
    'cabeza': ['paracetamol', 'ibuprofeno', 'aspirina', 'naproxeno', 'ketorolaco'],
    'cefalea': ['paracetamol', 'ibuprofeno', 'aspirina', 'naproxeno', 'sumatriptan'],
    'migrana': ['sumatriptan', 'ibuprofeno', 'ergotamina', 'paracetamol', 'naproxeno'],
    'fiebre': ['paracetamol', 'ibuprofeno', 'metamizol', 'aspirina'],
    'dolor': ['paracetamol', 'ibuprofeno', 'ketorolaco', 'diclofenaco', 'tramadol', 'naproxeno', 'meloxicam'],
    'muscular': ['ibuprofeno', 'metocarbamol', 'diclofenaco', 'clorzoxazona'],
    'inflamacion': ['ibuprofeno', 'diclofenaco', 'naproxeno', 'ketorolaco', 'dexametasona', 'prednisona'],
    'tos': ['dextrometorfano', 'ambroxol', 'guaifenesina', 'codeina', 'benzonatato'],
    'gripe': ['antiflu', 'paracetamol', 'clorfenamina', 'amantadina', 'loratadina'],
    'resfriado': ['paracetamol', 'clorfenamina', 'antiflu', 'loratadina'],
    'alergia': ['loratadina', 'cetirizina', 'clorfenamina', 'desloratadina', 'fexofenadina'],
    'vomito': ['metoclopramida', 'ondansetron', 'dimenhidrinato'],
    'nausea': ['metoclopramida', 'ondansetron', 'dimenhidrinato'],
    'diarrea': ['loperamida', 'subsalicilato', 'caolin', 'electrolitos', 'probioticos'],
    'infeccion': ['amoxicilina', 'ampicilina', 'cefalexina', 'ceftriaxona', 'ciprofloxacino', 'azitromicina'],
    'garganta': ['amoxicilina', 'azitromicina', 'ibuprofeno', 'bencidamina', 'clorhexidina'],
    'orina': ['nitrofurantoina', 'ciprofloxacino', 'fosfomicina', 'trimetoprim'],
    'vias urinarias': ['nitrofurantoina', 'ciprofloxacino', 'fosfomicina', 'trimetoprim'],
    'presion': ['losartan', 'captopril', 'enalapril', 'amlodipino', 'telmisartan', 'hidroclorotiazida'],
    'hipertension': ['losartan', 'captopril', 'enalapril', 'amlodipino', 'telmisartan'],
    'diabetes': ['metformina', 'glibenclamida', 'insulina', 'sitagliptina', 'dapagliflozina'],
    'glucosa': ['metformina', 'glibenclamida', 'insulina', 'sitagliptina'],
    'ansiedad': ['clonazepam', 'diazepam', 'alprazolam', 'sertralina'],
    'insomnio': ['zolpidem', 'melatonina', 'clonazepam']
  };

  const farmacosSugeridosPorSintoma = [];
  for (const [sintoma, farmacos] of Object.entries(SINTOMAS_MAP)) {
    if (queryNormalizada.includes(sintoma)) {
      farmacosSugeridosPorSintoma.push(...farmacos);
    }
  }

  const tokens = queryNormalizada.split(/\s+/).filter(t => t.length > 1);

  const orConditions = [
    { nombreComercial: new RegExp(queryRaw, 'i') },
    { nombreGenerico: new RegExp(queryRaw, 'i') },
    { sustanciaActiva: new RegExp(queryRaw, 'i') },
    { claveInsumo: new RegExp(queryRaw, 'i') },
    { categoria: new RegExp(queryRaw, 'i') },
    { presentacion: new RegExp(queryRaw, 'i') },
    { indicacionesIA: new RegExp(queryRaw, 'i') }
  ];

  tokens.forEach(tok => {
    orConditions.push({ nombreComercial: new RegExp(tok, 'i') });
    orConditions.push({ nombreGenerico: new RegExp(tok, 'i') });
    orConditions.push({ sustanciaActiva: new RegExp(tok, 'i') });
  });

  if (farmacosSugeridosPorSintoma.length > 0) {
    farmacosSugeridosPorSintoma.forEach(gen => {
      orConditions.push({ nombreGenerico: new RegExp(gen, 'i') });
      orConditions.push({ sustanciaActiva: new RegExp(gen, 'i') });
    });
  }

  const queryMongo = {
    activo: true,
    $or: orConditions
  };

  let farmacosEncontrados = await Farmaco.find(queryMongo).lean();

  // Búsqueda semántica de contingencia con Gemini si el texto no arrojó resultados directos
  if (farmacosEncontrados.length === 0 && queryRaw.length > 3) {
    try {
      const geminiService = require('../services/geminiService');
      const todosFarmacos = await Farmaco.find({ activo: true })
        .select('nombreComercial nombreGenerico presentacion sustanciaActiva stockActual')
        .limit(60)
        .lean();
      
      if (todosFarmacos.length > 0) {
        const prompt = `
          Un médico busca fármaco para la indicación clínica o síntoma: "${queryRaw}".
          Del siguiente catálogo de la clínica, selecciona hasta 4 fármacos más indicados:
          ${todosFarmacos.map(f => `- ID: ${f._id} | ${f.nombreComercial} (${f.nombreGenerico}): ${f.presentacion}`).join('\n')}
          
          Retorna JSON estricto con: {"ids": ["id1", "id2"]}
        `;
        const resIA = await geminiService._safeGenerateJSON(prompt, { ids: [] });
        if (resIA?.data?.ids?.length > 0) {
          const idsSugeridos = resIA.data.ids;
          farmacosEncontrados = await Farmaco.find({ _id: { $in: idsSugeridos }, activo: true }).lean();
        }
      }
    } catch (e) {
      console.warn("Falla en búsqueda semántica IA de fármacos:", e.message);
    }
  }

  // Ordenar: primero aquellos con existencia real en farmacia
  farmacosEncontrados.sort((a, b) => {
    const aStock = (a.stockActual || 0) > 0 ? 1 : 0;
    const bStock = (b.stockActual || 0) > 0 ? 1 : 0;
    if (aStock !== bStock) return bStock - aStock;
    return a.nombreComercial.localeCompare(b.nombreComercial);
  });

  const resultadosFinales = farmacosEncontrados.slice(0, 15).map(f => ({
    _id: f._id,
    nombreComercial: f.nombreComercial,
    nombreGenerico: f.nombreGenerico,
    sustanciaActiva: f.sustanciaActiva || f.nombreGenerico,
    presentacion: f.presentacion,
    concentracion: f.concentracion,
    stockActual: f.stockActual || 0,
    precioVenta: f.precioVenta || 0,
    fraccionControl: f.fraccionControl || 'libre_venta',
    categoria: f.categoria,
    disponibleEnFarmacia: (f.stockActual || 0) > 0
  }));

  res.status(200).json({
    status: 'success',
    results: resultadosFinales.length,
    data: resultadosFinales
  });
});

// 📍 13. Localizador Externo de Medicamentos (Farmacias Comerciales & Deep Links)
exports.localizarFarmacoExterno = catchAsync(async (req, res, next) => {
  const geminiService = require('../services/geminiService');
  const { id, nombre, sustancia } = req.query;

  let nombreFinal = (nombre || '').trim();
  let sustanciaFinal = (sustancia || '').trim();

  if (id) {
    const f = await Farmaco.findById(id);
    if (f) {
      nombreFinal = nombreFinal || f.nombreComercial || f.nombreGenerico;
      sustanciaFinal = sustanciaFinal || f.sustanciaActiva || f.nombreGenerico;
    }
  }

  if (!nombreFinal) {
    return next(new AppError('Debes indicar el nombre o ID del fármaco a localizar.', 400));
  }

  const { analisis, isFallback } = await geminiService.analizarDisponibilidadYMercado(
    nombreFinal,
    sustanciaFinal
  );

  // Enlaces directos a buscadores de farmacias líderes en México
  const qComercial = encodeURIComponent(nombreFinal);
  const qGenerico = encodeURIComponent(sustanciaFinal || analisis?.principioActivo || nombreFinal);

  const deepLinks = [
    {
      id: "fahorro",
      cadena: "Farmacias del Ahorro",
      color: "bg-blue-600 hover:bg-blue-700 text-white",
      badge: "Envío a Domicilio",
      url: `https://www.fahorro.com/catalogsearch/result/?q=${qComercial}`,
      descripcion: "Consulta de stock en tiempo real y entrega local"
    },
    {
      id: "sanpablo",
      cadena: "Farmacias San Pablo",
      color: "bg-emerald-600 hover:bg-emerald-700 text-white",
      badge: "Patentes & Especialidad",
      url: `https://www.farmaciasanpablo.com.mx/search?text=${qComercial}`,
      descripcion: "Catálogo amplio de medicamentos de marca y alta especialidad"
    },
    {
      id: "similares",
      cadena: "Farmacias Similares",
      color: "bg-indigo-600 hover:bg-indigo-700 text-white",
      badge: "Máximo Ahorro Genérico",
      url: `https://farmaciasdesimilares.com/#!/busqueda?q=${qGenerico}`,
      descripcion: "Genérico Intercambiable (GI) al menor costo"
    },
    {
      id: "guadalajara",
      cadena: "Farmacias Guadalajara",
      color: "bg-cyan-700 hover:bg-cyan-800 text-white",
      badge: "Servicio 24 Horas",
      url: `https://www.farmaciasguadalajara.com/es/farmaciasguadalajara/search?searchTerm=${qComercial}`,
      descripcion: "Sucursales de guardia y droguería general"
    },
    {
      id: "gmaps",
      cadena: "Google Maps (Farmacias Cercanas)",
      color: "bg-rose-600 hover:bg-rose-700 text-white",
      badge: "Ruta & Sucursal Abierta",
      url: `https://www.google.com/maps/search/farmacias+abiertas+cerca+de+mi+con+${qComercial}`,
      descripcion: "Ubicación en mapa y horarios de atención hoy"
    }
  ];

  // Texto optimizado para compartir con el paciente por WhatsApp
  const textoWhatsApp = `Hola, te compartimos opciones para adquirir tu medicamento *${nombreFinal}*:\n\n` +
    `• *Principio Activo:* ${analisis?.principioActivo || sustanciaFinal || nombreFinal}\n` +
    `• *Opción Comercial:* ${analisis?.marcaLiderPatente?.nombre || nombreFinal} (${analisis?.marcaLiderPatente?.precioAproximadoMXN || 'Precio habitual'})\n` +
    `• *Opción Genérica Económica:* ${analisis?.opcionGenericaEconomica?.nombre || 'Genérico Intercambiable'} (${analisis?.opcionGenericaEconomica?.precioAproximadoMXN || 'Económico'})\n\n` +
    `📍 *Farmacias del Ahorro:* https://www.fahorro.com/catalogsearch/result/?q=${qComercial}\n` +
    `📍 *Farmacias San Pablo:* https://www.farmaciasanpablo.com.mx/search?text=${qComercial}\n` +
    `📍 *Farmacias Cercanas en Mapa:* https://www.google.com/maps/search/farmacias+abiertas+cerca+de+mi+con+${qComercial}\n\n` +
    `💡 _Recuerda presentar tu receta médica oficial al momento de adquirirlo._`;

  res.status(200).json({
    status: 'success',
    data: {
      nombreConsultado: nombreFinal,
      sustanciaActiva: sustanciaFinal,
      analisis,
      deepLinks,
      textoWhatsApp,
      isFallback
    }
  });
});


