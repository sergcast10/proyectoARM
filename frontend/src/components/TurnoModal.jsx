import { UI } from '@/components/ui/UI';
import { CheckCircleIcon, PrinterIcon, TicketIcon } from '@heroicons/react/24/outline';
import { useEffect, useState, useReducer } from 'react';
import { toast } from 'react-toastify';
import { crearTurno } from '../api/turnos';
import { listaPacientes } from '../api/paciente';
import { listarMedicos } from '../api/medicos';

const getInitialConsultorio = () => {
  return typeof window !== 'undefined' ? (localStorage.getItem('turno_consultorio_activo') || 'Consultorio 5') : 'Consultorio 5';
};

const initialTurnoForm = {
  nombrePaciente: '',
  pacienteId: '',
  medicoId: '',
  servicio: 'Consulta General',
  prioridad: 'normal',
  consultorio: getInitialConsultorio(),
  motivo: '',
  loading: false,
  ticketGenerado: null
};

function turnoReducer(state, action) {
  switch (action.type) {
    case 'SET_FIELD':
      return { ...state, [action.field]: action.value };
    case 'SELECT_PACIENTE':
      return { ...state, pacienteId: action.id, nombrePaciente: action.nombre };
    case 'SET_LOADING':
      return { ...state, loading: action.loading };
    case 'SET_TICKET':
      return {
        ...state,
        ticketGenerado: action.ticket,
        loading: false,
        nombrePaciente: '',
        pacienteId: '',
        medicoId: '',
        servicio: 'Consulta General',
        prioridad: 'normal',
        consultorio: getInitialConsultorio(),
        motivo: ''
      };
    case 'RESET_TICKET':
      return { ...state, ticketGenerado: null };
    default:
      return state;
  }
}

