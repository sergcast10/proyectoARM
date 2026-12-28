import { obtenerLogs } from '@/api/logs';
import { 
  ArrowPathIcon, 
  ClipboardDocumentListIcon, 
  ShieldCheckIcon,
  UserCircleIcon,
  FingerPrintIcon,
  CommandLineIcon
} from '@heroicons/react/24/outline';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { UI } from '@/components/ui/UI';

export default function Logs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 8;

  const cargarLogs = async (page = currentPage, search = filtro) => {
    try {
      setLoading(true);
      const { logs: data, pagination } = await obtenerLogs(page, itemsPerPage, 'action', search);
      setLogs(data);
      setTotalPages(pagination.pages);
      setCurrentPage(pagination.page);
    } catch (error) {
      toast.error('Error al cargar la bitácora');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      cargarLogs(currentPage, filtro);
    }, 500);
    return () => clearTimeout(handler);
  }, [currentPage, filtro]);

  return (
    <UI.Shell
      title="Bitácora de Actividades"
      subtitle="Auditoría de seguridad y monitoreo de acciones de usuarios en tiempo real"
      icon={ShieldCheckIcon}
      searchValue={filtro}
      onSearchChange={(e) => setFiltro(e.target.value)}
      actions={
        <UI.Btn
          variant="secondary"
          icon={ArrowPathIcon}
          onClick={() => cargarLogs()}
          disabled={loading}
        >
          Refrescar Bitácora
        </UI.Btn>
      }
    >
      <UI.Table
        headers={["Fecha / Hora", "Usuario Operador", "Acción Ejecutada", "Dirección IP"]}
        loading={loading}
        isEmpty={logs.length === 0}
        emptyIcon={ClipboardDocumentListIcon}
        emptyMessage="No se han registrado actividades recientes en el sistema"
        pagination={
          <UI.Pagination 
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        }
      >
        {logs.map((log, idx) => (
          <UI.Row key={log._id} index={idx}>
            <UI.Col>
              <div className="flex flex-col">
                <span className="text-sm font-black text-slate-700 tracking-tight">
                  {new Date(log.timestamp).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}
                </span>
                <span className="text-[10px] text-indigo-400 font-black uppercase tracking-widest mt-0.5">
                  {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              </div>
            </UI.Col>
            <UI.Col>
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-white font-black text-xs shadow-lg">
                  {log.nickname ? log.nickname.charAt(0).toUpperCase() : <UserCircleIcon className="w-5 h-5 opacity-40" />}
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-black text-slate-800 uppercase tracking-tight">
                    {log.nickname || 'Usuario del Sistema'}
                  </span>
                  <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Auth: Verificado</span>
                </div>
              </div>
            </UI.Col>
            <UI.Col>
              <div className="flex items-center gap-2">
                <UI.Badge 
                  variant={
                    (log.action || '').toLowerCase().includes('creado') || (log.action || '').toLowerCase().includes('registrado') 
                      ? 'success' 
                      : (log.action || '').toLowerCase().includes('eliminado') || (log.action || '').toLowerCase().includes('borrado')
                      ? 'danger'
                      : 'info'
                  }
                  text={log.action || 'Acción de Sistema'}
                />
                <CommandLineIcon className="w-3.5 h-3.5 text-slate-300" />
              </div>
            </UI.Col>
            <UI.Col className="text-right">
              <div className="flex items-center justify-end gap-2 text-slate-400">
                <FingerPrintIcon className="w-4 h-4 opacity-30" />
                <span className="text-[11px] font-mono font-black text-slate-500 bg-slate-100/50 px-2.5 py-1.5 rounded-xl border border-slate-200/60">
                  {log.ip || 'Localhost / DB'}
                </span>
              </div>
            </UI.Col>
          </UI.Row>
        ))}
      </UI.Table>
    </UI.Shell>
  );
}
