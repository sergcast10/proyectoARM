import { eliminarCotizacion, listarCotizaciones, vistaPreviaPDF } from '@/api/cotizaciones';
import CotizacionModal from '@/components/CotizacionModal';
import FacturaModal from '@/components/FacturaModal';



import VistaPreviaModal from '@/components/VistaPreviaModal';
import { 
  BanknotesIcon, 
  DocumentMagnifyingGlassIcon, 
  DocumentTextIcon, 
  PencilSquareIcon, 
  TrashIcon,
  PlusIcon
} from '@heroicons/react/24/outline';
import { motion as Motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { useSortableData } from '@/hooks/useSortableData';
import { UIClasses } from '@/styles/UIClasses';import { UI } from '@/components/ui/UI';


export default function Cotizaciones() {
  const [cotizaciones, setCotizaciones] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [cotizacionSeleccionado, setCotizacionSeleccionado] = useState(null);
  const [vistaPreviaVisible, setVistaPreviaVisible] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isFacturaModalOpen, setIsFacturaModalOpen] = useState(false);
  const [datosParaFacturar, setDatosParaFacturar] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const cargarCotizaciones = async (term = searchTerm) => {
    setLoading(true);
    try {
      const res = await listarCotizaciones('cliente', term);
      setCotizaciones(res.data || []);
    } catch (err) {
      console.error('Error al cargar cotizaciones:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      cargarCotizaciones();
    }, 300);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const handleModalClose = () => {
    setIsModalOpen(false);
    setCotizacionSeleccionado(null);
    cargarCotizaciones();
  };

  const mostrarVistaPrevia = async (cotizacionId) => {
    try {
      const res = await vistaPreviaPDF(cotizacionId);
      const blobUrl = URL.createObjectURL(res.data);
      setPreviewUrl(blobUrl);
      setVistaPreviaVisible(true);
    } catch (error) {
      console.error('Error al cargar vista previa:', error);
      toast.error('No se pudo cargar el PDF');
    }
  };

  const eliminarCotizacionBoton = async (cotizacion) => {
    const result = await Swal.fire({
      title: '¿Eliminar cotización?',
      text: 'Esta acción no se puede deshacer.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) {
      try {
        await eliminarCotizacion(cotizacion._id);
        toast.success('Cotización eliminada correctamente');
        cargarCotizaciones();
      } catch (error) {
        toast.error('Error al eliminar cotización');
      }
    }
  };

  const prepararFactura = (cotizacion) => {
    setDatosParaFacturar(cotizacion);
    setIsFacturaModalOpen(true);
  };

  const { items: sortedFilas } = useSortableData(cotizaciones);
  const totalPages = Math.ceil(sortedFilas.length / itemsPerPage);

  const currentFilas = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedFilas.slice(start, start + itemsPerPage);
  }, [sortedFilas, currentPage]);

  return (
    <UI.Shell
      title="Cotizaciones"
      subtitle="Generación y seguimiento de presupuestos para servicios"
      icon={DocumentTextIcon}
      searchValue={searchTerm}
      onSearchChange={(e) => setSearchTerm(e.target.value)}
      actions={
        <Motion.button 
          whileHover={UIClasses.motion.hover}
          whileTap={UIClasses.motion.tap}
          onClick={() => setIsModalOpen(true)} 
          className={UIClasses.buttons.primary}
        >
          <PlusIcon className="w-5 h-5" /> Nueva Cotización
        </Motion.button>
      }
    >
      <UI.Table
        headers={["Cliente / Referencia", "Fecha", "Total", "Estado", "Acciones"]}
        loading={loading}
        isEmpty={sortedFilas.length === 0}
        emptyIcon={DocumentTextIcon}
        pagination={
          <UI.Pagination 
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        }
      >
        {currentFilas.map((fila, idx) => (
          <UI.Row key={fila._id} index={idx}>
            <UI.Col>
              <div className="flex flex-col">
                <span className={UIClasses.text.title}>
                  {fila.cliente}
                </span>
                <span className={UIClasses.text.description}>
                  ID: {fila?._id?.toString().slice(-6).toUpperCase() || '------'}
                </span>
              </div>
            </UI.Col>
            <UI.Col>
              <span className="text-sm text-slate-500 font-mono">
                {fila.fechaCotizacion ? new Date(fila.fechaCotizacion).toLocaleDateString() : '---'}
              </span>
            </UI.Col>
            <UI.Col>
              <span className="text-sm font-bold text-slate-800 font-mono">
                ${(fila.total || 0).toFixed(2)}
              </span>
            </UI.Col>
            <UI.Col>
              <span className={fila.facturada ? "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase bg-emerald-50 text-emerald-600 border border-emerald-100" : "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase bg-amber-50 text-amber-600 border border-amber-100"}>
                {fila.facturada ? 'Facturada' : 'Borrador'}
              </span>
            </UI.Col>
            <UI.Col className="text-right">
              <div className="flex justify-end gap-2">
                <button 
                  onClick={() => mostrarVistaPrevia(fila._id)}
                  className={UIClasses.buttons.action}
                  title="PDF"
                >
                  <DocumentMagnifyingGlassIcon className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => prepararFactura(fila)}
                  disabled={fila.facturada}
                  className={fila.facturada ? UIClasses.buttons.action + " opacity-50 cursor-not-allowed" : UIClasses.buttons.actionSuccess}
                  title="Facturar"
                >
                  <BanknotesIcon className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => { setCotizacionSeleccionado(fila); setIsModalOpen(true); }}
                  className={UIClasses.buttons.action}
                  title="Editar"
                >
                  <PencilSquareIcon className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => eliminarCotizacionBoton(fila)}
                  className={UIClasses.buttons.actionDanger}
                  title="Eliminar"
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              </div>
            </UI.Col>
          </UI.Row>
        ))}
      </UI.Table>

      <VistaPreviaModal visible={vistaPreviaVisible} onClose={() => setVistaPreviaVisible(false)} previewUrl={previewUrl} tipo="pdf" titulo="Cotización"/>
      <CotizacionModal isOpen={isModalOpen} onClose={handleModalClose} cotizacion={cotizacionSeleccionado} loading={loading}/>
      <FacturaModal 
        isOpen={isFacturaModalOpen} 
        onClose={() => {
          setIsFacturaModalOpen(false);
          setDatosParaFacturar(null);
        }} 
        cotizacionPrellenada={datosParaFacturar}
      />
    </UI.Shell>
  );
}




