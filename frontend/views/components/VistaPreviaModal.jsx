import { useCallback, useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import ModalGeneral from '../functions/ModalGeneral';

export default function VistaPreviaModal({ visible, onClose, previewUrl, tipo = 'pdf', titulo = 'Documento' }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const handleClose = useCallback(() => {
    if (previewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setLoading(true);
    setError(false);
    onClose();
  }, [previewUrl, onClose]);

  useEffect(() => {
    if (error) {
      Swal.fire({
        title: 'Error al cargar',
        text: `No se pudo cargar el archivo ${titulo}.`,
        icon: 'error',
        confirmButtonText: 'Cerrar'
      });
    }
  }, [error, titulo]);

  // Fallback automático si no se carga en 2 segundos
  useEffect(() => {
    if (visible && previewUrl && tipo === 'pdf') {
      const fallbackTimer = setTimeout(() => {
        if (loading) {
          window.open(previewUrl, '_blank');
          handleClose();
        }
      }, 2000);
      return () => clearTimeout(fallbackTimer);
    }
  }, [visible, previewUrl, loading, tipo, handleClose]);

  return (
    <ModalGeneral
      titulo={`Vista previa de ${titulo} (${tipo.toUpperCase()})`}
      mostrar={visible}
      onClose={handleClose}
      useForm={false}
    >
      <div className="w-full h-full min-h-[600px] flex flex-col">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-80 z-10 rounded-lg">
            <div className="flex flex-col items-center">
              <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
              <span className="text-blue-700 font-medium tracking-wide">Cargando {tipo.toUpperCase()}...</span>
            </div>
          </div>
        )}

        {!error && tipo === 'pdf' && (
          <object
            data={previewUrl}
            type="application/pdf"
            width="100%"
            height="100%"
            className="flex-1 min-h-[600px] rounded-md border shadow-inner"
            onLoad={() => setLoading(false)}
            onError={() => {
              setLoading(false);
              setError(true);
            }}
          >
            <div className="text-center text-gray-500 py-20 bg-gray-50 rounded-lg border-2 border-dashed">
              <p className="mb-4">No se pudo cargar el visor de PDF integrado en su navegador.</p>
              <a 
                href={previewUrl} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
              >
                Abrir PDF en nueva pestaña
              </a>
            </div>
          </object>
        )}

        {!error && tipo === 'excel' && (
          <div className="flex flex-col items-center justify-center py-20 bg-green-50 rounded-lg border-2 border-green-200">
            <div className="bg-green-100 p-6 rounded-full mb-6">
              <svg className="w-16 h-16 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-green-800 mb-2">Archivo Excel listo</h3>
            <p className="text-green-600 mb-8">El archivo ha sido generado correctamente.</p>
            <a 
              href={previewUrl} 
              download={`${titulo.toLowerCase()}.xlsx`} 
              className="px-8 py-3 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 transform hover:scale-105 transition shadow-lg"
            >
              Descargar Reporte Excel
            </a>
          </div>
        )}
      </div>
    </ModalGeneral>
  );
}
