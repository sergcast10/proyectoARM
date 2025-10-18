const medico = require('../models/medico');
const Orden = require('../models/ordenes');

exports.filtrarServiciosOrdenados = async (req, res) => {
      console.log('📥 Filtro recibido:', req.query); // ✅ log defensivo

  const { cliente, medico, iva } = req.query;

  if (!cliente || !medico || iva === undefined) 
    {
    return res.status(400).json({ error: 'Faltan parámetros: cliente, medico o iva' });
  }

  try {
    const ordenesFiltradas = await Orden.find({
      grupoServicio: {
        $elemMatch: {
          cliente,
          medico,
          iva: Number(iva)
        }
      }
    });

    const servicios = ordenesFiltradas.flatMap(orden =>
      orden.grupoServicio
        .filter(gs =>
          gs.cliente === cliente &&
          gs.medico === medico &&
          gs.iva === Number(iva)
        )
        .map(gs => ({
          servicio: orden.servicio,
          precio: gs.precio,
          iva: gs.iva,
          total: gs.total
        }))
    );

    res.json(servicios);
  } catch (error) {
    console.error('Error al filtrar servicios:', error);
    res.status(500).json({ error: 'Error al obtener servicios filtrados' });
  }
};

exports.obtenerOrdenes = async (req, res) => {
    try 
    {
        const ordenes = await Orden.find();
        res.json(ordenes);
    } 
    catch (error) 
    {
        res.status(500).json({ error: 'Error al obtener ordenes' });
    }
};

exports.crearOrden = async (req, res) => {
  try {
    console.log('📦 Payload recibido:', JSON.stringify(req.body, null, 2));
    const nuevaOrden = await Orden.create(req.body);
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
        res.status(204).send();
    } 
    catch (error) 
    {
        res.status(500).json({ error: 'Error al eliminar orden' });
    }
};