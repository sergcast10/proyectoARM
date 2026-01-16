// pages/Facturas.jsx
import { PlusIcon } from '@heroicons/react/24/solid';
import { motion as Motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { listaFacturas, vistaPreviaPDF } from "../../api/facturas";
import {
    buttonAdd,
    Icon,
    table,
    tbody,
    tdlist,
    thlist,
    trhead,
    trlist,
    variantButton
} from '../../public/TailwindsTablas';
import FacturaModal from '../components/FacturaModal';
import VistaPreviaModal from '../components/VistaPreviaModal';
import ModalTabla from "../functions/ModalTabla";
import VistaIcon from '../src/assets/icons/VistaPrevia.svg?react';
import ExcelIcon from '../src/assets/icons/archivoExcel.svg?react';
import PdfIcon from '../src/assets/icons/archivoPdf.svg?react';

export default function Facturas() {
  const [facturas, setFacturas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tipoArchivo, setTipoArchivo] = useState('pdf');

  const cargarFacturas = async () => {
    setLoading(true);
    try {
      const res = await listaFacturas();
      setFacturas(res.data);
    } catch (err) {
      console.error('Error al cargar facturas:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarFacturas();
  }, []);

  const handleModalClose = () => {
    setIsModalOpen(false);
    cargarFacturas();
  };

  const verFactura = async (id, tipo = 'pdf') => {
    try {
      setTipoArchivo(tipo);
      const response = await vistaPreviaPDF(id, tipo);
      if (!response?.data) throw new Error('Sin datos');

      const mimeType =
        tipo === 'excel'
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : 'application/pdf';

      const blob = new Blob([response.data], { type: mimeType });
      const url = window.URL.createObjectURL(blob);

      setPreviewUrl(url);
      setShowPreviewModal(true);
    } catch (error) {
      console.error('Error al abrir vista previa:', error);
      setPreviewUrl(null);
      setShowPreviewModal(true);
    }
  };

  const descargarArchivo = async (id, tipo = 'pdf') => {
    try {
      const response = await vistaPreviaPDF(id, tipo);
      if (!response?.data) {
        console.error('Respuesta inválida:', response);
        return;
      }

      const mimeType =
        tipo === 'excel'
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : 'application/pdf';

      const extension = tipo === 'excel' ? 'xlsx' : 'pdf';

      const blob = new Blob([response.data], { type: mimeType });
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.download = `factura_${id}.${extension}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(`Error al descargar ${tipo.toUpperCase()}:`, error?.message || error);
    }
  };

  // ✅ Columnas de la tabla
  const columnas = useMemo(() => [
    { key: "clienteNumero", label: "Cliente" },
    { key: "rfc", label: "RFC" },
    { key: "folioCompleto", label: "Serie/Folio" },
    { key: "totalFactura", label: "Total", formatter: v => v ? `$${v.toFixed(2)}` : "$0.00" },
    { key: "fechaEmision", label: "Fecha Emisión", formatter: v => v ? new Date(v).toLocaleDateString() : "Sin dato" }
  ], []);

  // ✅ Normalización de filas
  const filas = useMemo(() => facturas.map(f => ({
    _id: f._id,
    clienteNumero: f.clienteNumero || "",
    rfc: f.rfc || "",
    folioCompleto: `${f.serie}-${f.folio}`,
    totalFactura: f.totalFactura || 0,
    fechaEmision: f.fechaEmision || null
  })), [facturas]);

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
      <h1 className="text-2xl font-bold mb-4">📑 Facturas Emitidas</h1>

      <div className="flex justify-between items-center mb-4">
        <Motion.button
          variants={variantButton}
          onClick={() => setIsModalOpen(true)}
          className={buttonAdd}
        >
          <PlusIcon className={Icon} />
        </Motion.button>
      </div>

      <FacturaModal isOpen={isModalOpen} onClose={handleModalClose} loading={loading} />

      <VistaPreviaModal
        visible={showPreviewModal}
        onClose={() => {
          setShowPreviewModal(false);
          if (previewUrl) window.URL.revokeObjectURL(previewUrl);
          setPreviewUrl(null);
        }}
        previewUrl={previewUrl}
        tipo={tipoArchivo}
      />

      {loading ? (
        <SkeletonTable />
      ) : (
        <ModalTabla
          columnas={columnas}
          datos={filas}
          acciones={[
            {
              label: "PDF",
              onClick: (fila) => descargarArchivo(fila._id, 'pdf'),
              className: buttonAdd,
              Icono: PdfIcon
            },
            {
              label: "Excel",
              onClick: (fila) => descargarArchivo(fila._id, 'excel'),
              className: buttonAdd,
              Icono: ExcelIcon
            },
            {
              label: "Vista Previa",
              onClick: (fila) => verFactura(fila._id, 'pdf'),
              className: buttonAdd,
              Icono: VistaIcon
            }
          ]}
        />
      )}
    </div>
  );
}