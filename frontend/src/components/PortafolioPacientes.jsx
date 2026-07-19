import { ArrowPathIcon, FolderIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import axiosInstance from '../api/axiosInstance';
import { UIClasses } from '../styles/UIClasses';
import HistorialPacienteModal from './ui/HistorialPacienteModal';

export default function PortafolioPacientes() {
  const [pacientes, setPacientes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [selectedPaciente, setSelectedPaciente] = useState('');
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const cargarPortafolios = async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.get('/resultados/portafolio/resumen');
      setPacientes(response.data);
    } catch (error) {
      console.error('Error al cargar portafolios:', error);
      toast.error('No se pudieron cargar los portafolios de pacientes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarPortafolios();
  }, []);

  const openHistory = (paciente) => {
    setSelectedPaciente(paciente);
    setIsHistoryModalOpen(true);
  };

  const pacientesFiltrados = pacientes.filter(p => 
    p.paciente && p.paciente.toLowerCase().includes(busqueda.toLowerCase())
  );

  const handleVerPDF = async (resultado) => {
    try {
      const response = await axiosInstance.get(`/resultados/vistaprevia/${resultado._id}`, {
        responseType: 'blob'
      });
      const file = new Blob([response.data], { type: 'application/pdf' });
      const fileURL = URL.createObjectURL(file);
      window.open(fileURL, '_blank');
    } catch (error) {
      toast.error('Error al generar la vista previa del reporte');
    }
  };

  return (
    <div className="py-6 space-y-6">
      <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="relative w-full max-w-md">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar paciente por nombre..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
          />
        </div>
        <button 
          onClick={cargarPortafolios}
          className={UIClasses.buttons.secondary}
          disabled={loading}
        >
          <ArrowPathIcon className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        <AnimatePresence>
          {loading ? (
             <div className="col-span-full flex justify-center py-12">
               <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
             </div>
          ) : pacientesFiltrados.length === 0 ? (
            <div className="col-span-full text-center py-12 text-slate-400">
              <FolderIcon className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p className="font-bold">No se encontraron portafolios</p>
              <p className="text-sm">Aún no hay resultados para este paciente.</p>
            </div>
          ) : (
            pacientesFiltrados.map((p, idx) => (
              <Motion.div
                key={p.paciente || idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm hover:shadow-md hover:border-indigo-300 transition-all cursor-pointer group flex flex-col justify-between h-full"
                onClick={() => openHistory(p.paciente)}
              >
                <div>
                  <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mb-3 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                    <FolderIcon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-slate-800 text-lg uppercase tracking-tight line-clamp-2">
                    {p.paciente}
                  </h3>
                </div>
                
                <div className="mt-4 pt-4 border-t border-slate-100 flex justify-between items-center text-sm">
                  <div className="flex flex-col">
                    <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Estudios</span>
                    <span className="font-black text-indigo-600">{p.totalEstudios}</span>
                  </div>
                  <div className="flex flex-col text-right">
                    <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Último</span>
                    <span className="font-bold text-slate-600">
                      {new Date(p.ultimoEstudio).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                </div>
              </Motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      <HistorialPacienteModal 
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        pacienteNombre={selectedPaciente}
        onVerPDF={handleVerPDF}
      />
    </div>
  );
}
