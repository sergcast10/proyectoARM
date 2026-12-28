import { 
  BeakerIcon, 
  MagnifyingGlassIcon, 
  EyeIcon, 
  ArrowPathIcon,
  CheckCircleIcon,
  ClockIcon,
  ArrowTopRightOnSquareIcon,
  DocumentArrowDownIcon
} from '@heroicons/react/24/outline';
import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { listarReportes } from '../api/reportesLaboratorio';
import { UI } from '@/components/ui/UI';
import { UIClasses } from '@/styles/UIClasses';

export default function ReportesLaboratorioTab({ onEditReporte, onConnectMachine, onPreviewPDF }) {
  const navigate = useNavigate();
  const [reportes, setReportes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');

  const fetchReportes = async () => {
    setLoading(true);
    try {
      const res = await listarReportes();
      const data = res.data?.data || [];
      setReportes(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
      toast.error('Error al cargar reportes y resultados de laboratorio');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportes();
  }, []);

  const filteredReportes = useMemo(() => {
    return reportes.filter(rep => {
      const matchStatus = statusFilter === 'todos' || 
        rep.estado === statusFilter || 
        (statusFilter === 'completado' && (rep.estado === 'validada' || rep.estado === 'completado')) ||
        (statusFilter === 'resultados_listos' && rep.estado === 'resultados_listos');

      const pacienteNombre = rep.paciente ? `${rep.paciente.nombre || ''} ${rep.paciente.apellido || rep.paciente.apellidoPaterno || ''}`.toLowerCase() : '';
      const medicoNombre = rep.medicoSolicitante ? (rep.medicoSolicitante.nombre || '').toLowerCase() : '';
      const folio = (rep.folioOrden || '').toLowerCase();
      const estudio = (rep.estudio || '').toLowerCase();

      const term = searchTerm.toLowerCase();
      const matchSearch = pacienteNombre.includes(term) || medicoNombre.includes(term) || folio.includes(term) || estudio.includes(term);
      return matchStatus && matchSearch;
    });
  }, [reportes, searchTerm, statusFilter]);

  return (
    <div className="space-y-4 mt-6">
      {/* 🔍 Barra de Búsqueda y Filtros de Estado */}
      <div className={UIClasses.reportesLaboratorioTab.searchBar}>
        <div className="relative w-full md:w-80">
          <UI.Input
            placeholder="Buscar por folio, paciente o estudio..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            iconLeft={<MagnifyingGlassIcon className="w-4 h-4 text-slate-400" />}
          />
        </div>

        <div className="flex flex-wrap gap-2 w-full md:w-auto items-center">
          {[
            { id: 'todos', label: 'Todos los Registros' },
            { id: 'pendiente', label: 'Pendientes de Muestra' },
            { id: 'en_proceso', label: 'En Máquina (LIS)' },
            { id: 'resultados_listos', label: 'Resultados Listos' },
            { id: 'completado', label: 'Validados' }
          ].map(st => (
            <button
              key={st.id}
              onClick={() => setStatusFilter(st.id)}
              className={`${UIClasses.reportesLaboratorioTab.statusButtonBase} ${
                statusFilter === st.id 
                  ? UIClasses.reportesLaboratorioTab.statusButtonActive
                  : UIClasses.reportesLaboratorioTab.statusButtonInactive
              }`}
            >
              {st.label}
            </button>
          ))}
          
          <UI.Btn
            onClick={fetchReportes}
            variant="secondary"
            icon={ArrowPathIcon}
            title="Recargar lista"
            size="sm"
          />
        </div>
      </div>

      {/* 📋 Tabla de Reportes estandarizada con UI Design System */}
      <UI.Table
        headers={["Folio / Fecha", "Paciente", "Estudio Clínico", "Médico Solicitante", "Estado LIS", "Acciones"]}
        loading={loading}
        isEmpty={filteredReportes.length === 0}
        emptyIcon={BeakerIcon}
        emptyMessage="No se encontraron órdenes ni reportes de laboratorio"
      >
        {filteredReportes.map((rep, idx) => {
          const tieneResultado = Boolean(rep.resultadoId || rep.resultadoLIS);
          const estaValidado = rep.estado === 'completado' || rep.estado === 'validada';

          return (
            <UI.Row key={rep._id || idx} index={idx}>
              {/* Folio y Fecha */}
              <UI.TD_TitleDesc
                title={rep.folioOrden || `LAB-${idx+1}`}
                desc={new Date(rep.fechaOrden || rep.createdAt || Date.now()).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })}
              />

              {/* Paciente */}
              <UI.TD_TitleDesc
                title={rep.paciente ? `${rep.paciente.nombre || 'Paciente General'} ${rep.paciente.apellido || rep.paciente.apellidoPaterno || ''}`.trim() : 'Paciente General'}
                desc={rep.paciente?.curp ? `CURP: ${rep.paciente.curp}` : (rep.paciente?.telefono ? `Tel: ${rep.paciente.telefono}` : 'Sin datos extra')}
              />

              {/* Estudio Clínico */}
              <UI.TD_TitleDesc
                icon={BeakerIcon}
                title={rep.estudio || 'Análisis Clínico'}
                desc={tieneResultado ? 'Analizado por Equipo LIS' : 'Pendiente de Procesamiento'}
              />

              {/* Médico Solicitante */}
              <UI.TD_TitleDesc
                title={rep.medicoSolicitante?.nombre || 'Dr. Solicitante'}
                desc={rep.medicoSolicitante?.especialidad || 'Médico Tratante'}
              />

              {/* Estado LIS */}
              <UI.Col>
                <div className="space-y-1">
                  <UI.TD_Badge
                    label={
                      estaValidado ? 'Validado y Firmado' :
                      rep.estado === 'resultados_listos' ? 'Resultados Listos' :
                      rep.estado === 'en_proceso' ? 'En Máquina (LIS)' : 'Pendiente'
                    }
                    variant={
                      estaValidado ? 'success' :
                      rep.estado === 'resultados_listos' ? 'primary' :
                      rep.estado === 'en_proceso' ? 'warning' : 'neutral'
                    }
                  />
                  {tieneResultado && (
                    <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                      <CheckCircleIcon className="w-3 h-3" /> Datos del Analizador
                    </span>
                  )}
                </div>
              </UI.Col>

              {/* Acciones */}
              <UI.TD_Actions
                actions={[
                  ...(onPreviewPDF ? [{
                    icon: DocumentArrowDownIcon,
                    onClick: () => onPreviewPDF(rep),
                    title: "Ver / Descargar PDF Oficial de Resultados"
                  }] : []),
                  {
                    icon: ArrowTopRightOnSquareIcon,
                    onClick: () => navigate('/monitoreo-resultados'),
                    title: "Supervisar Muestra en Analizadores LIS"
                  },
                  ...(!tieneResultado && onConnectMachine ? [{
                    icon: BeakerIcon,
                    onClick: () => onConnectMachine(rep),
                    title: "Despachar a Analizador Físico"
                  }] : [])
                ]}
              />
            </UI.Row>
          );
        })}
      </UI.Table>
    </div>
  );
}
