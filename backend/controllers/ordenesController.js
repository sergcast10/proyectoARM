const medico = require('../models/medico');
const Orden = require('../models/ordenes');
const logAction = require('../utils/logAction');

exports.filtrarServiciosOrdenados = async (req, res) => {
  console.log('📥 Filtro recibido:', req.query); // ✅ log defensivo

  const { cliente, medico, iva } = req.query;

  if (!cliente || !medico) {
    return res.status(400).json({ error: 'Faltan parámetros requeridos: cliente y medico' });
  }

  // IVA es opcional ahora
  const query = {
    grupoServicio: {
      $elemMatch: {
        cliente,
        medico
      }
    }
  };

  if (iva !== undefined && iva !== '') {
    const ivaNum = Number(iva);
    if (!isNaN(ivaNum)) {
      query.grupoServicio.$elemMatch.iva = ivaNum;
    }
  }

  try {
    const ordenesFiltradas = await Orden.find(query);

    console.log(`🔍 Ordenes encontradas: ${ordenesFiltradas.length}`);

    const servicios = ordenesFiltradas.flatMap(orden =>
      orden.grupoServicio
        .filter(gs => {
          const coincideClienteMedico = gs.cliente === cliente && gs.medico === medico;
          
          if (iva !== undefined && iva !== '') {
            const ivaNum = Number(iva);
            return coincideClienteMedico && gs.iva === ivaNum;
          }
          
          return coincideClienteMedico;
        })
        .map(gs => ({
          _id: orden._id, // Usamos el ID de la orden como ID del servicio para el frontend
          nombre: orden.servicio, // Mapeamos 'servicio' a 'nombre'
          servicioOriginal: orden.servicio,
          precio: gs.precio,
          iva: gs.iva,
          total: gs.total,
          cliente: gs.cliente,
          medico: gs.medico
        }))
    );

    console.log(`✅ Servicios filtrados: ${servicios.length}`);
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
    const nuevaOrden = await Orden.create(req.body);
    
    await logAction({
      userId: req.user?.id || null,
      nickname: req.user?.nickname || 'Sistema',
      action: `Nueva orden creada: ${nuevaOrden.cliente?.nombre || 'Cliente'}`,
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