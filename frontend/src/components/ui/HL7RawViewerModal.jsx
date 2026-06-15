import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { AnimatePresence, motion as Motion } from 'framer-motion';

const HL7RawViewerModal = ({ isOpen, onClose, resultado }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <Motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-slate-900 w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden border border-slate-700"
          >
            <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-900">
              <div className="flex items-center gap-3">
                <div className="bg-indigo-500/10 p-2 rounded-lg">
                  <ExclamationTriangleIcon className="w-6 h-6 text-indigo-400" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Documento HL7 Original</h3>
                  <p className="text-xs text-slate-400 font-mono">Folio: {resultado?.folioOrden}</p>
                </div>
              </div>
              <button 
                onClick={onClose}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6 bg-slate-950 max-h-[70vh] overflow-y-auto">
              <pre className="text-[11px] text-emerald-400 font-mono leading-relaxed whitespace-pre-wrap">
                {resultado?.rawOutput || 'No hay datos crudos disponibles'}
              </pre>
            </div>
            <div className="px-6 py-4 border-t border-slate-800 bg-slate-900 flex justify-end">
              <button 
                onClick={onClose}
                className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold transition-all text-sm"
              >
                Cerrar Visor
              </button>
            </div>
          </Motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default HL7RawViewerModal;
