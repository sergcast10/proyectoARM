import { 
  CalendarDaysIcon, 
  PlusIcon, 
  UserIcon, 
  MapPinIcon, 
  IdentificationIcon, 
  CheckCircleIcon, 
  XCircleIcon, 
  ClockIcon,
  MagnifyingGlassIcon,
  DocumentTextIcon,
  CheckBadgeIcon,
  SparklesIcon,
  BellAlertIcon,
  ArrowTopRightOnSquareIcon
} from '@heroicons/react/24/outline';
import { UI } from '@/components/ui/UI';
import { useEffect, useState, useMemo } from 'react';
import { toast } from 'react-toastify';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { citaSchema } from '@/validators/CitaValidator';
import { 
  listarCitas, 
  crearCita, 
  cambiarEstadoCita, 
  reprogramarCita,
  obtenerHistorialMedico,
  enviarAgendaDoctorWhatsApp,
  reenviarWhatsAppCita
} from '@/api/citas';
import { listarMedicos } from '@/api/medicos';
import { listaPacientes } from '@/api/paciente';
import CitasCalendario from '@/components/CitasCalendario';
import RecetaViewModal from '@/components/RecetaViewModal';
import ImprevistoMedicoModal from '@/components/ImprevistoMedicoModal';
import { UIClasses } from '@/styles/UIClasses';

