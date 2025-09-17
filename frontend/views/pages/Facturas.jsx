import { useEffect, useState } from 'react';
import { vistaPreviaPDF, listaFacturas } from '../../api/facturas';
import FacturaModal from '../components/FacturaModal';
import VistaPreviaModal from '../components/VistaPreviaModal';
import { motion as Motion } from 'framer-motion';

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

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">📑 Facturas Emitidas</h1>

      <div className="flex justify-between items-center mb-4">
        <Motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => setIsModalOpen(true)} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
          + Crear Factura
        </Motion.button>
      </div>

      <FacturaModal isOpen={isModalOpen} onClose={handleModalClose} loading={loading} />

      <div className="overflow-x-auto shadow rounded-lg border border-gray-200 dark:border-gray-700">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-sm">
            <tr>
              <th className="px-4 py-3 text-left font-semibold uppercase tracking-wider">Cliente</th>
              <th className="px-4 py-3 text-left font-semibold uppercase tracking-wider">RFC</th>
              <th className="px-4 py-3 text-left font-semibold uppercase tracking-wider">Serie/Folio</th>
              <th className="px-4 py-3 text-left font-semibold uppercase tracking-wider">Fecha Emisión</th>
              <th className="px-4 py-3 text-left font-semibold uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100 dark:bg-zinc-900 dark:divide-gray-800">
            {facturas.map((factura) => (
              <tr key={factura._id} className="hover:bg-gray-50 dark:hover:bg-zinc-800 transition">
                <td className="px-4 py-3">{factura.clienteNumero}</td>
                <td className="px-4 py-3">{factura.rfc}</td>
                <td className="px-4 py-3">{`${factura.serie}-${factura.folio}`}</td>
                <td className="px-4 py-3">{new Date(factura.fechaEmision).toLocaleDateString()}</td>
                <td className="px-4 py-3 space-x-2">
                  <button onClick={() => descargarArchivo(factura._id, 'pdf')} className="text-blue-600 hover:underline">
                    📄 PDF
                  </button>
                  <button onClick={() => descargarArchivo(factura._id, 'excel')} className="text-green-600 hover:underline">
                    📊 Excel
                  </button>
                  <button onClick={() => verFactura(factura._id, 'pdf')} className="text-purple-600 hover:underline">
                    👁️ Vista previa
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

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
    </div>
  );
}