import { useEffect, useState } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import Swal from 'sweetalert2';
import { useCallback } from 'react';
export default function VistaPreviaModal({ visible, onClose, previewUrl, tipo = 'pdf', titulo = 'Documento' }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
 
const variantdiv = {
  variants: {
    initial: { opacity: 0, scale: 0.95 },
    animate: { opacity: 1, scale: 1, transition: { duration: 0.3, ease: 'easeOut' } },
    exit: { opacity: 0, scale: 0.95, transition: { duration: 0.2, ease: 'easeIn' } }
  },
  initial: 'initial',
  animate: 'animate',
  exit: 'exit'

};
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
    <AnimatePresence>
      {visible && previewUrl && (
        <Motion.div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50"  variants={variantdiv}>
          <Motion.div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-4xl border border-white" variants={variantdiv} >
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">
                Vista previa de {titulo} ({tipo.toUpperCase()})
              </h2>
              <button onClick={handleClose} className="text-red-600 hover:underline font-semibold">
                ✖
              </button>
            </div>

            {loading && (
              <div className="text-center py-10 text-gray-500">
                <span className="animate-pulse">Cargando {tipo.toUpperCase()}...</span>
              </div>
            )}

            {!error && tipo === 'pdf' && (
              <object
                data={previewUrl}
                type="application/pdf"
                width="100%"
                height="600px"
                onLoad={() => setLoading(false)}
                onError={() => {
                  setLoading(false);
                  setError(true);
                }}
              >
                <div className="text-center text-gray-500 py-10">
                  No se pudo cargar el PDF.{' '}
                  <a href={previewUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">
                    Abrir en nueva pestaña
                  </a>
                </div>
              </object>
            )}

            {!error && tipo === 'excel' && (
              <div className="text-center py-10">
                <a
                  href={previewUrl}
                  download={`${titulo.toLowerCase()}.xlsx`}
                  className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
                >
                  Descargar Excel
                </a>
              </div>
            )}
          </Motion.div>
        </Motion.div>
      )}
    </AnimatePresence>
  );
}