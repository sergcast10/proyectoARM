const Resultado = require('../models/resultado');
const Orden = require('../models/ordenes');
const ProcesoMaquina = require('../models/procesoMaquina');
const labExtractor = require('../utils/labExtractor');
const hl7Parser = require('../utils/hl7Parser');
const { generarResultadoPDF } = require('../utils/generarResultadoPDF');
const logAction = require('../utils/logAction');

class ResultadoController {
  
  // Endpoint para que el middleware/máquina envíe datos
  async recibirResultadoMaquina(req, res) {
    const { folioOrden, idMaquina, resultados, rawOutput, pacienteNombre } = req.body;

    if (!folioOrden || (!resultados && !rawOutput)) {
      return res.status(400).json({ error: 'Folio de orden y resultados (o rawOutput) son requeridos' });
    }

    try {
      // 0. Intentar buscar el nombre del paciente si no viene en el body pero tenemos el folio
      let nombreFinal = pacienteNombre;
      if (!nombreFinal && folioOrden) {
        const orden = await Orden.findOne({ folio: folioOrden });
        if (orden) nombreFinal = orden.pacienteNombre;
      }

      // 1. If results are missing but rawOutput is present, try to extract automatically
      let finalResultados = resultados;
      if (!resultados && rawOutput) {
        finalResultados = labExtractor.extractFromText(rawOutput);
      }

      if (!finalResultados) {
        return res.status(400).json({ error: 'No se pudieron extraer resultados ni se enviaron estructurados' });
      }

      // 1.5 Evaluar Valores Pánicos (Críticos)
      let tieneValoresPanicos = false;
      if (finalResultados && Array.isArray(finalResultados)) {
        finalResultados = finalResultados.map(res => {
          let esPanico = false;
          const valor = parseFloat(res.valor);
          const nombrePruebaLower = res.nombrePrueba ? String(res.nombrePrueba).toLowerCase() : '';
          
          if (!isNaN(valor)) {
            // Reglas duras de ejemplo para Valores Pánicos
            if (res.codigoPrueba === 'GLU' || nombrePruebaLower.includes('glucosa')) {
              if (valor < 50 || valor > 400) esPanico = true;
            }
            if (res.codigoPrueba === 'HB' || res.codigoPrueba === 'HGB' || nombrePruebaLower.includes('hemoglobina')) {
              if (valor < 7.0 || valor > 20.0) esPanico = true;
            }
          }

          if (esPanico) {
            tieneValoresPanicos = true;
            res.flag = 'PANIC'; // Marcar el flag específico
          }
          return res;
        });
      }

      // 2. Guardar el resultado en la base de datos
      const estadoInicial = tieneValoresPanicos ? 'ALERTA_CRITICA' : 'PENDIENTE_VALIDACION';

      const nuevoResultado = new Resultado({
        folioOrden,
        idMaquina,
        paciente: nombreFinal,
        resultados: finalResultados,
        rawOutput,
        estado: estadoInicial
      });

      await nuevoResultado.save();
      
      // 2.a Sincronizar estado en la Orden correspondiente
      try {
        const ordenActualizada = await Orden.findOneAndUpdate(
          { folio: folioOrden },
          { 
            estado: 'resultados_listos', 
            resultadoId: nuevoResultado._id,
            ...(nombreFinal ? { 'paciente.nombre': nombreFinal } : {})
          },
          { new: true }
        );
        if (ordenActualizada && req.app.get('io')) {
          req.app.get('io').emit('orden:actualizada', ordenActualizada);
        }
      } catch (errOrden) {
        console.warn('⚠️ No se pudo sincronizar Orden con resultado:', errOrden.message);
      }

      // 2.b Marcar proceso como completado si existe (coincidencia flexible por folio)
      const procesoUpdated = await ProcesoMaquina.findOneAndUpdate(
        { folioOrden, estado: { $ne: 'COMPLETADO' } },
        { estado: 'COMPLETADO', progreso: 100 },
        { sort: { createdAt: -1 }, new: true }
      );

      // 2. Emitir notificación por Socket.io
      const io = req.app.get('io');
      if (io) {
        io.emit('laboratorio:nuevo_resultado', {
          folioOrden,
          paciente: nombreFinal,
          idMaquina,
          timestamp: new Date().toISOString(),
          resultado: nuevoResultado // Enviar el objeto completo para actualización inmediata
        });

        if (procesoUpdated) {
          io.emit('laboratorio:proceso_update', procesoUpdated);
        }

        io.emit('notification', {
          type: tieneValoresPanicos ? 'error' : 'success',
          message: tieneValoresPanicos 
            ? `¡ALERTA CRÍTICA! Se detectaron valores de riesgo vital en la máquina ${idMaquina} para el paciente ${nombreFinal || folioOrden}.`
            : `El proceso de la máquina ${idMaquina} para el paciente ${nombreFinal || folioOrden} ha terminado exitosamente.`,
          nickname: 'Laboratorio'
        });
      }

      res.status(201).json({ 
        message: 'Resultado recibido y registrado',
        id: nuevoResultado._id 
      });

    } catch (error) {
      console.error('Error al recibir resultado de máquina:', error);
      res.status(500).json({ error: 'Error interno al procesar el resultado' });
    }
  }

