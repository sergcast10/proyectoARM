import { PencilSquareIcon, BeakerIcon } from '@heroicons/react/24/outline';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { listarReportes } from '../api/reportesLaboratorio';
import { UIClasses } from '../styles/UIClasses';

export default function ReportesLaboratorioTab({ onEditReporte, onConnectMachine }) {
  const [reportes, setReportes] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchReportes = async () => {
    setLoading(true);
    try {
      const res = await listarReportes();
      const data = res.data?.data || [];
      setReportes(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
      toast.error('Error al cargar reportes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportes();
  }, []);

  const getStatusBadge = (estado) => {
    const badges = {
      'pendiente': 'bg-yellow-100 text-yellow-800',
      'en_proceso': 'bg-blue-100 text-blue-800',
      'completado': 'bg-green-100 text-green-800',
      'cancelado': 'bg-red-100 text-red-800'
    };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${badges[estado] || 'bg-slate-100 text-slate-800'}`}>
        {estado.replace('_', ' ')}
      </span>
    );
  };

  const styles = UIClasses.tables;

  return (
    <div className={UIClasses.utils.cardWhite + " overflow-hidden mt-6"}>
      <div className={`${loading ? 'overflow-hidden' : 'overflow-x-auto'} min-h-[400px]`}>
        <AnimatePresence mode="wait">
          {loading ? (
            <Motion.div 
              key="loading"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className={UIClasses.utils.loading}
            >
              <div className={UIClasses.utils.spinner + " mb-4"}></div>
              <p className="text-indigo-600 font-bold uppercase tracking-widest text-xs animate-pulse">Cargando reportes...</p>
            </Motion.div>
          ) : reportes.length === 0 ? (
            <Motion.div 
              key="empty"
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center py-20 text-slate-400"
            >
              <p className={UIClasses.text.emptyTitle}>No hay reportes de laboratorio aún</p>
            </Motion.div>
          ) : (
            <Motion.table 
              key="table"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="w-full text-left border-collapse"
            >
              <thead className={styles.thead}>
                <tr>
                  <th className={styles.th}>Fecha</th>
                  <th className={styles.th}>Paciente</th>
                  <th className={styles.th}>Médico Solicitante</th>
                  <th className={styles.th}>Estado</th>
                  <th className={styles.th}>Muestras</th>
                  <th className={styles.th}>Acciones</th>
                </tr>
              </thead>
              <tbody className={styles.body}>
                {reportes.map((rep, idx) => (
                  <Motion.tr 
                    key={rep._id}
                    initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.03 }}
                    className={styles.row}
                  >
                    <td className={styles.cell}>
                      <span className="font-mono text-sm text-slate-600">
                        {new Date(rep.fechaOrden).toLocaleDateString('es-MX')}
                      </span>
                    </td>
                    <td className={styles.cell}>
                      <span className="font-bold text-slate-800">
                        {rep.paciente ? `${rep.paciente.nombre} ${rep.paciente.apellido || rep.paciente.apellidoPaterno || ''}` : 'Desconocido'}
                      </span>
                    </td>
                    <td className={styles.cell}>
                      <span className="text-sm text-slate-600">
                        {rep.medicoSolicitante ? rep.medicoSolicitante.nombre : 'No asignado'}
                      </span>
                    </td>
                    <td className={styles.cell}>
                      {getStatusBadge(rep.estado)}
                    </td>
                    <td className={styles.cell}>
                      <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded">
                        {rep.muestras?.length || 0} tubo(s)
                      </span>
                    </td>
                    <td className={styles.cell}>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => onEditReporte(rep)}
                          className={UIClasses.buttons.actionPrimary}
                          title="Editar Reporte"
                        >
                          <PencilSquareIcon className="w-4 h-4" />
                        </button>
                        
                        {/* Botón LIS: Extraer de Máquina */}
                        {rep.estado !== 'completado' && (
                          <button 
                            onClick={() => onConnectMachine(rep)}
                            className="p-2 bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white rounded-lg transition-all shadow-sm border border-indigo-100"
                            title="Conectar a Analizador (LIS)"
                          >
                            <BeakerIcon className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </Motion.tr>
                ))}
              </tbody>
            </Motion.table>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

