import { useCallback, useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { UIClasses } from '../../src/styles/UIClasses';
import ModalGeneral from '@/functions/ModalGeneral';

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
      scrollable={false}
    >
      <div className={UIClasses.modals.viewport || "flex-1 flex flex-col min-h-[75vh] relative overflow-hidden bg-slate-100/50 rounded-2xl border border-slate-200 shadow-inner"}>
        {loading && (
          <div className={UIClasses.modals.loaderOverlay || "absolute inset-0 flex items-center justify-center bg-white/80 z-20"}>
            <div className="flex flex-col items-center">
              <div className={UIClasses.utils.spinner || "w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"}></div>
              <span className={UIClasses.text.sectionTitle + " text-indigo-700"}>Cargando {tipo.toUpperCase()}...</span>
            </div>
          </div>
        )}

        {!error && tipo === 'pdf' && (
          <object
            data={`${previewUrl}#toolbar=1&navpanes=0&scrollbar=1`}
            type="application/pdf"
            width="100%"
            height="100%"
            className="flex-1 border-none outline-none"
            onLoad={() => setLoading(false)}
            onError={() => {
              setLoading(false);
              setError(true);
            }}
          >
            <div className="flex-1 flex items-center justify-center text-center text-slate-500 p-12">
              <div className="max-w-md">
                <p className={UIClasses.text.title + " mb-6"}>No se pudo cargar el visor de PDF integrado.</p>
                <a 
                  href={previewUrl} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className={UIClasses.buttons.primary}
                >
                  Abrir PDF en nueva pestaña
                </a>
              </div>
            </div>
          </object>
        )}

        {!error && tipo === 'excel' && (
          <div className="flex-1 flex flex-col items-center justify-center p-12">
            <div className={UIClasses.modals.successIconBox || "bg-emerald-100 p-6 rounded-3xl mb-6 shadow-xl shadow-emerald-100/50"}>
              <svg className="w-16 h-16 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className={UIClasses.text.title + " mb-2"}>Reporte Excel listo</h3>
            <p className={UIClasses.text.label + " mb-8"}>El archivo ha sido generado con éxito.</p>
            <a 
              href={previewUrl} 
              download={`${titulo.toLowerCase().replace(/\s+/g, '_')}.xlsx`} 
              className={UIClasses.buttons.success + " !px-10 !py-4"}
            >
              Descargar Reporte Excel
            </a>
          </div>
        )}
      </div>
    </ModalGeneral>
  );
}