  // Nuevo endpoint para procesar archivos HL7 XML
  async importarHL7(req, res) {
    const { xml } = req.body;
    if (!xml) return res.status(400).json({ error: 'Documento XML HL7 es requerido' });

    try {
      const parsedData = await hl7Parser.parse(xml);
      
      // Intentar enriquecer nombre del paciente si existe la orden
      if (parsedData.folioOrden) {
        const orden = await Orden.findOne({ folio: parsedData.folioOrden });
        if (orden) parsedData.paciente = orden.pacienteNombre;

        // Actualizar proceso activo si existía
        await ProcesoMaquina.findOneAndUpdate(
          { folioOrden: parsedData.folioOrden, estado: { $ne: 'COMPLETADO' } },
          { estado: 'COMPLETADO', progreso: 100 },
          { sort: { createdAt: -1 } }
        );
      }

      const nuevoResultado = new Resultado({
        ...parsedData,
        estado: 'PENDIENTE_VALIDACION'
      });

      await nuevoResultado.save();

      // Sincronizar con la Orden
      if (parsedData.folioOrden) {
        try {
          const ordenActualizada = await Orden.findOneAndUpdate(
            { folio: parsedData.folioOrden },
            { 
              estado: 'resultados_listos',
              resultadoId: nuevoResultado._id,
              ...(parsedData.paciente ? { 'paciente.nombre': parsedData.paciente } : {})
            },
            { new: true }
          );
          if (ordenActualizada && req.app.get('io')) {
            req.app.get('io').emit('orden:actualizada', ordenActualizada);
          }
        } catch (errOrden) {
          console.warn('⚠️ Error sincronizando Orden con HL7:', errOrden.message);
        }
      }

      const io = req.app.get('io');
      if (io) {
        io.emit('laboratorio:nuevo_resultado', {
          ...parsedData,
          timestamp: new Date().toISOString(),
          resultado: nuevoResultado
        });
      }

      res.status(201).json({
        success: true,
        message: 'HL7 procesado exitosamente',
        data: nuevoResultado
      });

    } catch (error) {
      console.error('Error al importar HL7:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Consultar lista de trabajo (worklist) para equipos físicos o middleware
  async obtenerWorklist(req, res) {
    const { folioOrden, idMaquina } = req.query;
    try {
      let filtro = { estado: { $ne: 'COMPLETADO' } };
      if (folioOrden) filtro.folioOrden = new RegExp(folioOrden, 'i');
      if (idMaquina) filtro.idMaquina = new RegExp(idMaquina, 'i');

      const procesos = await ProcesoMaquina.find(filtro).sort({ createdAt: -1 }).limit(20);
      res.json(procesos);
    } catch (error) {
      console.error('Error al consultar worklist:', error);
      res.status(500).json({ error: 'Error al consultar worklist de máquinas' });
    }
  }

  // Listar resultados para el dashboard de validación
  async listarResultados(req, res) {
    try {
      const { estado, folio } = req.query;
      let filtro = {};
      
      if (estado) filtro.estado = estado;
      if (folio) filtro.folioOrden = new RegExp(folio, 'i');

      const resultados = await Resultado.find(filtro)
        .sort({ createdAt: -1 })
        .limit(50);
        
      res.json(resultados);
    } catch (error) {
      res.status(500).json({ error: 'Error al listar resultados' });
    }
  }

  // Validar un resultado (el químico lo aprueba)
  async validarResultado(req, res) {
    const { id } = req.params;
    // El id del usuario viene del middleware de auth (validar.js)
    const userId = req.user?.id || req.body.userId;

    try {
      const resultado = await Resultado.findByIdAndUpdate(
        id,
        { 
          estado: 'VALIDADO',
          validadoPor: userId,
          fechaValidacion: new Date()
        },
        { new: true }
      );

      if (!resultado) {
        return res.status(404).json({ error: 'Resultado no encontrado' });
      }

      // Sincronizar estado de la Orden a 'validada'
      if (resultado.folioOrden) {
        try {
          const ordenActualizada = await Orden.findOneAndUpdate(
            { folio: resultado.folioOrden },
            { estado: 'validada', resultadoId: resultado._id },
            { new: true }
          );
          if (ordenActualizada && req.app.get('io')) {
            req.app.get('io').emit('orden:actualizada', ordenActualizada);
          }
        } catch (errOrden) {
          console.warn('⚠️ Error actualizando estado de la orden a validada:', errOrden.message);
        }
      }

      // 📱 Notificar automáticamente al WhatsApp del paciente
      const whatsappService = require('../services/whatsappService');
      whatsappService.notificarResultadoValidado(resultado, req.tenantId || resultado.tenantId).catch(err => {
        console.error('Error notificando resultado validado por WhatsApp:', err.message);
      });

      await logAction({
        userId: userId || null,
        nickname: req.user?.nickname || 'Químico Responsable',
        action: `Estudio de laboratorio validado y firmado para la orden ${resultado.folioOrden || resultado._id}`,
        req,
        io: req.app?.get('io')
      });

      res.json({ 
        success: true,
        message: 'Resultado validado correctamente', 
        resultado 
      });
    } catch (error) {
      console.error('Error al validar resultado:', error);
      res.status(500).json({ 
        error: 'Error al validar el resultado',
        details: error.message 
      });
    }
  }

  // Nuevo endpoint para extracción manual de texto pegado
  async extraerDeTexto(req, res) {
    const { texto } = req.body;
    if (!texto) return res.status(400).json({ error: 'Texto requerido' });

    try {
      const resultados = labExtractor.extractFromText(texto);
      res.json({
        success: true,
        count: resultados.length,
        resultados
      });
    } catch (error) {
      res.status(500).json({ error: 'Error al extraer datos' });
    }
  }

  // Obtener historial de resultados de un paciente
  async listarHistorialPaciente(req, res) {
    const { paciente } = req.params;
    try {
      // Buscar por nombre de paciente (insensible a mayúsculas/minúsculas)
      const resultados = await Resultado.find({ 
        paciente: new RegExp(paciente, 'i') 
      }).sort({ createdAt: -1 });
      
      res.json(resultados);
    } catch (error) {
      res.status(500).json({ error: 'Error al listar historial del paciente' });
    }
  }

  // Obtener resumen de portafolios (lista agrupada de pacientes con resultados)
  async getResumenPortafolio(req, res) {
    try {
      const resumenRaw = await Resultado.aggregate([
        { 
          $match: { 
            paciente: { $exists: true, $ne: null, $ne: '' } 
          } 
        },
        {
          $sort: { createdAt: -1 }
        },
        {
          $group: {
            _id: { $toLower: "$paciente" },
            pacienteOriginal: { $first: "$paciente" },
            totalEstudios: { $sum: 1 },
            ultimoEstudio: { $max: "$createdAt" }
          }
        },
        {
          $sort: { ultimoEstudio: -1 }
        }
      ]);

      const resumen = resumenRaw.map(r => ({
        paciente: String(r.pacienteOriginal || '').replace(/\s+undefined$/i, '').trim(),
        totalEstudios: r.totalEstudios,
        ultimoEstudio: r.ultimoEstudio
      }));

      res.json(resumen);
    } catch (error) {
      console.error('Error al generar resumen de portafolios:', error);
      res.status(500).json({ error: 'Error al generar resumen' });
    }
  }

  // Generar y descargar reporte PDF
  async descargarPDF(req, res) {
    const { id } = req.params;
    try {
      let resultado = await Resultado.findById(id);
      if (!resultado) {
        resultado = await Resultado.findOne({ folioOrden: id });
      }
      if (!resultado) {
        const Orden = require('../models/ordenes');
        const orden = await Orden.findById(id);
        if (orden) {
          resultado = await Resultado.findOne({ folioOrden: orden.folio });
          if (!resultado) {
            resultado = {
              folioOrden: orden.folio || `LAB-${String(orden._id).slice(-4)}`,
              paciente: typeof orden.paciente === 'string' ? orden.paciente : (orden.paciente?.nombre || 'Paciente General'),
              maquina: 'Analizador LIS',
              resultados: [
                { codigo: 'LAB', nombre: orden.servicio || 'Estudio de Laboratorio', valor: 'Muestra en Proceso', unidad: '', rangosReferencia: 'Normal', flag: 'N' }
              ],
              estado: 'PENDIENTE',
              createdAt: orden.createdAt || new Date()
            };
          }
        }
      }
      if (!resultado) return res.status(404).json({ error: 'Resultado u orden no encontrada' });

      const buffer = await generarResultadoPDF(resultado);
      
      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename=resultado_${resultado.folioOrden || 'estudio'}.pdf`,
        'Content-Length': buffer.length
      });
      
      res.send(buffer);
    } catch (error) {
      console.error('Error al generar PDF de resultado:', error);
      res.status(500).json({ error: 'Error al generar el PDF' });
    }
  }

  // Vista previa del PDF (Blob compatible)
  async vistaPreviaPDF(req, res) {
    const { id } = req.params;
    try {
      let resultado = await Resultado.findById(id);
      if (!resultado) {
        resultado = await Resultado.findOne({ folioOrden: id });
      }
      if (!resultado) {
        const Orden = require('../models/ordenes');
        const orden = await Orden.findById(id);
        if (orden) {
          resultado = await Resultado.findOne({ folioOrden: orden.folio });
        }
      }
      if (!resultado) return res.status(404).json({ error: 'Resultado no encontrado' });

      const buffer = await generarResultadoPDF(resultado);
      res.contentType("application/pdf");
      res.send(buffer);
    } catch (error) {
      res.status(500).json({ error: 'Error al generar vista previa' });
    }
  }

  // --- MÉTODOS DE MONITOREO DE PROCESOS ---

  // Iniciar un nuevo proceso de máquina
  async iniciarProceso(req, res) {
    const { idMaquina, paciente, folioOrden, analisis, parametrosSolicitados } = req.body;
    try {
      const isSimulacion = idMaquina.startsWith('SIM-') || idMaquina.startsWith('MÁQUINA-SIM-');
      
      // Calculate estimated time (e.g. 5 seconds per parameter for simulation)
      let tiempoEstimado = 0;
      if (parametrosSolicitados && parametrosSolicitados.length > 0) {
        tiempoEstimado = parametrosSolicitados.length * 5; 
      } else {
        tiempoEstimado = 15; // default 15 seconds
      }

      const nuevoProceso = new ProcesoMaquina({
        idMaquina,
        paciente,
        folioOrden,
        analisis,
        parametrosSolicitados,
        tiempoEstimado,
        estado: 'INICIADO',
        progreso: 0
      });
      await nuevoProceso.save();

      const io = req.app.get('io');
      if (io) io.emit('laboratorio:proceso_inicio', nuevoProceso);

      res.status(201).json(nuevoProceso);

      // --- SIMULACIÓN EN BACKEND ---
      // Si la máquina es una simulación o fue despachada manualmente, emulamos su trabajo
      if (isSimulacion) {
        let currentProgress = 0;
        const totalDurationMs = tiempoEstimado * 1000;
        const updateIntervalMs = 2000;
        const totalSteps = totalDurationMs / updateIntervalMs;
        const incrementPerStep = 100 / totalSteps;

        const interval = setInterval(async () => {
          currentProgress += incrementPerStep;
          if (currentProgress < 100) {
            const procesoUpdated = await ProcesoMaquina.findByIdAndUpdate(
              nuevoProceso._id,
              { progreso: Math.round(currentProgress), estado: 'ANALIZANDO' },
              { new: true }
            );
            if (io && procesoUpdated) io.emit('laboratorio:proceso_update', procesoUpdated);
          } else {
            clearInterval(interval);
            
            // Finalizar proceso al 100%
            const pFinal = await ProcesoMaquina.findByIdAndUpdate(
              nuevoProceso._id,
              { progreso: 100, estado: 'COMPLETADO' },
              { new: true }
            );
            if (io && pFinal) io.emit('laboratorio:proceso_update', pFinal);

            // Generar resultados simulados
            let mockResultados = [];
            
            if (parametrosSolicitados && parametrosSolicitados.length > 0) {
              mockResultados = parametrosSolicitados.map(test => {
                const randomVal = (Math.random() * (test.high * 1.5 - test.low * 0.8) + test.low * 0.8).toFixed(1);
                const flag = randomVal > test.high ? 'H' : randomVal < test.low ? 'L' : 'N';
                return {
                  codigoPrueba: test.codigo,
                  nombrePrueba: test.nombre,
                  valor: randomVal,
                  unidades: test.unidad,
                  rangoReferencia: `${test.low}-${test.high}`,
                  flag: flag
                };
              });
            } else {
              // Valores de fallback
              const testData = [
                { code: 'GLU', name: 'Glucosa', unit: 'mg/dL', low: 70, high: 100 },
                { code: 'COL', name: 'Colesterol', unit: 'mg/dL', low: 120, high: 200 },
                { code: 'HB', name: 'Hemoglobina', unit: 'g/dL', low: 12, high: 16 }
              ];
              mockResultados = testData.map(test => {
                const randomVal = (Math.random() * (test.high * 1.5 - test.low * 0.8) + test.low * 0.8).toFixed(1);
                const flag = randomVal > test.high ? 'H' : randomVal < test.low ? 'L' : 'N';
                return {
                  codigoPrueba: test.code,
                  nombrePrueba: test.name,
                  valor: randomVal,
                  unidades: test.unit,
                  rangoReferencia: `${test.low}-${test.high}`,
                  flag: flag
                };
              });
            }

            const mockXML = `
<ClinicalDocument xmlns="urn:hl7-org:v3">
  <recordTarget>
    <patientRole>
      <id extension="${folioOrden}" root="2.16.840.1.113883.19.5"/>
      <patient>
        <name>
          <given>${paciente}</given>
          <family></family>
        </name>
      </patient>
    </patientRole>
  </recordTarget>
  <component>
    <structuredBody>
      <section>
        ${mockResultados.map(res => `
        <entry>
          <observation>
            <code code="${res.codigoPrueba}" displayName="${res.nombrePrueba}"/>
            <value value="${res.valor}" unit="${res.unidades}"/>
            <interpretationCode code="${res.flag}"/>
            <referenceRange>
              <observationRange>
                <value>
                  <low value="${res.rangoReferencia.split('-')[0]}"/>
                  <high value="${res.rangoReferencia.split('-')[1]}"/>
                </value>
              </observationRange>
            </referenceRange>
          </observation>
        </entry>`).join('')}
      </section>
    </structuredBody>
  </component>
</ClinicalDocument>`.trim();

            try {
              const nuevoRes = new Resultado({
                folioOrden,
                idMaquina,
                paciente,
                resultados: mockResultados,
                rawOutput: mockXML,
                estado: 'PENDIENTE_VALIDACION'
              });
              await nuevoRes.save();
              
              if (io) {
                io.emit('laboratorio:nuevo_resultado', {
                  folioOrden,
                  paciente,
                  idMaquina,
                  timestamp: new Date().toISOString(),
                  resultado: nuevoRes
                });
                io.emit('notification', {
                  type: 'success',
                  message: `El proceso de la máquina ${idMaquina} para el paciente ${paciente || folioOrden} ha terminado exitosamente.`,
                  nickname: 'Laboratorio'
                });
              }
            } catch (err) {
              console.error('Error guardando resultados simulados del backend:', err);
            }
          }
        }, updateIntervalMs);
      }

    } catch (error) {
      console.error('Error al iniciar proceso:', error);
      res.status(500).json({ error: 'Error al iniciar proceso' });
    }
  }

  // Actualizar progreso de un proceso
  async actualizarProgreso(req, res) {
    const { id } = req.params;
    const { progreso, estado } = req.body;
    try {
      const proceso = await ProcesoMaquina.findByIdAndUpdate(
        id,
        { progreso, estado: estado || 'ANALIZANDO' },
        { new: true }
      );
      if (!proceso) return res.status(404).json({ error: 'Proceso no encontrado' });

      const io = req.app.get('io');
      if (io) io.emit('laboratorio:proceso_update', proceso);

      res.json(proceso);
    } catch (error) {
      res.status(500).json({ error: 'Error al actualizar progreso' });
    }
  }

  // Listar procesos activos
  async listarProcesosActivos(req, res) {
    try {
      // Mostrar procesos de las últimas 2 horas que no estén terminados o que se hayan terminado recientemente
      const haceDosHoras = new Date(Date.now() - 2 * 60 * 60 * 1000);
      const procesos = await ProcesoMaquina.find({
        $or: [
          { estado: { $in: ['INICIADO', 'ANALIZANDO'] } },
          { estado: 'COMPLETADO', updatedAt: { $gt: new Date(Date.now() - 30 * 1000) } } // Mostrar completados por 30 segundos
        ],
        createdAt: { $gt: haceDosHoras }
      }).sort({ updatedAt: -1 });
      
      res.json(procesos);
    } catch (error) {
      res.status(500).json({ error: 'Error al listar procesos activos' });
    }
  }

  // --- MÉTODOS DE DETECCIÓN DINÁMICA DE ANALIZADORES / HARDWARE LIS ---

  // Obtener equipos y analizadores detectados en tiempo real
  async obtenerEquiposDetectados(req, res) {
    try {
      const equipoDetectorService = require('../services/equipoDetectorService');
      const equipos = equipoDetectorService.obtenerEquiposDetectados();
      res.json({ success: true, data: equipos });
    } catch (error) {
      console.error('Error obteniendo equipos detectados:', error);
      res.status(500).json({ error: 'Error al obtener equipos detectados' });
    }
  }

  // Conectar / registrar un analizador en vivo
  async conectarEquipo(req, res) {
    try {
      const equipoDetectorService = require('../services/equipoDetectorService');
      const nuevo = equipoDetectorService.conectarEquipo(req.body);
      res.status(201).json({ success: true, data: nuevo });
    } catch (error) {
      console.error('Error registrando analizador:', error);
      res.status(500).json({ error: 'Error al registrar analizador' });
    }
  }

  // Desconectar un analizador
  async desconectarEquipo(req, res) {
    try {
      const { id } = req.params;
      const equipoDetectorService = require('../services/equipoDetectorService');
      const eliminado = equipoDetectorService.desconectarEquipo(id);
      res.json({
        success: true,
        message: eliminado ? 'Equipo desconectado exitosamente' : 'Equipo ya desconectado o no encontrado'
      });
    } catch (error) {
      console.error('Error desconectando analizador:', error);
      res.status(500).json({ error: 'Error al desconectar analizador' });
    }
  }

  // Obtener IPs locales e información de escucha del servidor LIS
  async obtenerInfoServidor(req, res) {
    try {
      const equipoDetectorService = require('../services/equipoDetectorService');
      const info = equipoDetectorService.obtenerInfoServidor();
      res.json({ success: true, data: info });
    } catch (error) {
      console.error('Error obteniendo información de red del servidor:', error);
      res.status(500).json({ error: 'Error al obtener información de red del servidor' });
    }
  }

  // Escanear dispositivos y analizadores en la red local LAN (ARP + puertos comunes)
  async escanearRedLAN(req, res) {
    try {
      const equipoDetectorService = require('../services/equipoDetectorService');
      const resultado = await equipoDetectorService.escanearRedLAN();
      res.json(resultado);
    } catch (error) {
      console.error('Error durante el escaneo de red local:', error);
      res.status(500).json({ error: 'Error al escanear la red local', detalle: error.message });
    }
  }

  // Probar y conectar analizador manual mediante IP y Puerto TCP
  async probarYConectarEquipo(req, res) {
    try {
      const equipoDetectorService = require('../services/equipoDetectorService');
      const resultado = await equipoDetectorService.probarYConectarEquipoManual(req.body);
      res.json({ success: true, data: resultado });
    } catch (error) {
      console.error('Error al probar/conectar analizador por IP:', error);
      res.status(400).json({ error: error.message || 'Error al conectar con el analizador' });
    }
  }
}

module.exports = new ResultadoController();