export default function TurnoModal({ isOpen, onClose, onTurnoCreado }) {
  const [formState, dispatch] = useReducer(turnoReducer, initialTurnoForm);
  const {
    nombrePaciente,
    pacienteId,
    medicoId,
    servicio,
    prioridad,
    consultorio,
    motivo,
    loading,
    ticketGenerado
  } = formState;

  const [pacientesList, setPacientesList] = useState([]);
  const [medicosList, setMedicosList] = useState([]);

  useEffect(() => {
    if (isOpen) {
      cargarCatalogos();
      dispatch({ type: 'RESET_TICKET' });
    }
  }, [isOpen]);

  const cargarCatalogos = async () => {
    try {
      const [resPac, resMed] = await Promise.all([
        listaPacientes().catch(() => ({ data: [] })),
        listarMedicos().catch(() => ({ data: [] }))
      ]);
      setPacientesList(resPac.data || []);
      setMedicosList(resMed.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSelectPaciente = (e) => {
    const id = e.target.value;
    let nombre = '';
    if (id) {
      const pac = pacientesList.find(p => p._id === id);
      if (pac) {
        nombre = `${pac.nombre} ${pac.apellidoPaterno || ''}`.trim();
      }
    }
    dispatch({ type: 'SELECT_PACIENTE', id, nombre });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!nombrePaciente.trim()) {
      return toast.warning('Por favor ingresa el nombre del paciente/visitante');
    }

    dispatch({ type: 'SET_LOADING', loading: true });
    try {
      const res = await crearTurno({
        nombrePaciente,
        paciente: pacienteId || null,
        medico: medicoId || null,
        servicio,
        prioridad,
        consultorio,
        motivo
      });
      const nuevo = res.data?.data;
      toast.success('Ticket generado exitosamente');
      onTurnoCreado?.();
      dispatch({ type: 'SET_TICKET', ticket: nuevo });
    } catch (error) {
      console.error(error);
      toast.error('Error al generar el ticket de turno');
      dispatch({ type: 'SET_LOADING', loading: false });
    }
  };

  const handleImprimir = () => {
    window.print();
  };

  return (
    <UI.ModalGeneral
      mostrar={isOpen}
      onClose={onClose}
      titulo={ticketGenerado ? "Ticket Generado con Éxito" : "Generar Ticket de Turno"}
      subtitulo={ticketGenerado ? "Entregue o muestre este comprobante al paciente" : "Asigna un turno de espera para consultorio o servicios de salud"}
      iconoHeader={TicketIcon}
      tamano="3xl"
    >
      {ticketGenerado ? (
        <div className="space-y-6 text-center py-4">
          {/* Estilos CSS específicos para impresora térmica de 80mm al ejecutar window.print() */}
          <style>{`
            @media print {
              body * {
                visibility: hidden !important;
              }
              #ticket-impreso, #ticket-impreso * {
                visibility: visible !important;
              }
              #ticket-impreso {
                position: fixed !important;
                left: 0 !important;
                top: 0 !important;
                width: 78mm !important;
                margin: 0 !important;
                padding: 8mm 4mm !important;
                background: #ffffff !important;
                color: #000000 !important;
                border: none !important;
                box-shadow: none !important;
                font-family: monospace, monospace !important;
                font-size: 12px !important;
                line-height: 1.3 !important;
              }
              @page {
                size: 80mm auto;
                margin: 0;
              }
            }
          `}</style>

          {/* Tarjeta de Ticket Térmico / Comprobante Imprimible */}
          <div
            id="ticket-impreso"
            className="max-w-xs mx-auto p-6 bg-amber-50/50 border-2 border-dashed border-amber-300 rounded-3xl shadow-lg space-y-4 font-mono text-slate-800 relative overflow-hidden"
          >
            <div className="flex justify-center items-center gap-1 text-emerald-600 text-xs font-black uppercase tracking-widest no-print">
              <CheckCircleIcon className="w-5 h-5" /> TICKET EMITIDO
            </div>

            <div className="border-b border-slate-300 pb-3 text-center">
              <span className="text-[11px] uppercase font-black text-black block tracking-widest">LABSYS PRO • CLINICA</span>
              <span className="text-[10px] uppercase text-slate-600 block">Comprobante de Turno</span>
              <span className="text-5xl font-black text-black block tracking-tighter my-3 font-mono">{ticketGenerado.numero}</span>
              <span className="text-sm font-black text-black block uppercase tracking-tight">{ticketGenerado.nombrePaciente}</span>
            </div>

            <div className="text-left text-xs space-y-1.5 text-black border-b border-slate-300 pb-3">
              <p className="flex justify-between"><span className="font-bold uppercase text-[10px] text-slate-600">Servicio:</span> <span className="font-black">{ticketGenerado.servicio}</span></p>
              <p className="flex justify-between"><span className="font-bold uppercase text-[10px] text-slate-600">Prioridad:</span> <span className="font-black uppercase">{ticketGenerado.prioridad}</span></p>
              <p className="flex justify-between"><span className="font-bold uppercase text-[10px] text-slate-600">Destino:</span> <span className="font-black">{ticketGenerado.consultorio}</span></p>
              <p className="flex justify-between"><span className="font-bold uppercase text-[10px] text-slate-600">Hora:</span> <span className="font-black">{new Date(ticketGenerado.fecha || Date.now()).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })} HRS</span></p>
            </div>

            <div className="pt-2 text-center text-[10px] text-black font-bold uppercase tracking-wider">
              Por favor conserve su turno hasta ser llamado en la pantalla TV o altavoz.
            </div>
          </div>

          <div className="flex justify-center gap-3 pt-4 border-t border-slate-100">
            <UI.Btn variant="secondary" onClick={() => dispatch({ type: 'RESET_TICKET' })}>
              Generar Otro Ticket
            </UI.Btn>
            <UI.Btn variant="success" icon={PrinterIcon} onClick={handleImprimir}>
              Imprimir Ticket (80mm)
            </UI.Btn>
            <UI.Btn variant="primary" onClick={onClose}>
              Finalizar y Cerrar
            </UI.Btn>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <UI.ModalSeleccionado title="1. Datos del Paciente / Visitante">
            <div className="col-span-full grid grid-cols-1 md:grid-cols-2 gap-6">
              <UI.Select
                label="Seleccionar Paciente Registrado (Opcional)"
                value={pacienteId}
                onChange={handleSelectPaciente}
                options={[
                  { value: '', label: '-- Visitante Rápido / Sin Registro --' },
                  ...pacientesList.map(p => ({
                    value: p._id,
                    label: `${p.nombre} ${p.apellidoPaterno || ''} (${p.curp || 'Sin CURP'})`
                  }))
                ]}
              />

              <UI.Input
                label="Nombre Completo del Paciente"
                value={nombrePaciente}
                onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'nombrePaciente', value: e.target.value })}
                placeholder="Ej. María López Hernández"
                required
              />
            </div>
          </UI.ModalSeleccionado>

          <UI.ModalSeleccionado title="2. Asignación y Prioridad">
            <div className="col-span-full grid grid-cols-1 md:grid-cols-2 gap-6">
              <UI.Select
                label="Servicio Solicitado"
                value={servicio}
                onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'servicio', value: e.target.value })}
                options={[
                  { value: 'Consulta General', label: 'Consulta General' },
                  { value: 'Especialidad', label: 'Consulta Especialista' },
                  { value: 'Laboratorio', label: 'Toma de Muestras / Laboratorio' },
                  { value: 'Urgencias', label: 'Valoración / Urgencias' },
                  { value: 'Revisión', label: 'Revisión de Estudios / Receta' }
                ]}
              />

              <UI.Select
                label="Nivel de Prioridad"
                value={prioridad}
                onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'prioridad', value: e.target.value })}
                options={[
                  { value: 'normal', label: '🟢 Normal' },
                  { value: 'preferencial', label: '🟡 Preferencial (Adulto Mayor / Embarazada)' },
                  { value: 'alta', label: '🔴 Alta Prioridad (Urgencia Mediata)' }
                ]}
              />

              <UI.Select
                label="Médico Asignado (Opcional)"
                value={medicoId}
                onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'medicoId', value: e.target.value })}
                options={[
                  { value: '', label: '-- Cualquier Médico Disponible --' },
                  ...medicosList.map(m => ({
                    value: m._id,
                    label: `Dr. ${m.nombre} (${m.especialidad || 'General'})`
                  }))
                ]}
              />

              <UI.Select
                label="Consultorio / Destino"
                value={consultorio}
                onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'consultorio', value: e.target.value })}
                options={[
                  { value: 'Consultorio 1', label: 'Consultorio 1' },
                  { value: 'Consultorio 2', label: 'Consultorio 2' },
                  { value: 'Consultorio 3', label: 'Consultorio 3' },
                  { value: 'Consultorio 4', label: 'Consultorio 4' },
                  { value: 'Consultorio 5', label: 'Consultorio 5' },
                  { value: 'Consultorio 6', label: 'Consultorio 6' },
                  { value: 'Módulo de Triage', label: 'Módulo de Triage (Urgencias)' },
                  { value: 'Módulo Toma de Muestras', label: 'Módulo Toma de Muestras (Laboratorio)' },
                  { value: 'Gabinete de Imagenología', label: 'Gabinete de Imagenología (Rayos X)' },
                  { value: 'Caja y Facturación', label: 'Caja y Facturación' }
                ]}
              />

              <div className="col-span-full">
                <UI.Input
                  label="Motivo o Observación Corta"
                  value={motivo}
                  onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'motivo', value: e.target.value })}
                  placeholder="Ej. Chequeo de presión arterial"
                />
              </div>
            </div>
          </UI.ModalSeleccionado>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <UI.Btn variant="secondary" onClick={onClose} type="button">
              Cancelar
            </UI.Btn>
            <UI.Btn variant="primary" type="submit" disabled={loading} icon={TicketIcon}>
              {loading ? 'Generando Ticket...' : 'Generar Ticket'}
            </UI.Btn>
          </div>
        </form>
      )}
    </UI.ModalGeneral>
  );
}
