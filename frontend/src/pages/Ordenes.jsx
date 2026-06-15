import {
    actualizarOrden,
    crearOrden,
    eliminarOrden,
    listaOrdenes
} from '@/api/ordenes';
import OrdenModal from '@/components/OrdenModal';



import { 
  BeakerIcon, 
  PencilSquareIcon, 
  TrashIcon,
  PlusIcon,
  ClipboardDocumentCheckIcon
} from '@heroicons/react/24/outline';
import { motion as Motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { useSortableData } from '@/hooks/useSortableData';
import { UIClasses } from '@/styles/UIClasses';import { UI } from '@/components/ui/UI';


export default function OrdenesPage() {
  const [mostrarModal, setMostrarModal] = useState(false);
  const [ordenes, setOrdenes] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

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

  const cargarOrdenes = async (term = searchTerm) => {
    setLoading(true);
    try {
      const res = await listaOrdenes('servicio', term);
      setOrdenes(res.data || []);
    } catch (error) {
      console.error('Error al cargar órdenes:', error);
      toast.error('Error al cargar las órdenes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      cargarOrdenes();
    }, 300);
    return () => clearTimeout(handler);
  }, [searchTerm]);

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

  const eliminarOrdenBoton = async (orden) => {
    const id = orden._id;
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
    }
  };

  const editarOrdenBoton = (ordenSeleccionada) => {
    setOrden({
      ...ordenSeleccionada,
      grupoServicio: ordenSeleccionada.grupoServicio || []
    });
    setMostrarModal(true);
  };

  const { items: sortedFilas } = useSortableData(ordenes);
  const totalPages = Math.ceil(sortedFilas.length / itemsPerPage);

  const currentFilas = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedFilas.slice(start, start + itemsPerPage);
  }, [sortedFilas, currentPage]);

  return (
    <UI.Shell
      title="Órdenes de Trabajo"
      subtitle="Control de servicios y procesamiento de laboratorio"
      icon={ClipboardDocumentCheckIcon}
      searchValue={searchTerm}
      onSearchChange={(e) => setSearchTerm(e.target.value)}
      actions={
        <Motion.button 
          whileHover={UIClasses.motion.hover}
          whileTap={UIClasses.motion.tap}
          onClick={() => {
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
          }} 
          className={UIClasses.buttons.primary}
        >
          <PlusIcon className="w-5 h-5" /> Nueva Orden
        </Motion.button>
      }
    >
      <UI.Table
        headers={["Servicio / Cliente", "Cant. Servicios", "Montos", "Estado", "Acciones"]}
        loading={loading}
        isEmpty={sortedFilas.length === 0}
        emptyIcon={BeakerIcon}
        pagination={
          <UI.Pagination 
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        }
      >
        {currentFilas.map((fila, idx) => {
          const grupoServicio = fila.grupoServicio || [];
          const totalGeneral = grupoServicio.reduce((sum, s) => sum + Number(s.total || 0), 0);
          const ivaTotal = totalGeneral * 0.16; // Asumiendo IVA 16% si no viene calculado

          return (
            <UI.Row key={fila._id} index={idx}>
              <UI.Col>
                <div className="flex flex-col">
                  <span className={UIClasses.text.title}>
                    {fila.servicio || 'Sin servicio'}
                  </span>
                  <span className={UIClasses.text.description}>
                    {fila.cliente?.nombre || 'Sin cliente'}
                  </span>
                </div>
              </UI.Col>
              <UI.Col>
                <span className="text-sm font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-lg">
                  {grupoServicio.length} ítems
                </span>
              </UI.Col>
              <UI.Col>
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-slate-800 font-mono">
                    ${totalGeneral.toFixed(2)}
                  </span>
                  <span className="text-[10px] text-indigo-400 font-mono">
                    Inc. IVA
                  </span>
                </div>
              </UI.Col>
              <UI.Col>
                <span className={fila.activo ? "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase bg-emerald-50 text-emerald-600 border border-emerald-100" : "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase bg-slate-100 text-slate-500 border border-slate-200"}>
                  {fila.activo ? 'Activo' : 'Cerrada'}
                </span>
              </UI.Col>
              <UI.Col className="text-right">
                <div className="flex justify-end gap-2">
                  <button 
                    onClick={() => editarOrdenBoton(fila)}
                    className={UIClasses.buttons.action}
                    title="Editar"
                  >
                    <PencilSquareIcon className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => eliminarOrdenBoton(fila)}
                    className={UIClasses.buttons.actionDanger}
                    title="Eliminar"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              </UI.Col>
            </UI.Row>
          );
        })}
      </UI.Table>

      <OrdenModal 
        mostrar={mostrarModal} 
        setMostrar={setMostrarModal} 
        orden={orden} 
        setOrden={setOrden} 
        capturarOrden={capturarOrden} 
      />
    </UI.Shell>
  );
}


