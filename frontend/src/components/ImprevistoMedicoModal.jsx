import { useState } from 'react';
import { 
  ClockIcon, 
  ExclamationTriangleIcon, 
  XMarkIcon, 
  UserIcon,
  SparklesIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';
import { UI } from '@/components/ui/UI';
import { toast } from 'react-toastify';
import { notificarImprevistoWhatsApp } from '@/api/citas';

export default function ImprevistoMedicoModal({ 
  isOpen, 
  onClose, 
  medicos = [], 
  medicoIdInicial = '',
  onNotificado = () => {} 
}) {
  const [medicoId, setMedicoId] = useState(medicoIdInicial || (medicos[0]?._id || ''));
  const [tipo, setTipo] = useState('demora'); // 'demora' | 'cancelacion'
  const [minutosDemora, setMinutosDemora] = useState(30);
  const [motivoPersonalizado, setMotivoPersonalizado] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const medicoSeleccionado = medicos.find(m => String(m._id) === String(medicoId)) || medicos[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!medicoId && !medicoSeleccionado?._id) {
      toast.error('Debe seleccionar un médico');
      return;
    }

    setLoading(true);
    try {
      const res = await notificarImprevistoWhatsApp(medicoId || medicoSeleccionado?._id, {
        tipo,
        minutosDemora: tipo === 'demora' ? Number(minutosDemora) : 0,
        motivoPersonalizado
      });

      toast.success(res.data?.message || 'Aviso de imprevisto enviado a los pacientes por WhatsApp');
      onNotificado();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.error || 'Error al enviar aviso por WhatsApp');
    } finally {
      setLoading(false);
    }
  };

  const footer = (
    <div className="flex items-center justify-end gap-3">
      <UI.Btn type="button" variant="secondary" onClick={onClose} disabled={loading}>
        Cancelar
      </UI.Btn>
      <UI.Btn 
        type="submit" 
        form="formImprevisto" 
        variant={tipo === 'cancelacion' ? 'danger' : 'warning'} 
        loading={loading}
        className="flex items-center gap-2"
      >
        <SparklesIcon className="w-4 h-4" />
        {tipo === 'cancelacion' ? 'Avisar Cancelación a Pacientes' : 'Avisar Retraso por WhatsApp'}
      </UI.Btn>
    </div>
  );

  return (
    <UI.ModalGeneral
      mostrar={isOpen}
      onClose={onClose}
      titulo="🚨 Reportar Imprevisto / Retraso de Médico"
      tamano="2xl"
      footer={footer}
    >
      <form id="formImprevisto" onSubmit={handleSubmit} className="space-y-6">
        {/* Selección de Médico */}
        <div>
          <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-2">
            Médico Afectado
          </label>
          <UI.Select
            value={medicoId || medicoSeleccionado?._id || ''}
            onChange={(e) => setMedicoId(e.target.value)}
            placeholder="-- Seleccionar Médico --"
            options={medicos.map(m => ({
              value: m._id,
              label: `Dr(a). ${m.nombre} ${m.apellidoPaterno || ''} (${m.especialidad || 'General'})`.trim()
            }))}
          />
        </div>

        {/* Tipo de Imprevisto */}
        <div>
          <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-2">
            Tipo de Situación
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setTipo('demora')}
              className={`p-4 rounded-2xl border text-left transition-all ${
                tipo === 'demora'
                  ? 'bg-amber-50/80 border-amber-300 ring-2 ring-amber-500/20 shadow-sm'
                  : 'bg-white border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2.5 text-amber-700 font-bold text-xs">
                <ClockIcon className="w-5 h-5" />
                <span>Retraso / Demora</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                El médico llegará tarde a consulta. Se avisa el tiempo estimado a los pacientes.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTipo('cancelacion')}
              className={`p-4 rounded-2xl border text-left transition-all ${
                tipo === 'cancelacion'
                  ? 'bg-rose-50/80 border-rose-300 ring-2 ring-rose-500/20 shadow-sm'
                  : 'bg-white border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2.5 text-rose-700 font-bold text-xs">
                <ExclamationTriangleIcon className="w-5 h-5" />
                <span>Cancelación por Urgencia</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                No podrá consultar hoy. Se avisa y ofrece reprogramación prioritaria.
              </p>
            </button>
          </div>
        </div>

        {/* Selector de Minutos de Demora (si aplica) */}
        {tipo === 'demora' && (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <label className="block text-xs font-black uppercase tracking-wider text-slate-700">
              Tiempo Estimado de Retraso
            </label>
            <div className="flex flex-wrap gap-2">
              {[15, 30, 45, 60, 90, 120].map(mins => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setMinutosDemora(mins)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all ${
                    minutosDemora === mins
                      ? 'bg-amber-600 text-white shadow-md shadow-amber-600/30'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  ~{mins >= 60 ? `${mins / 60} hr` : `${mins} min`}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Motivo Personalizado u Observación */}
        <div>
          <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1">
            Motivo o Nota Opcional para los Pacientes
          </label>
          <textarea
            rows={2}
            placeholder={
              tipo === 'demora' 
                ? 'Ej. Atención médica de urgencia en quirófano...' 
                : 'Ej. Motivos de fuerza mayor no contemplados...'
            }
            value={motivoPersonalizado}
            onChange={(e) => setMotivoPersonalizado(e.target.value)}
            className="w-full text-xs p-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        {/* Vista Previa del Mensaje de WhatsApp */}
        <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-emerald-950 space-y-2">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-800">
            <SparklesIcon className="w-4 h-4 text-emerald-600" />
            <span>Vista Previa del WhatsApp que recibirán los pacientes de hoy</span>
          </div>
          <div className="p-3 bg-white rounded-xl border border-emerald-100 text-xs text-slate-700 space-y-1 font-mono shadow-sm">
            <p className="font-bold text-slate-900">
              {tipo === 'demora' ? '👨‍⚕️ AVISO DE SU CITA MÉDICA DE HOY' : '👨‍⚕️ AVISO IMPORTANTE DE SU CONSULTA MÉDICA'}
            </p>
            <p>Estimado(a) *[Nombre del Paciente]*,</p>
            <p>
              {tipo === 'demora'
                ? `Le informamos que el *Dr(a). ${medicoSeleccionado?.nombre || 'Especialista'}* presenta un retraso aproximado de *~${minutosDemora} minutos*.`
                : `Le informamos que por un imprevisto médico, el *Dr(a). ${medicoSeleccionado?.nombre || 'Especialista'}* no podrá atender consultas el día de hoy.`}
            </p>
            {motivoPersonalizado && <p className="italic text-slate-500">📋 Nota: {motivoPersonalizado}</p>}
            <p className="text-[11px] text-slate-400">
              {tipo === 'demora' 
                ? 'Agradecemos enormemente su comprensión y paciencia. 🏥' 
                : 'Su cita ha sido registrada para reprogramación prioritaria sin costo. 🏥'}
            </p>
          </div>
        </div>
      </form>
    </UI.ModalGeneral>
  );
}
