import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import {
  actualizarOrden,
  crearOrden,
  eliminarOrden,
  listaOrdenes
} from '../../api/ordenes';
import {
  buttonAdd,
  table,
  tbody,
  tdlist,
  thlist,
  trhead,
  trlist
} from '../../public/TailwindsTablas';
import OrdenModal from '../components/OrdenModal';

export default function OrdenesPage() {
  const [mostrarModal, setMostrarModal] = useState(false);
  const [ordenes, setOrdenes] = useState([]);

  const [orden, setOrden] = useState({
    cliente: '',
    medico: '',
    paciente: '',
    servicio: '',
    precio: 0,
    iva: 0,
    total: 0,
    activo: true
  });

  // Cargar datos iniciales
  useEffect(() => {
    listaOrdenes().then(res => setOrdenes(res.data));
  }, []);

  // Guardar orden
  const capturarOrden = async (orden) => {
    try 
    {
      if (!orden.servicio || !Array.isArray(orden.grupoServicio)) 
      {
        toast.error('La orden está incompleta');
        return;
      }
      if (orden._id) 
      {
        await actualizarOrden(orden._id, orden);
        toast.success('Orden actualizada correctamente');
      } 
      else 
      {
        await crearOrden(orden);
        toast.success('Orden creada correctamente');
      }
      const res = await listaOrdenes();
      setOrdenes(res.data);
      setMostrarModal(false);
    }
     
    catch (error) 
    {
      console.error('Error al guardar orden:', error);
    }
  };

  // Eliminar orden
  const eliminarOrdenBoton = async (orden) => {
    const id = orden._id;

    if (!id || typeof id !== 'string' || id.length !== 24) 
    {
      console.warn('ID inválido para eliminación:', id);
      return;
    }

    const result = await Swal.fire({
      title: '¿Eliminar cliente?',
      text: `Estás a punto de eliminar a ${orden.servicio}`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });

    if (!result.isConfirmed) return;

    try {
      await eliminarOrden(id);
      toast.success('Cliente eliminado correctamente');
      const res = await listaOrdenes();
      setOrdenes(res.data);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Error al eliminar cliente');
      console.error(error);
    }
  };

  // Editar orden
  const editarOrdenBoton = (ordenSeleccionada) => {
    setOrden({
      ...ordenSeleccionada,
      grupoServicio: ordenSeleccionada.grupoServicio || []
    });
    setMostrarModal(true);
  };

  useEffect(() => {
    listaOrdenes().then(res => setOrdenes(res.data));
  }, []);

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">📋 Órdenes</h1>
      <button onClick={() => setMostrarModal(true)} className={buttonAdd}>
        Nueva orden
      </button>

      {/* Modal para crear/editar orden */}
      <OrdenModal mostrar={mostrarModal} setMostrar={setMostrarModal} orden={orden} setOrden={setOrden}  capturarOrden={capturarOrden}/>
      {/* Tabla de órdenes */}
      <table className={table}>
        <thead className={trhead}>
          <tr>
            <th className={thlist}>Servicio</th>
            <th className={thlist}>Acciones</th>
          </tr>
        </thead>
        <tbody className={tbody}>
          {ordenes.map((o, index) => (
            <tr key={index} className={trlist}>
              <td className={tdlist}>{o.servicio}</td>
              <td className={tdlist}>
                <button className={buttonAdd} onClick={() => editarOrdenBoton(o)}>
                  Editar
                </button>
                <button className={buttonAdd} onClick={() => eliminarOrdenBoton(o)}>
                  Eliminar
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}