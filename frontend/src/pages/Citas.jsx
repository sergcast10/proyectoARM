import { 
  CalendarDaysIcon, 
  PlusIcon, 
  UserIcon, 
  MapPinIcon, 
  IdentificationIcon, 
  CheckCircleIcon, 
  XCircleIcon, 
  ClockIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline';
import { UI } from '@/components/ui/UI';
import { useEffect, useState, useMemo } from 'react';
import { toast } from 'react-toastify';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { citaSchema } from '@/validators/CitaValidator';
import { listarCitas, crearCita, cambiarEstadoCita } from '@/api/citas';
import { listarMedicos } from '@/api/medicos';
import { listaPacientes } from '@/api/paciente';
import CitasCalendario from '@/components/CitasCalendario';
import { UIClasses } from '@/styles/UIClasses';

export default function Citas() {
  const [citas, setCitas] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [pacientes, setPacientes] = useState([]);
  const [selectedPacienteId, setSelectedPacienteId] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [loading, setLoading] = useState(false);
  const [rol] = useState((localStorage.getItem('rol') || 'paciente').toLowerCase());
  const [activeTab, setActiveTab] = useState('agendar');
  const [searchTerm, setSearchTerm] = useState("");

  // Form states
  const [showModal, setShowModal] = useState(false);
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

  const handleAgendar = async (data) => {
    try {
      const payload = {
        medico: selectedMedico._id,
        fechaHora: data.fechaHora,
        motivoVisita: data.motivoVisita
      };

      if (rol !== 'paciente') {
        if (!selectedPacienteId) {
          return toast.error('Debe seleccionar un paciente para agendar la cita');
        }
        payload.paciente = selectedPacienteId;
      }

      await crearCita(payload);
      toast.success('Cita programada correctamente');
      setShowModal(false);
      reset();
      setSelectedPacienteId('');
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

  const filteredMedicos = useMemo(() => {
    return medicos.filter(m => 
      m.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.especialidad?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [medicos, searchTerm]);

  const filteredCitas = useMemo(() => {
    if (statusFilter === 'todos') return citas;
    return citas.filter(c => c.estado === statusFilter);
  }, [citas, statusFilter]);

  return (
    <UI.Shell
      title="Agenda Médica"
      subtitle="Gestiona tus consultas y turnos médicos de forma inteligente"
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
          { id: 'calendario', label: 'Vista Calendario', icon: CalendarDaysIcon }
        ]}
      />

      <UI.AnimatePresence mode="wait">
        {activeTab === 'calendario' && (
          <UI.AnimatedBox key="calendario" animation="entrance">
            <CitasCalendario 
              citas={citas} 
              medicos={medicos} 
              rol={rol}
              onStatusChange={handleStatusChange}
              onAgendarConMedico={(m) => { setSelectedMedico(m); setShowModal(true); }}
            />
          </UI.AnimatedBox>
        )}

        {activeTab === 'agendar' && (
          <UI.Grid key="agendar" md={2} lg={3} gap={6} animation="entrance">
            {filteredMedicos.map((m) => (
              <div key={m._id} className={UIClasses.citas.doctorCard}>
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
                <div className="mt-4 space-y-2 relative z-10 text-[11px] text-slate-500 font-bold uppercase tracking-wider">
                  <div className="flex items-center gap-2">
                    <MapPinIcon className="w-3.5 h-3.5 text-indigo-400" />
                    <span className="truncate">{m.direccionConsultorio || 'Consultorio General'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <IdentificationIcon className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Cédula: {m.cedulaProfesional || 'En trámite'}</span>
                  </div>
                </div>
                <UI.Btn
                  onClick={() => { setSelectedMedico(m); setShowModal(true); }}
                  className="w-full mt-6"
                  variant="primary"
                >
                  Agendar Cita
                </UI.Btn>
              </div>
            ))}
            {filteredMedicos.length === 0 && (
              <div className="col-span-full py-20 text-center text-slate-400">
                <MagnifyingGlassIcon className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p className="font-black uppercase tracking-widest text-sm">No se encontraron médicos</p>
              </div>
            )}
          </UI.Grid>
        )}

        {activeTab === 'mis-citas' && (
          <UI.AnimatedBox key="mis-citas" animation="entrance">
            <div className="flex gap-2 mb-4">
              {['todos', 'pendiente', 'confirmada', 'cancelada', 'atendida'].map(st => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all ${statusFilter === st ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100' : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'}`}
                >
                  {st}
                </button>
              ))}
            </div>

            <UI.Table
              headers={["Fecha y Hora", rol === 'medico' ? "Paciente" : "Médico", "Motivo de Visita", "Estado", "Acciones"]}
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
                    title={rol === 'medico' ? `${cita.paciente?.nombre || 'Paciente'} ${cita.paciente?.apellidoPaterno || ''}` : cita.medico?.nombre}
                    desc={rol === 'medico' ? 'Paciente Registrado' : cita.medico?.especialidad}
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
      </UI.AnimatePresence>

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
                    <div>
                      <UI.Label variant="small" required>Paciente</UI.Label>
                      <select
                        value={selectedPacienteId}
                        onChange={(e) => setSelectedPacienteId(e.target.value)}
                        className="w-full text-xs font-medium bg-white border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 outline-none"
                        required
                      >
                        <option value="">Seleccione un paciente...</option>
                        {pacientes.map(p => (
                          <option key={p._id} value={p._id}>
                            {p.nombre} {p.apellidoPaterno || p.apellido || ''} {p.curp ? `(${p.curp})` : ''}
                          </option>
                        ))}
                      </select>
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
                  <UI.Btn onClick={() => { setShowModal(false); reset(); setSelectedPacienteId(''); }} variant="secondary" className="flex-1 py-4">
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
    </UI.Shell>
  );
}
