import { DocumentMagnifyingGlassIcon, EyeIcon } from '@heroicons/react/24/outline';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import axiosInstance from '@/api/axiosInstance';
import { UI } from '@/components/ui/UI';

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
      setHistorial(response.data || []);
    } catch (error) {
      console.error('Error al cargar historial:', error);
      toast.error('No se pudo cargar el historial del paciente');
    } finally {
      setLoading(false);
    }
  };

  return (
    <UI.ModalGeneral
      titulo={`📜 Historial Clínico: ${pacienteNombre}`}
      mostrar={isOpen}
      onClose={onClose}
      tamano="3xl"
      footer={
        <div className="flex justify-end w-full">
          <UI.Btn variant="secondary" onClick={onClose}>
            Cerrar Expediente
          </UI.Btn>
        </div>
      }
    >
      <UI.Stack gap={4} className="py-2">
        {loading ? (
          <UI.LoadingState text="Consultando expedientes del paciente..." />
        ) : historial.length === 0 ? (
          <UI.EmptyState 
            icon={DocumentMagnifyingGlassIcon} 
            title="Sin expedientes previos"
            subtitle="No se encontraron resultados de laboratorio previos para este paciente."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 max-h-[55vh] overflow-y-auto pr-2 custom-scrollbar">
            <UI.AnimatePresence>
              {historial.map((reg, idx) => (
                <UI.AnimatedBox
                  key={reg._id}
                  animation="slide"
                  className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm hover:shadow-md transition-all flex items-center justify-between group"
                >
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2 mb-1">
                      <UI.Badge variant="mono" text={`Folio #${reg.folioOrden}`} />
                      <UI.Badge 
                        variant={reg.estado === 'VALIDADO' ? 'success' : 'warning'}
                        text={reg.estado} 
                      />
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

                  <UI.Btn
                    size="sm"
                    variant="primary"
                    icon={EyeIcon}
                    onClick={() => onVerPDF(reg)}
                  >
                    Ver Reporte
                  </UI.Btn>
                </UI.AnimatedBox>
              ))}
            </UI.AnimatePresence>
          </div>
        )}
      </UI.Stack>
    </UI.ModalGeneral>
  );
}
