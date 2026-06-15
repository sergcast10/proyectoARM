import React, { useState, useEffect } from 'react';
import { PDFDownloadLink, pdf } from '@react-pdf/renderer';
import FacturaDemoPDF from '../components/pdf/FacturaDemoPDF';
import { Link } from 'react-router-dom';
import { ArrowLeftIcon, ArrowDownTrayIcon, DocumentMagnifyingGlassIcon, CloudArrowUpIcon } from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';

export default function PruebaPDF() {
  const [pdfUrl, setPdfUrl] = useState(null);
  const [pdfError, setPdfError] = useState(false);
  const [isTestingFacturapi, setIsTestingFacturapi] = useState(false);

  const handleTestFacturapi = async () => {
    setIsTestingFacturapi(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/facturas/test-facturapi', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (response.ok) {
        alert('Prueba Facturapi Exitosa (ID: ' + data.invoice.id + ')');
      } else {
        alert('Error en Facturapi:\n' + (data.message || 'Error desconocido'));
      }
    } catch (error) {
      alert('Error de conexión:\n' + error.message);
    } finally {
      setIsTestingFacturapi(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    const generatePdf = async () => {
      try {
        const blob = await pdf(<FacturaDemoPDF />).toBlob();
        if (isMounted) {
          setPdfUrl(URL.createObjectURL(blob));
        }
      } catch (e) {
        console.error(e);
        if (isMounted) setPdfError(true);
      }
    };
    generatePdf();
    
    return () => {
      isMounted = false;
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center">
      {/* Navbar de Prueba */}
      <div className="w-full bg-white shadow-sm border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/panel/reportes" className="p-2 bg-slate-100 rounded-lg hover:bg-slate-200 text-slate-600 transition-colors">
              <ArrowLeftIcon className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-xl font-bold gap-2 flex items-center text-slate-800">
                <DocumentMagnifyingGlassIcon className="w-6 h-6 text-indigo-600" />
                Demo Generador PDF Frontend
              </h1>
              <span className="text-xs text-slate-500">Usando @react-pdf/renderer puro (Motor de PDFx)</span>
            </div>
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={handleTestFacturapi}
              disabled={isTestingFacturapi}
              className={`flex items-center gap-2 px-4 py-2 font-semibold text-sm rounded-xl transition-all ${
                isTestingFacturapi ? 'bg-slate-100 text-slate-400 cursor-wait' : 'bg-green-600 text-white hover:bg-green-700 shadow-md shadow-green-200'
              }`}
            >
              <CloudArrowUpIcon className="w-5 h-5" />
              {isTestingFacturapi ? 'Probando API...' : 'Test Facturapi'}
            </button>
            <PDFDownloadLink document={<FacturaDemoPDF />} fileName="factura-demo.pdf">
              {({ blob, url, loading, error }) =>
                <button
                  className={`flex items-center gap-2 px-4 py-2 font-semibold text-sm rounded-xl transition-all ${
                    loading ? 'bg-indigo-100 text-indigo-400 cursor-wait' : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md shadow-indigo-200'
                  }`}
                  disabled={loading}
                >
                  <ArrowDownTrayIcon className="w-5 h-5" />
                  {loading ? 'Generando PDF...' : 'Descargar PDF'}
                </button>
              }
            </PDFDownloadLink>
          </div>
        </div>
      </div>

      {/* Visor de PDF integrado */}
      <div className="flex-1 w-full max-w-5xl mx-auto p-6 md:p-8 flex flex-col relative h-[calc(100vh-64px)]">
        <motion.div 
           initial={{ opacity: 0, scale: 0.95 }}
           animate={{ opacity: 1, scale: 1 }}
           className="w-full flex-1 bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-200 overflow-hidden flex"
        >
          {/* Se generó manual para evadir problemas del hook de la librería original */}
          {!pdfUrl && !pdfError ? (
            <div className="flex flex-col items-center justify-center w-full h-full text-slate-500 font-semibold">
              <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
              Renderizando documento...
            </div>
          ) : pdfError ? (
            <div className="flex items-center justify-center w-full h-full text-red-500 font-semibold">
              Error al generar el PDF.
            </div>
          ) : (
            <iframe 
              src={pdfUrl} 
              className="w-full h-full border-none rounded-2xl bg-white"
              title="PDF Preview"
            />
          )}
        </motion.div>
      </div>
    </div>
  );
}
