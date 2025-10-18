import { useEffect, useState } from 'react';
import { listaFacturas, vistaPreviaPDF } from "../../api/facturas";
import FacturaModal from '../components/FacturaModal';
import VistaPreviaModal from '../components/VistaPreviaModal';
import { motion as Motion } from 'framer-motion';
import { buttonAdd, trhead, tbody, thlist, trlist, tdlist, table, variantButton,backdropEfect, generarVariantes, variantList, divButtontd, Icon } from '../../public/TailwindsTablas';
import { PlusIcon} from '@heroicons/react/24/solid';
import VistaIcon from '../src/assets/icons/VistaPrevia.svg?react';
import PdfIcon from '../src/assets/icons/archivoPdf.svg?react';
import ExcelIcon from '../src/assets/icons/archivoExcel.svg?react';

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
        <Motion.button  variants={variantButton} onClick={() => setIsModalOpen(true)} className= {buttonAdd}>
           <PlusIcon className={Icon} />
        </Motion.button>
      </div>

      <FacturaModal isOpen={isModalOpen} onClose={handleModalClose} loading={loading} />

      <VistaPreviaModal visible={showPreviewModal} onClose={() => { setShowPreviewModal(false); if (previewUrl) window.URL.revokeObjectURL(previewUrl); setPreviewUrl(null);}}
       previewUrl={previewUrl} tipo={tipoArchivo}/>
     <div className="overflow-x-auto shadow rounded-lg border border-gray-200 dark:border-gray-700"></div>
        <table className= {table}>
          <thead className= {trhead}>
            <tr>
              <th className={thlist}>Cliente</th>
              <th className={thlist}>RFC</th>
              <th className={thlist}>Serie/Folio</th>
              <th className={thlist}>Fecha Emisión</th>
              <th className={thlist}></th>
            </tr>
          </thead>
          <tbody className={tbody} variant={variantList}> 
            {facturas.map((factura, index) => (
              <Motion.tr key={factura._id} {...generarVariantes(index)}  className={trlist} variants={backdropEfect}>
                <td className={tdlist}>{factura.clienteNumero}</td> 
                <td className={tdlist}>{factura.rfc}</td>
                <td className={tdlist}>{`${factura.serie}-${factura.folio}`}</td>
                <td className={tdlist}>{new Date(factura.fechaEmision).toLocaleDateString()}</td>
                <td className={tdlist}>
                  <div className={divButtontd}>
                  <Motion.button onClick={() => descargarArchivo(factura._id, 'pdf')} variants={variantButton} className= {buttonAdd}>
                    <PdfIcon className={Icon}/>
                  </Motion.button>
                  <Motion.button onClick={() => descargarArchivo(factura._id, 'excel')} variants={variantButton} className= {buttonAdd}>
                    <ExcelIcon className={Icon} />
                  </Motion.button>
                  <Motion.button onClick={() => verFactura(factura._id, 'pdf')} variants={variantButton} className= {buttonAdd}>
                   <VistaIcon className={Icon} />
                  </Motion.button>
                 </div>
                </td>
              </Motion.tr>
            ))}
          </tbody>
        </table>
    </div>
  );
}