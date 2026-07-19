import { DocumentMagnifyingGlassIcon, EyeIcon } from '@heroicons/react/24/outline';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import axiosInstance from '@/api/axiosInstance';
import { UIClasses } from '../../../src/styles/UIClasses';
import ModalGeneral from '@/functions/ModalGeneral';

export default function HistorialPacienteModal({ isOpen, onClose, pacienteNombre, onVerPDF }) {
  const [historial, setHistorial] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && pacienteNombre) {
      cargarHistorial();
    }
  }, [isOpen, pacienteNombre]);

  const cargarHistorial = async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.get(`/resultados/historial/${encodeURIComponent(pacienteNombre)}`);
      setHistorial(response.data);
    } catch (error) {
      console.error('Error al cargar historial:', error);
      toast.error('No se pudo cargar el historial del paciente');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalGeneral
      titulo={`📜 Historial Clínico: ${pacienteNombre}`}
      mostrar={isOpen}
      onClose={onClose}
    >
      <div className="space-y-4 py-2">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Consultando expedientes...</p>
          </div>
        ) : historial.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <DocumentMagnifyingGlassIcon className="w-12 h-12 mb-2 opacity-20" />
            <p className="text-sm font-medium">No se encontraron registros previos para este paciente.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
            <AnimatePresence>
              {historial.map((reg, idx) => (
                <Motion.div
                  key={reg._id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm hover:shadow-md transition-all flex items-center justify-between group"
                >
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-black bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded uppercase tracking-tighter">
                        Folio #{reg.folioOrden}
                      </span>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase ${
                        reg.estado === 'VALIDADO' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                      }`}>
                        {reg.estado}
                      </span>
                    </div>
                    <span className="text-sm font-bold text-slate-700">
                      {new Date(reg.createdAt).toLocaleDateString('es-MX', { 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">
                      Equipos: {reg.idMaquina || 'Ingreso Manual'} • {reg.resultados?.length || 0} parámetros
                    </span>
                  </div>

                  <button
                    onClick={() => onVerPDF(reg)}
                    className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 opacity-0 group-hover:opacity-100 transform translate-x-2 group-hover:translate-x-0"
                  >
                    <EyeIcon className="w-4 h-4" />
                    Ver Reporte
                  </button>
                </Motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        <div className="pt-4 border-t border-slate-50 flex justify-end">
          <button
            onClick={onClose}
            className={UIClasses.buttons.secondary}
          >
            Cerrar
          </button>
        </div>
      </div>
    </ModalGeneral>
  );
}



