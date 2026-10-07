import { useCallback, useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { 
  ArrowTopRightOnSquareIcon, 
  ArrowDownTrayIcon, 
  DocumentTextIcon, 
  XMarkIcon 
} from '@heroicons/react/24/outline';
import { UIClasses } from '@/styles/UIClasses';
import { UI } from '@/components/ui/UI';

/**
 * 👁️ VistaPreviaModal (Arquitectura UI Unificada)
 * Visor interactivo y robusto para previsualizar PDFs y archivos generados.
 */
export default function VistaPreviaModal({
  visible,
  isOpen,
  mostrar,
  onClose,
  previewUrl,
  pdfUrl,
  url,
  tipo = 'pdf',
  titulo = 'Documento'
}) {
  const isVisible = visible !== undefined ? visible : (isOpen !== undefined ? isOpen : mostrar);
  const activeUrl = previewUrl || pdfUrl || url || '';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const handleClose = useCallback(() => {
    if (activeUrl?.startsWith('blob:')) {
      // Dejar un delay antes de revocar para no romper descargas activas
      setTimeout(() => URL.revokeObjectURL(activeUrl), 500);
    }
    setLoading(true);
    setError(false);
    if (typeof onClose === 'function') onClose();
  }, [activeUrl, onClose]);

  useEffect(() => {
    if (isVisible && activeUrl) {
      setLoading(false);
      setError(false);
    }
  }, [isVisible, activeUrl]);

  return (
    <UI.ModalGeneral
      titulo={`Vista previa: ${titulo} (${tipo.toUpperCase()})`}
      mostrar={!!isVisible}
      onClose={handleClose}
      tamano="6xl"
      scrollable={false}
      contentClassName="p-3 md:p-4 bg-white flex flex-col flex-1 min-h-0"
      footer={
        <UI.Flex justify="between" items="center" className="w-full">
          <UI.Flex items="center" gap={2}>
            <DocumentTextIcon className="w-5 h-5 text-indigo-600" />
            <span className="text-xs text-slate-600 font-bold hidden sm:inline">
              Visor de Documentos LabSysPro
            </span>
          </UI.Flex>

          <UI.Flex items="center" gap={2}>
            {activeUrl && (
              <>
                <a
                  href={activeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 transition-all shadow-xs cursor-pointer"
                >
                  <ArrowTopRightOnSquareIcon className="w-4 h-4 text-slate-500" />
                  <span>Abrir en Pestaña</span>
                </a>

                <a
                  href={activeUrl}
                  download={`${titulo.toLowerCase().replace(/\s+/g, '_')}.${tipo === 'excel' ? 'xlsx' : 'pdf'}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-all shadow-sm shadow-indigo-200 cursor-pointer"
                >
                  <ArrowDownTrayIcon className="w-4 h-4" />
                  <span>Descargar</span>
                </a>
              </>
            )}

            <UI.Btn type="button" onClick={handleClose} variant="secondary">
              Cerrar
            </UI.Btn>
          </UI.Flex>
        </UI.Flex>
      }
    >
      <div className="w-full h-[64vh] max-h-[calc(90vh-175px)] min-h-[360px] relative overflow-hidden bg-slate-100/70 rounded-2xl border border-slate-200 shadow-inner flex flex-col">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-20">
            <div className="flex flex-col items-center">
              <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-3"></div>
              <span className="text-xs font-black text-indigo-700 uppercase tracking-wider">
                Cargando {tipo.toUpperCase()}...
              </span>
            </div>
          </div>
        )}

        {!error && tipo === 'pdf' && activeUrl && (
          <iframe
            src={`${activeUrl}#toolbar=1&navpanes=0`}
            title={`Vista previa de ${titulo}`}
            className="w-full h-full border-none flex-1 rounded-2xl"
            onLoad={() => setLoading(false)}
            onError={() => {
              setLoading(false);
              setError(true);
            }}
          />
        )}

        {!error && tipo === 'excel' && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="bg-emerald-100 p-5 rounded-3xl mb-4 shadow-lg shadow-emerald-100/50">
              <svg className="w-12 h-12 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-base font-black text-slate-800 mb-1">Reporte Excel Generado</h3>
            <p className="text-xs text-slate-500 mb-6 max-w-sm">
              El archivo en formato Excel se encuentra listo para descargar o abrir.
            </p>
            {activeUrl && (
              <a 
                href={activeUrl} 
                download={`${titulo.toLowerCase().replace(/\s+/g, '_')}.xlsx`} 
                className={UIClasses.buttons.primary}
              >
                <ArrowDownTrayIcon className="w-4 h-4 mr-2" />
                Descargar Archivo Excel
              </a>
            )}
          </div>
        )}

        {error && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <p className="text-sm font-bold text-red-600 mb-4">No se pudo visualizar el archivo incrustado.</p>
            {activeUrl && (
              <a 
                href={activeUrl} 
                target="_blank" 
                rel="noopener noreferrer" 
                className={UIClasses.buttons.primary}
              >
                Abrir archivo en nueva ventana
              </a>
            )}
          </div>
        )}
      </div>
    </UI.ModalGeneral>
  );
}
