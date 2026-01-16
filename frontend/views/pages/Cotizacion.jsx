// pages/Cotizaciones.jsx
import { BanknotesIcon, PencilSquareIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/solid';
import { motion as Motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { eliminarCotizacion, listarCotizaciones, vistaPreviaPDF } from '../../api/cotizaciones';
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
    trlist,
    variantButton
} from '../../public/TailwindsTablas';
import CotizacionModal from '../components/CotizacionModal';
import FacturaModal from '../components/FacturaModal';
import VistaPreviaModal from '../components/VistaPreviaModal';
import ModalTabla from "../functions/ModalTabla";
import VistaPrevia from '../src/assets/icons/VistaPrevia.svg?react';

export default function Cotizaciones() {
  const [cotizaciones, setCotizaciones] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [cotizacionSeleccionado, setCotizacionSeleccionado] = useState(null);
  const [vistaPreviaVisible, setVistaPreviaVisible] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isFacturaModalOpen, setIsFacturaModalOpen] = useState(false);
  const [datosParaFacturar, setDatosParaFacturar] = useState(null);

  const cargarCotizaciones = async () => {
    setLoading(true);
    try {
      const res = await listarCotizaciones();
      setCotizaciones(res.data);
    } catch (err) {
      console.error('Error al cargar cotizaciones:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarCotizaciones();
  }, []);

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
    }
  };

  const eliminarCotizacionBoton = async (cotizacion) => {
    const result = await Swal.fire({
      title: '¿Eliminar cotización?',
      text: `Seguro de eliminar la cotización? Esta acción no se puede deshacer.`,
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
        console.error(error);
      }
    }
  };

  const mostrarClienteModalSeleccionado = (cotizacion) => {
    setCotizacionSeleccionado(cotizacion);
    setIsModalOpen(true);
  };

  const prepararFactura = (cotizacion) => {
    setDatosParaFacturar(cotizacion);
    setIsFacturaModalOpen(true);
  };

  // ✅ Columnas de la tabla
  const columnas = useMemo(() => [
    { key: "cliente", label: "Cliente" },
    { key: "fechaCotizacion", label: "Fecha", formatter: v => v ? new Date(v).toLocaleDateString() : "Sin dato" },
    { key: "total", label: "Total", formatter: v => v ? `$${v}` : "$0" }
  ], []);

  // ✅ Normalización de filas
  const filas = useMemo(() => cotizaciones.map(c => ({
    ...c, // 👈 IMPORTANTE: Incluir todo el objeto original para no perder datos (productos, modoCaptura, etc.)
    _id: c._id,
    cliente: c.cliente || "",
    fechaCotizacion: c.fechaCotizacion || null,
    total: c.total || 0
  })), [cotizaciones]);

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
                <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">📄 Cotizaciones</h1>

      <div className="flex justify-between items-center mb-4">
        <Motion.button variants={variantButton} onClick={() => setIsModalOpen(true)} className={buttonAdd}>
          <PlusIcon className={Icon} />
        </Motion.button>
      </div>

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

      {loading ? (
        <SkeletonTable />
      ) : (
        <ModalTabla columnas={columnas} datos={filas}
          acciones={[
            { label: "Vista Previa", onClick: (fila) => mostrarVistaPrevia(fila._id), className: buttonAdd, Icono: VistaPrevia},
            { label: "Facturar", onClick: (fila) => prepararFactura(fila), className: "bg-green-600 hover:bg-green-700 text-white p-2 rounded-lg transition-colors flex items-center justify-center", Icono: BanknotesIcon},
            { label: "Editar", onClick: (fila) => mostrarClienteModalSeleccionado(fila), className: buttonEdit, Icono: PencilSquareIcon},
            { label: "Eliminar", onClick: (fila) => eliminarCotizacionBoton(fila), className: buttonDelete, Icono: TrashIcon}
          ]}
        />
      )}
    </div>
  );
}