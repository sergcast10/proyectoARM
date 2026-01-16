// pages/OrdenesPage.jsx
import { PencilSquareIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/solid';
import { useEffect, useMemo, useState } from 'react';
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
  buttonDelete,
  buttonEdit,
  Icon,
  table,
  tbody,
  tdlist,
  thlist,
  trhead,
  trlist
} from '../../public/TailwindsTablas';
import OrdenModal from '../components/OrdenModal';
import ModalTabla from "../functions/ModalTabla";

export default function OrdenesPage() {
  const [mostrarModal, setMostrarModal] = useState(false);
  const [ordenes, setOrdenes] = useState([]);
  const [loading, setLoading] = useState(false);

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
  const cargarOrdenes = async () => {
    setLoading(true);
    try {
      const res = await listaOrdenes();
      setOrdenes(res.data);
    } catch (error) {
      console.error('Error al cargar órdenes:', error);
      toast.error('Error al cargar las órdenes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarOrdenes();
  }, []);

  // Guardar orden
  const capturarOrden = async (orden) => {
    try {
      if (!orden.servicio || !Array.isArray(orden.grupoServicio)) {
        toast.error('La orden está incompleta');
        return;
      }
      if (orden._id) {
        await actualizarOrden(orden._id, orden);
        toast.success('Orden actualizada correctamente');
      } else {
        await crearOrden(orden);
        toast.success('Orden creada correctamente');
      }
      cargarOrdenes();
      setMostrarModal(false);
    } catch (error) {
      console.error('Error al guardar orden:', error);
      toast.error('Error al guardar la orden');
    }
  };

  // Eliminar orden
  const eliminarOrdenBoton = async (orden) => {
    const id = orden._id;

    if (!id || typeof id !== 'string' || id.length !== 24) {
      console.warn('ID inválido para eliminación:', id);
      toast.error('ID de orden inválido');
      return;
    }

    const result = await Swal.fire({
      title: '¿Eliminar orden?',
      text: `Estás a punto de eliminar la orden de ${orden.servicio}`,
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
      toast.success('Orden eliminada correctamente');
      cargarOrdenes();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Error al eliminar orden');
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

  // ✅ Columnas de la tabla - CORREGIDAS
  const columnas = useMemo(() => [
    { key: "servicio", label: "Servicio" },
    { key: "cantidadServicios", label: "Cant. Servicios", formatter: v => v || 0 },
    { key: "precioTotal", label: "Precio Total", formatter: v => `$${Number(v || 0).toFixed(2)}` },
    { key: "ivaTotal", label: "IVA Total", formatter: v => `$${Number(v || 0).toFixed(2)}` },
    { key: "totalGeneral", label: "Total General", formatter: v => `$${Number(v || 0).toFixed(2)}` },
    { key: "activo", label: "Activo", formatter: v => v ? "✅" : "❌" }
  ], []);

  // ✅ Normalización de filas - CORREGIDA
  const filas = useMemo(() => ordenes.map(orden => {
    // Calcular totales desde grupoServicio
    const grupoServicio = orden.grupoServicio || [];
    
    const precios = grupoServicio.map(s => Number(s.precio || 0));
    const ivas = grupoServicio.map(s => Number(s.iva || 0));
    const totales = grupoServicio.map(s => Number(s.total || 0));
    
    const precioTotal = precios.reduce((sum, precio) => sum + precio, 0);
    const ivaTotal = ivas.reduce((sum, iva) => sum + iva, 0);
    const totalGeneral = totales.reduce((sum, total) => sum + total, 0);

    return {
      _id: orden._id,
      servicio: orden.servicio || "Sin servicio",
      cantidadServicios: grupoServicio.length,
      precioTotal: precioTotal,
      ivaTotal: ivaTotal,
      totalGeneral: totalGeneral,
      activo: orden.activo ?? true,
      // Mantener datos originales para edición
      ...orden
    };
  }), [ordenes]);

  // ✅ Skeleton Loader institucional
  const SkeletonTable = () => (
    <div className={table}>
      <table className="min-w-full">
        <thead className={trhead}>
          <tr>
            {columnas.map((col, i) => (
              <th key={i} className={thlist}>{col.label}</th>
            ))}
            <th className={thlist}>Acciones</th>
          </tr>
        </thead>
        <tbody className={tbody}>
          {[...Array(5)].map((_, i) => (
            <tr key={i} className={trlist}>
              {columnas.map((_, j) => (
                <td key={j} className={tdlist}>
                  <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                </td>
              ))}
              <td className={tdlist}>
                <div className="flex gap-2">
                  <div className="h-8 w-8 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-8 w-8 bg-gray-200 rounded animate-pulse"></div>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">📋 Órdenes</h1>
      
      <div className="flex justify-between items-center mb-6">
        <div>
          <button onClick={() => {
            setOrden({
              cliente: '',
              medico: '',
              paciente: '',
              servicio: '',
              precio: 0,
              iva: 0,
              total: 0,
              activo: true
            });
            setMostrarModal(true);
          }} className={buttonAdd}>
            <PlusIcon className={Icon} /> Nueva orden
          </button>
        </div>
        <div className="text-sm text-gray-600">
          Total: {filas.length} orden(es)
        </div>
      </div>

      {/* Modal para crear/editar orden */}
      <OrdenModal 
        mostrar={mostrarModal} 
        setMostrar={setMostrarModal} 
        orden={orden} 
        setOrden={setOrden} 
        capturarOrden={capturarOrden} 
      />

      {loading ? (
        <SkeletonTable />
      ) : filas.length > 0 ? (
        <ModalTabla
          columnas={columnas}
          datos={filas}
          acciones={[
            {
              label: "Editar",
              onClick: (fila) => editarOrdenBoton(fila),
              className: buttonEdit,
              Icono: PencilSquareIcon
            },
            {
              label: "Eliminar",
              onClick: (fila) => eliminarOrdenBoton(fila),
              className: buttonDelete,
              Icono: TrashIcon
            }
          ]}
        />
      ) : (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <p className="text-gray-500 text-lg">No hay órdenes registradas</p>
          <p className="text-gray-400 text-sm mt-2">Crea tu primera orden haciendo clic en "Nueva orden"</p>
        </div>
      )}
    </div>
  );
}