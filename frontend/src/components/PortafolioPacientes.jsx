import { UI } from '@/components/ui/UI';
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

  const styles = UIClasses.portafolioPacientes;

  return (
    <div className="py-6 space-y-6">
      <div className={styles.searchBar}>
        <div className="relative w-full max-w-md">
          <UI.Input
            placeholder="Buscar paciente por nombre..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            iconLeft={<MagnifyingGlassIcon className="w-5 h-5 text-slate-400" />}
          />
        </div>
        <UI.Btn onClick={cargarPortafolios} variant="secondary" disabled={loading} icon={ArrowPathIcon}>
          Actualizar
        </UI.Btn>
      </div>

      <div className={styles.grid}>
        <AnimatePresence>
          {loading ? (
             <div className="col-span-full flex justify-center py-12">
               <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
             </div>
          ) : pacientesFiltrados.length === 0 ? (
            <div className={styles.emptyState}>
              <FolderIcon className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p className={styles.emptyTitle}>No se encontraron portafolios</p>
              <p className={styles.emptySubtitle}>Aún no hay resultados para este paciente.</p>
            </div>
          ) : (
            pacientesFiltrados.map((p, idx) => (
              <Motion.div
                key={p._id || `${p.paciente || 'paciente'}-${idx}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className={styles.card}
                onClick={() => openHistory(p.paciente)}
              >
                <div>
                  <div className={styles.iconBox}>
                    <FolderIcon className="w-5 h-5" />
                  </div>
                  <h3 className={styles.title}>
                    {p.paciente}
                  </h3>
                </div>
                
                <div className={styles.metaRow}>
                  <div className="flex flex-col">
                    <span className={styles.metaLabel}>Estudios</span>
                    <span className={styles.metaValue}>{p.totalEstudios}</span>
                  </div>
                  <div className="flex flex-col text-right">
                    <span className={styles.metaLabel}>Último</span>
                    <span className={styles.metaValueDate}>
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