export default function Citas() {
  const [citas, setCitas] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [pacientes, setPacientes] = useState([]);
  const [selectedPacienteId, setSelectedPacienteId] = useState('');
  const [sinPacienteRegistrado, setSinPacienteRegistrado] = useState(false);
  const [nombrePacienteRapido, setNombrePacienteRapido] = useState('');
  const [telefonoPacienteRapido, setTelefonoPacienteRapido] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [tipoCitaFilter, setTipoCitaFilter] = useState('todas');
  const [loading, setLoading] = useState(false);
  const [rol] = useState((localStorage.getItem('rol') || 'paciente').toLowerCase());
  const [activeTab, setActiveTab] = useState(rol === 'medico' ? 'mis-citas' : 'agendar');
  const [searchTerm, setSearchTerm] = useState("");

  // Estado para Historial Clínico de Pacientes por Médico
  const [medicoHistorialId, setMedicoHistorialId] = useState('');
  const [historialData, setHistorialData] = useState({ citas: [], recetas: [], metricas: {} });
  const [busquedaHistorial, setBusquedaHistorial] = useState('');
  const [cargandoHistorial, setCargandoHistorial] = useState(false);
  const [recetaSeleccionada, setRecetaSeleccionada] = useState(null);
  const [isRecetaPreviewOpen, setIsRecetaPreviewOpen] = useState(false);
  const [enviandoWhatsApp, setEnviandoWhatsApp] = useState(false);

  // Enviar agenda del día al doctor por WhatsApp
  const handleEnviarAgendaWhatsApp = async (medicoId = '') => {
    setEnviandoWhatsApp(true);
    try {
      const res = await enviarAgendaDoctorWhatsApp(medicoId);
      toast.success(res.data?.message || 'Agenda enviada por WhatsApp exitosamente');
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.error || 'Error al enviar agenda por WhatsApp');
    } finally {
      setEnviandoWhatsApp(false);
    }
  };

  // Reenviar notificación de cita a paciente y doctor
  const handleReenviarWhatsAppCita = async (citaId) => {
    try {
      const res = await reenviarWhatsAppCita(citaId);
      toast.success(res.data?.message || 'Notificación de WhatsApp enviada con éxito');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al enviar WhatsApp');
    }
  };


  // Form states
  const [showModal, setShowModal] = useState(false);
  const [showImprevistoModal, setShowImprevistoModal] = useState(false);
  const [selectedMedico, setSelectedMedico] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(citaSchema),
    defaultValues: {
      fechaHora: '',
      motivoVisita: ''
    }
  });

  const fetchCitas = async () => {
    setLoading(true);
    try {
      const res = await listarCitas();
      setCitas(res.data.data || []);
    } catch (error) {
      toast.error('Error al cargar citas');
    } finally {
      setLoading(false);
    }
  };

  const fetchHistorialMedico = async (mId = '') => {
    setCargandoHistorial(true);
    try {
      const res = await obtenerHistorialMedico(mId);
      if (res.data?.data) {
        setHistorialData(res.data.data);
      }
    } catch (error) {
      console.warn("Error al cargar historial médico:", error.message);
    } finally {
      setCargandoHistorial(false);
    }
  };

  const fetchMedicos = async () => {
    try {
      const res = await listarMedicos();
      setMedicos(res.data.data || res.data || []);
    } catch (error) {
      toast.error('Error al cargar catálogo de médicos');
    }
  };

  const fetchPacientes = async () => {
    try {
      const res = await listaPacientes('', '');
      setPacientes(res.data?.data || res.data || []);
    } catch (error) {
      console.error('Error al cargar catálogo de pacientes:', error);
    }
  };

  useEffect(() => {
    fetchCitas();
    fetchMedicos();
    if (rol !== 'paciente') {
      fetchPacientes();
    }
  }, [rol]);

  const cerrarModalAgendar = () => {
    setShowModal(false);
    reset();
    setSelectedPacienteId('');
    setSinPacienteRegistrado(false);
    setNombrePacienteRapido('');
    setTelefonoPacienteRapido('');
  };

  const handleAgendar = async (data) => {
    try {
      const payload = {
        medico: selectedMedico._id,
        fechaHora: data.fechaHora,
        motivoVisita: data.motivoVisita
      };

      if (rol !== 'paciente') {
        if (sinPacienteRegistrado) {
          if (!nombrePacienteRapido || !nombrePacienteRapido.trim()) {
            return toast.error('Debe ingresar el nombre del paciente para la cita rápida');
          }
          payload.pacienteNombre = nombrePacienteRapido.trim();
          if (telefonoPacienteRapido && telefonoPacienteRapido.trim()) {
            payload.pacienteTelefono = telefonoPacienteRapido.trim();
          }
        } else {
          if (!selectedPacienteId) {
            return toast.error('Debe seleccionar un paciente o activar la opción de cita sin expediente');
          }
          payload.paciente = selectedPacienteId;
        }
      }

      await crearCita(payload);
      toast.success('Cita programada correctamente');
      cerrarModalAgendar();
      fetchCitas();
      setActiveTab('mis-citas');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Error al agendar la cita');
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await cambiarEstadoCita(id, newStatus);
      toast.success(`Cita ${newStatus === 'confirmada' ? 'confirmada' : 'cancelada'}`);
      fetchCitas();
    } catch (error) {
      toast.error('Error al actualizar el estado de la cita');
    }
  };

  const handleReprogramarCita = async (citaId, nuevaFechaHora) => {
    try {
      const res = await reprogramarCita(citaId, nuevaFechaHora);
      toast.success(res.data?.message || 'Cita reprogramada con éxito');
      fetchCitas();
    } catch (error) {
      toast.error(error.response?.data?.message || error.response?.data?.error || 'Error al reprogramar la cita');
    }
  };

  const filteredMedicos = useMemo(() => {
    return medicos.filter(m => 
      m.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.especialidad?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [medicos, searchTerm]);

  const citasHoyCount = useMemo(() => {
    const hoy = new Date().toDateString();
    return citas.filter(c => new Date(c.fechaHora).toDateString() === hoy && c.estado !== 'cancelada').length;
  }, [citas]);

  const filteredCitas = useMemo(() => {
    return citas.filter(c => {
      // Estado
      if (statusFilter === 'hoy') {
        const hoy = new Date().toDateString();
        if (new Date(c.fechaHora).toDateString() !== hoy || c.estado === 'cancelada') return false;
      } else if (statusFilter !== 'todos' && c.estado !== statusFilter) {
        return false;
      }

      // Tipo de cita (con expediente vs rápida)
      if (tipoCitaFilter === 'con_expediente' && !c.pacienteId) return false;
      if (tipoCitaFilter === 'rapidas' && c.pacienteId) return false;

      return true;
    });
  }, [citas, statusFilter, tipoCitaFilter]);

  useEffect(() => {
    if (activeTab === 'historial-medico') {
      fetchHistorialMedico(medicoHistorialId);
    }
  }, [activeTab, medicoHistorialId]);

  return (
    <UI.Shell
      title="Agenda y Consultas Médicas"
      subtitle="Gestiona tus citas, turnos y el historial clínico de pacientes atendidos"
      icon={CalendarDaysIcon}
      searchValue={activeTab === 'agendar' ? searchTerm : ""}
      onSearchChange={activeTab === 'agendar' ? (e) => setSearchTerm(e.target.value) : undefined}
    >
      <UI.NavTabs 
        active={activeTab} 
        onChange={setActiveTab}
        tabs={[
          { id: 'agendar', label: 'Directorio / Agendar', icon: PlusIcon },
          { id: 'mis-citas', label: rol === 'medico' ? 'Mi Agenda' : 'Mis Citas', icon: CalendarDaysIcon },
          { id: 'historial-medico', label: '👨‍⚕️ Pacientes Atendidos', icon: IdentificationIcon },
          { id: 'calendario', label: 'Vista Calendario', icon: CalendarDaysIcon }
        ]}
      />

      {citasHoyCount > 0 && statusFilter !== 'hoy' && (
        <UI.Alert
          variant="warning"
          icon={BellAlertIcon}
          title="🔔 Aviso de Citas para Hoy"
          description={`Tienes ${citasHoyCount} paciente(s) con cita programada para hoy.`}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <UI.Btn 
                size="sm" 
                variant="warning" 
                onClick={() => { 
                  setActiveTab('mis-citas'); 
                  setStatusFilter('hoy'); 
                  toast.info(`📅 Mostrando ${citasHoyCount} cita(s) programada(s) para hoy`);
                  setTimeout(() => {
                    document.getElementById('tabla-citas-container')?.scrollIntoView({ behavior: 'smooth' });
                  }, 100);
                }}
              >
                Ver Agenda de Hoy
              </UI.Btn>
              {(rol === 'medico' || rol === 'admin') && (
                <UI.Btn
                  size="sm"
                  variant="success"
                  onClick={() => handleEnviarAgendaWhatsApp(medicoHistorialId || '')}
                  loading={enviandoWhatsApp}
                >
                  📱 Enviar Agenda por WhatsApp al Doctor
                </UI.Btn>
              )}
            </div>
          }
        />
      )}

      <UI.AnimatePresence mode="wait">
        {activeTab === 'calendario' && (
          <UI.AnimatedBox key="calendario" animation="entrance">
            <CitasCalendario 
              citas={citas} 
              medicos={medicos} 
              rol={rol}
              onStatusChange={handleStatusChange}
              onReprogramarCita={handleReprogramarCita}
              onAgendarConMedico={(m) => { setSelectedMedico(m); setShowModal(true); }}
            />
          </UI.AnimatedBox>
        )}

        {activeTab === 'agendar' && (
          <UI.Grid key="agendar" md={2} lg={3} gap={6} animation="entrance">
            {filteredMedicos.map((m) => (
              <UI.Card key={m._id} className={UIClasses.citas.doctorCard}>
                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                  <IdentificationIcon className="w-24 h-24" />
                </div>
                <div className="flex items-start justify-between relative z-10">
                  <div className={UIClasses.citas.doctorIconWrapper}>
                    <UserIcon className={UIClasses.layout.iconLargeInner} />
                  </div>
                  <UI.Badge text="Disponible" variant="success" />
                </div>
                <div className="mt-6 relative z-10">
                  <h3 className={UIClasses.citas.doctorTitle}>{m.nombre}</h3>
                  <p className={UIClasses.citas.doctorSub}>{m.especialidad}</p>
                </div>
                <UI.Stack gap={2} className="mt-4 relative z-10 text-[11px] text-slate-500 font-bold uppercase tracking-wider">
                  <div className="flex items-center gap-2">
                    <MapPinIcon className="w-3.5 h-3.5 text-indigo-400" />
                    <span className="truncate">{m.direccionConsultorio || 'Consultorio General'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <IdentificationIcon className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Cédula: {m.cedulaProfesional || 'En trámite'}</span>
                  </div>
                </UI.Stack>
                <UI.Btn
                  onClick={() => { setSelectedMedico(m); setShowModal(true); }}
                  className="w-full mt-6"
                  variant="primary"
                >
                  Agendar Cita
                </UI.Btn>
              </UI.Card>
            ))}
            {filteredMedicos.length === 0 && (
              <UI.EmptyState 
                icon={MagnifyingGlassIcon}
                title="No se encontraron médicos"
                subtitle="Intenta con otro término de búsqueda o especialidad"
                className="col-span-full"
              />
            )}
          </UI.Grid>
        )}

        {activeTab === 'mis-citas' && (
          <UI.AnimatedBox id="tabla-citas-container" key="mis-citas" animation="entrance">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex flex-wrap gap-2 items-center">
                {['todos', 'hoy', 'pendiente', 'confirmada', 'cancelada', 'atendida'].map(st => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all ${statusFilter === st ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100' : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'}`}
                  >
                    {st === 'hoy' ? '📅 Citas de Hoy' : st}
                  </button>
                ))}

                {/* Selector de Tipo de Cita */}
                <div className="flex items-center gap-1.5 ml-1 bg-white px-2.5 py-1 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Tipo:</span>
                  <select
                    value={tipoCitaFilter}
                    onChange={(e) => setTipoCitaFilter(e.target.value)}
                    className="text-xs font-bold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
                  >
                    <option value="todas">Todas las citas</option>
                    <option value="con_expediente">📁 Con expediente</option>
                    <option value="rapidas">⚡ Citas rápidas</option>
                  </select>
                </div>
              </div>

              {(rol === 'medico' || rol === 'admin') && (
                <div className="flex flex-wrap items-center gap-2">
                  <UI.Btn
                    size="sm"
                    variant="danger"
                    onClick={() => setShowImprevistoModal(true)}
                    className="shadow-sm font-bold text-xs"
                  >
                    🚨 Avisar Retraso / Imprevisto
                  </UI.Btn>
                  <UI.Btn
                    size="sm"
                    variant="success"
                    onClick={() => handleEnviarAgendaWhatsApp(medicoHistorialId || '')}
                    loading={enviandoWhatsApp}
                    className="shadow-sm font-bold text-xs"
                  >
                    📱 Enviar Agenda de Hoy
                  </UI.Btn>
                </div>
              )}
            </div>

            <UI.Table
              tableId="tabla-citas"
              showQuickFilter={true}
              quickFilterPlaceholder="Filtrar citas en pantalla..."
              headers={["Fecha y Hora", rol === 'paciente' ? "Médico" : (rol === 'medico' ? "Paciente" : "Paciente / Médico"), "Motivo de Visita", "Estado", "Acciones"]}
              loading={loading}
              isEmpty={filteredCitas.length === 0}
              emptyIcon={CalendarDaysIcon}
              emptyMessage="No hay citas programadas en esta vista"
            >
              {filteredCitas.map((cita, idx) => (
                <UI.Row key={cita._id} index={idx}>
                  <UI.TD_TitleDesc 
                    title={new Date(cita.fechaHora).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}
                    desc={`${new Date(cita.fechaHora).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })} HRS`}
                  />
                  <UI.TD_TitleDesc 
                    icon={UserIcon}
                    title={
                      rol === 'medico' 
                        ? (cita.paciente ? `${cita.paciente.nombre} ${cita.paciente.apellidoPaterno || ''}`.trim() : (cita.pacienteNombre || 'Paciente Sin Registrar'))
                        : rol === 'paciente'
                          ? (cita.medico?.nombre || 'Médico Asignado')
                          : (cita.paciente ? `${cita.paciente.nombre} ${cita.paciente.apellidoPaterno || ''}`.trim() : (cita.pacienteNombre || 'Sin expediente'))
                    }
                    desc={
                      rol === 'medico' 
                        ? (cita.paciente ? 'Paciente Registrado' : `Cita Rápida ${cita.pacienteTelefono ? `• ${cita.pacienteTelefono}` : ''}`) 
                        : rol === 'paciente'
                          ? (cita.medico?.especialidad || 'Consulta')
                          : `Dr(a). ${cita.medico?.nombre || 'Sin asignar'} (${cita.medico?.especialidad || 'General'})`
                    }
                  />
                  <UI.Col>
                    <p className="text-xs text-slate-600 font-medium line-clamp-1 max-w-[240px] italic">
                      "{cita.motivoVisita || 'Sin motivo especificado'}"
                    </p>
                  </UI.Col>
                  <UI.TD_Badge 
                    label={cita.estado}
                    variant={
                      cita.estado === 'confirmada' ? 'success' :
                       cita.estado === 'pendiente' ? 'warning' :
                      cita.estado === 'cancelada' ? 'danger' : 'gray'
                    }
                  />
                  <UI.TD_Actions 
                    actions={[
                      ...((rol === 'medico' || rol === 'admin') && cita.estado === 'pendiente' ? [
                        { icon: CheckCircleIcon, onClick: () => handleStatusChange(cita._id, 'confirmada'), title: "Confirmar Cita" },
                        { icon: XCircleIcon, onClick: () => handleStatusChange(cita._id, 'cancelada'), variant: "actionDanger", title: "Rechazar Cita" }
                      ] : []),
                      ...((rol === 'medico' || rol === 'admin') ? [
                        { icon: SparklesIcon, onClick: () => handleReenviarWhatsAppCita(cita._id), title: "Reenviar Aviso WhatsApp (Paciente y Doctor)", variant: "actionSuccess" }
                      ] : []),
                      ...(rol === 'paciente' && cita.estado === 'pendiente' ? [
                        { label: 'Cancelar', onClick: () => handleStatusChange(cita._id, 'cancelada'), variant: "actionDanger" }
                      ] : [])
                    ]}
                  />
                </UI.Row>
              ))}
            </UI.Table>
          </UI.AnimatedBox>
        )}

        {activeTab === 'historial-medico' && (
          <UI.AnimatedBox key="historial-medico" animation="entrance" className="space-y-6">
            {/* Barra de Filtro de Médico y Búsqueda */}
            <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                <div className="p-2.5 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <IdentificationIcon className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight">Historial de Consultas Atendidas</h4>
                  <p className="text-[11px] font-bold text-slate-400">Expedientes y recetas emitidas por facultativo</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                {medicos.length > 0 && (
                  <div className="w-full sm:w-64">
                    <UI.Select
                      value={medicoHistorialId}
                      onChange={(e) => setMedicoHistorialId(e.target.value)}
                      placeholder="👨‍⚕️ Todos los Médicos"
                      options={[
                        { value: "", label: "👨‍⚕️ Todos los Médicos" },
                        ...medicos.map(m => ({
                          value: m._id,
                          label: `Dr(a). ${m.nombre} (${m.especialidad || 'General'})`
                        }))
                      ]}
                    />
                  </div>
                )}
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Buscar paciente o diagnóstico..."
                    value={busquedaHistorial}
                    onChange={(e) => setBusquedaHistorial(e.target.value)}
                    className="pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full sm:w-64"
                  />
                  <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                </div>
              </div>
            </div>

            {/* Tarjetas de Métricas de Consultas */}
            <UI.Grid cols={4}>
              <div className="p-5 rounded-3xl bg-gradient-to-br from-indigo-500/10 via-indigo-500/5 to-transparent border border-indigo-500/20">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-indigo-500">Total Consultas</span>
                  <div className="p-1.5 rounded-xl bg-indigo-500/20 text-indigo-600">
                    <CalendarDaysIcon className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl font-black text-slate-800">{historialData.metricas?.totalCitas || 0}</p>
                <p className="text-[11px] text-slate-400 font-medium">Registradas en el sistema</p>
              </div>

              <div className="p-5 rounded-3xl bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent border border-emerald-500/20">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-500">Pacientes Atendidos</span>
                  <div className="p-1.5 rounded-xl bg-emerald-500/20 text-emerald-600">
                    <CheckBadgeIcon className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl font-black text-slate-800">{historialData.metricas?.atendidasCount || 0}</p>
                <p className="text-[11px] text-slate-400 font-medium">Consultas concluidas</p>
              </div>

              <div className="p-5 rounded-3xl bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-500">En Espera / Hoy</span>
                  <div className="p-1.5 rounded-xl bg-amber-500/20 text-amber-600">
                    <ClockIcon className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl font-black text-slate-800">{historialData.metricas?.hoyCount || 0}</p>
                <p className="text-[11px] text-slate-400 font-medium">{historialData.metricas?.enEsperaCount || 0} pendientes</p>
              </div>

              <div className="p-5 rounded-3xl bg-gradient-to-br from-purple-500/10 via-purple-500/5 to-transparent border border-purple-500/20">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-purple-500">Recetas Emitidas</span>
                  <div className="p-1.5 rounded-xl bg-purple-500/20 text-purple-600">
                    <DocumentTextIcon className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl font-black text-slate-800">{historialData.metricas?.recetasEmitidasCount || 0}</p>
                <p className="text-[11px] text-slate-400 font-medium">Prescripciones digitales</p>
              </div>
            </UI.Grid>

            {/* Tabla de Pacientes Atendidos */}
            <UI.Table
              headers={["Fecha Atención", "Paciente", "Médico Tratante", "Motivo / Diagnóstico", "Estado", "Receta"]}
              loading={cargandoHistorial}
              isEmpty={(historialData.citas || []).filter(c => {
                const term = busquedaHistorial.toLowerCase();
                const pac = `${c.paciente?.nombre || ''} ${c.paciente?.apellidoPaterno || ''}`.toLowerCase();
                const mot = (c.motivoVisita || '').toLowerCase();
                return pac.includes(term) || mot.includes(term);
              }).length === 0}
              emptyIcon={UserIcon}
              emptyMessage="No hay consultas registradas para este criterio"
            >
              {(historialData.citas || [])
                .filter(c => {
                  const term = busquedaHistorial.toLowerCase();
                  const pac = `${c.paciente?.nombre || ''} ${c.paciente?.apellidoPaterno || ''}`.toLowerCase();
                  const mot = (c.motivoVisita || '').toLowerCase();
                  return pac.includes(term) || mot.includes(term);
                })
                .map((c, idx) => {
                  const recetaAsociada = (historialData.recetas || []).find(r => 
                    r.paciente?._id === c.paciente?._id || r.paciente === c.paciente?._id
                  );
                  return (
                    <UI.Row key={c._id} index={idx}>
                      <UI.TD_TitleDesc 
                        title={new Date(c.fechaHora).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })}
                        desc={`${new Date(c.fechaHora).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })} HRS`}
                      />
                      <UI.TD_TitleDesc 
                        icon={UserIcon}
                        title={`${c.paciente?.nombre || 'Paciente'} ${c.paciente?.apellidoPaterno || ''}`}
                        desc={c.paciente?.curp ? `CURP: ${c.paciente.curp}` : (c.paciente?.telefono ? `Tel: ${c.paciente.telefono}` : 'Sin teléfono')}
                      />
                      <UI.TD_TitleDesc 
                        title={c.medico?.nombre ? `Dr(a). ${c.medico.nombre}` : 'Médico General'}
                        desc={c.medico?.especialidad || 'Consulta Externa'}
                      />
                      <UI.Col>
                        <p className="text-xs text-slate-700 font-medium line-clamp-1 max-w-[220px]">
                          {c.motivoVisita || 'Consulta Médica'}
                        </p>
                        {c.paciente?.alergias && c.paciente.alergias !== 'Ninguna' && (
                          <span className="text-[10px] text-red-500 font-bold">⚠️ Alergia: {c.paciente.alergias}</span>
                        )}
                      </UI.Col>
                      <UI.TD_Badge 
                        label={c.estado}
                        variant={
                          c.estado === 'atendida' ? 'success' :
                          c.estado === 'confirmada' ? 'info' :
                          c.estado === 'pendiente' ? 'warning' : 'gray'
                        }
                      />
                      <UI.Col>
                        {recetaAsociada ? (
                          <UI.Btn 
                            size="sm" 
                            variant="secondary" 
                            icon={DocumentTextIcon}
                            onClick={() => { setRecetaSeleccionada(recetaAsociada); setIsRecetaPreviewOpen(true); }}
                          >
                            Ver Receta
                          </UI.Btn>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Sin receta</span>
                        )}
                      </UI.Col>
                    </UI.Row>
                  );
                })}
            </UI.Table>
          </UI.AnimatedBox>
        )}
      </UI.AnimatePresence>

      {/* Modal de Vista Previa de Receta */}
      {isRecetaPreviewOpen && recetaSeleccionada && (
        <RecetaViewModal 
          isOpen={isRecetaPreviewOpen}
          onClose={() => { setIsRecetaPreviewOpen(false); setRecetaSeleccionada(null); }}
          receta={recetaSeleccionada}
        />
      )}

      {/* Modal para agendar (Glassmorphic) */}
      <UI.AnimatePresence>
        {showModal && (
          <div className={UIClasses.modals.overlay}>
            <UI.AnimatedBox animation="modal" className={UIClasses.modals.container + " max-w-md"}>
              <div className="p-8 bg-gradient-to-br from-indigo-600 to-indigo-700 text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-10">
                  <CalendarDaysIcon className="w-32 h-32" />
                </div>
                <div className="relative z-10">
                  <h2 className={UIClasses.text.pageTitle + " text-white"}>Agendar Consulta</h2>
                  <p className="text-indigo-100 text-sm font-bold mt-1 opacity-80 italic">Con el {selectedMedico?.nombre}</p>
                </div>
              </div>
              
              <form onSubmit={handleSubmit(handleAgendar)} className="p-8 space-y-6">
                <div className="space-y-4">
                  {rol !== 'paciente' && (
                    <div className="space-y-3 p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200/80">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                          <UserIcon className="w-4 h-4 text-indigo-600" />
                          Paciente de la consulta
                        </span>
                        <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-indigo-600 select-none hover:text-indigo-700">
                          <input
                            type="checkbox"
                            checked={sinPacienteRegistrado}
                            onChange={(e) => setSinPacienteRegistrado(e.target.checked)}
                            className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                          />
                          Sin expediente (Cita rápida)
                        </label>
                      </div>

                      {sinPacienteRegistrado ? (
                        <div className="space-y-3 pt-1">
                          <UI.Input 
                            label="Nombre del paciente *"
                            placeholder="Ej: Juan Pérez Martínez"
                            value={nombrePacienteRapido}
                            onChange={(e) => setNombrePacienteRapido(e.target.value)}
                            required
                          />
                          <UI.Input 
                            label="Teléfono / WhatsApp (Opcional)"
                            placeholder="Ej: 8671234567"
                            value={telefonoPacienteRapido}
                            onChange={(e) => setTelefonoPacienteRapido(e.target.value)}
                          />
                          <p className="text-[11px] text-slate-500 italic">
                            💡 No es necesario registrar expediente completo en este momento.
                          </p>
                        </div>
                      ) : (
                        <UI.Select
                          label="Seleccionar Paciente *"
                          value={selectedPacienteId}
                          onChange={(e) => setSelectedPacienteId(e.target.value)}
                          placeholder="Seleccione un paciente..."
                          options={[
                            { value: "", label: "Seleccione un paciente..." },
                            ...pacientes.map(p => ({
                              value: p._id,
                              label: `${p.nombre} ${p.apellidoPaterno || p.apellido || ''} ${p.curp ? `(${p.curp})` : ''}`
                            }))
                          ]}
                        />
                      )}
                    </div>
                  )}

                  <UI.Input 
                    type="datetime-local" 
                    label="¿Cuándo quieres ir?"
                    required
                    iconLeft={<ClockIcon className="w-5 h-5 text-indigo-400/50" />}
                    error={errors.fechaHora?.message}
                    {...register('fechaHora')}
                  />
                  
                  <div>
                    <UI.Label variant="small" required>¿Cuál es el motivo?</UI.Label>
                    <textarea 
                      required 
                      placeholder="Ej: Dolor abdominal, chequeo general, etc."
                      className={`${UIClasses.forms.textarea} ${errors.motivoVisita ? 'border-red-300 focus:border-red-500 focus:ring-red-100' : ''}`}
                      {...register('motivoVisita')}
                    />
                    {errors.motivoVisita && (
                      <p className="text-[10px] font-black text-red-500 mt-2 flex items-center gap-1.5 uppercase tracking-widest">
                        {errors.motivoVisita.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex gap-4 pt-4">
                  <UI.Btn onClick={cerrarModalAgendar} variant="secondary" className="flex-1 py-4">
                    Regresar
                  </UI.Btn>
                  <UI.Btn type="submit" variant="primary" className="flex-1 py-4 shadow-xl shadow-indigo-100" disabled={isSubmitting}>
                    {isSubmitting ? 'Confirmando...' : 'Confirmar Cita'}
                  </UI.Btn>
                </div>
              </form>
            </UI.AnimatedBox>
          </div>
        )}
      </UI.AnimatePresence>

      <ImprevistoMedicoModal
        isOpen={showImprevistoModal}
        onClose={() => setShowImprevistoModal(false)}
        medicos={medicos}
        medicoIdInicial={medicoHistorialId}
        onNotificado={fetchCitas}
      />
    </UI.Shell>
  );
}
