import React, { useEffect, useState, useRef, useMemo } from 'react';
import { 
  SpeakerWaveIcon, 
  CheckCircleIcon, 
  SparklesIcon, 
  ExclamationTriangleIcon, 
  ShieldExclamationIcon, 
  ShieldCheckIcon,
  MicrophoneIcon, 
  LightBulbIcon,
  PencilSquareIcon,
  MagnifyingGlassIcon,
  UserIcon,
  XMarkIcon,
  TrashIcon
} from '@heroicons/react/24/outline';
import { procesarAudioAmbientalIA } from '../api/recetas';
import { listaPacientes } from '../api/paciente';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { UI } from '@/components/ui/UI';
import { UIClasses } from '@/styles/UIClasses';
import { hablarTextoNatural, detenerVoz } from '@/utils/speechHelper';

// 🎙️ Función de síntesis de voz a nivel de módulo
const reproducirVozIA = (texto) => {
  hablarTextoNatural(texto, { rate: 0.98, pitch: 1.0 });
};

// Helper para calcular la edad
const calcularEdad = (fechaNacimiento) => {
  if (!fechaNacimiento) return null;
  const nacimiento = new Date(fechaNacimiento);
  if (isNaN(nacimiento.getTime())) return null;
  const hoy = new Date();
  let edad = hoy.getFullYear() - nacimiento.getFullYear();
  const m = hoy.getMonth() - nacimiento.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) {
    edad--;
  }
  return edad > 0 ? `${edad} años` : 'Menor de 1 año';
};

// 🌊 Subcomponente: Visualizador de Ondas de Audio Reactivo en Tiempo Real
function WaveformVisualizer({ isListening, bars = [], volume = 0 }) {
  if (!isListening) return null;

  const defaultBars = [10, 14, 20, 28, 18, 35, 24, 40, 20, 36, 42, 28, 38, 22, 34, 26, 16, 30, 18, 12];
  const activeBars = bars.length > 0 ? bars : defaultBars;

  return (
    <div className="flex flex-col items-center gap-2 my-2">
      {/* Espectro de barras dinámicas conectadas al micrófono */}
      <div className="flex items-center justify-center gap-1.5 h-16 py-2 px-5 bg-slate-900/90 rounded-2xl border border-indigo-500/40 shadow-inner backdrop-blur-md">
        {activeBars.map((height, i) => (
          <span
            key={i}
            className="w-1.5 rounded-full transition-all duration-75"
            style={{
              height: `${Math.max(6, height)}px`,
              background: height > 32 
                ? 'linear-gradient(to top, #6366f1, #a855f7, #ec4899)' 
                : height > 18 
                ? 'linear-gradient(to top, #4f46e5, #818cf8)' 
                : '#6366f1',
              boxShadow: height > 25 ? '0 0 10px rgba(168, 85, 247, 0.7)' : 'none'
            }}
          />
        ))}
      </div>

      {/* Indicador de Nivel de Entrada Acústica */}
      <div className="flex items-center gap-2 text-[11px] font-mono font-bold text-slate-500">
        <span className={`w-2 h-2 rounded-full ${volume > 5 ? 'bg-emerald-500 animate-ping' : 'bg-slate-400'}`} />
        <span>Micrófono:</span>
        <span className={`px-1.5 py-0.2 rounded font-black ${volume > 15 ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
          {volume}%
        </span>
        {volume > 5 && (
          <span className="text-[10px] text-emerald-600 font-sans font-bold">
            (Voz detectada)
          </span>
        )}
      </div>
    </div>
  );
}

// 🛡️ Subcomponente: Selector de Paciente Integrado
function SelectorPacienteAmbiental({ paciente, onSelectPaciente, pacientesDisponibles = [] }) {
  const [busqueda, setBusqueda] = useState('');
  const [mostrarDropdown, setMostrarDropdown] = useState(false);
  const [listaLocal, setListaLocal] = useState(pacientesDisponibles);
  const [cargandoPacientes, setCargandoPacientes] = useState(false);

  useEffect(() => {
    if (pacientesDisponibles && pacientesDisponibles.length > 0) {
      setListaLocal(pacientesDisponibles);
    } else {
      setCargandoPacientes(true);
      listaPacientes('', '')
        .then(res => setListaLocal(res.data?.data || res.data || []))
        .catch(() => {})
        .finally(() => setCargandoPacientes(false));
    }
  }, [pacientesDisponibles]);

  const pacientesFiltrados = useMemo(() => {
    if (!busqueda.trim()) return listaLocal.slice(0, 10);
    const q = busqueda.toLowerCase().trim();
    return listaLocal
      .filter(p => `${p.nombre || ''} ${p.apellidoPaterno || ''} ${p.curp || ''}`.toLowerCase().includes(q))
      .slice(0, 10);
  }, [listaLocal, busqueda]);

  if (paciente) {
    return (
      <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 flex items-center justify-between flex-wrap gap-3 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white font-black text-sm flex items-center justify-center shadow-sm shrink-0">
            {paciente.nombre?.[0] || 'P'}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 bg-indigo-100/80 px-2 py-0.5 rounded-md">
                Paciente Activo
              </span>
              <span className="text-xs font-black text-slate-800 uppercase truncate">
                {paciente.nombre} {paciente.apellidoPaterno} {paciente.apellidoMaterno || ''}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium mt-0.5">
              <span>{calcularEdad(paciente.fechaNacimiento) || 'Edad N/D'}</span>
              <span>•</span>
              <span className="capitalize">{paciente.genero || 'Género N/E'}</span>
              {paciente.alergias ? (
                <>
                  <span>•</span>
                  <span className="text-rose-700 font-bold bg-rose-100/80 px-1.5 py-0.2 rounded">
                    ⚠️ Alergias: {paciente.alergias}
                  </span>
                </>
              ) : (
                <>
                  <span>•</span>
                  <span className="text-emerald-700 font-medium flex items-center gap-1">
                    <ShieldCheckIcon className="w-3.5 h-3.5" /> Sin alergias registradas
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSelectPaciente(null)}
          className="px-3 py-1.5 rounded-xl border border-indigo-200 bg-white hover:bg-indigo-50 text-indigo-700 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0 shadow-xs active:scale-95"
          title="Cambiar paciente de la consulta"
        >
          <XMarkIcon className="w-3.5 h-3.5 text-indigo-500" /> Cambiar Paciente
        </button>
      </div>
    );
  }

  return (
    <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200/90 text-amber-950 space-y-2.5 shadow-xs">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <ShieldExclamationIcon className="w-5 h-5 text-amber-600 shrink-0" />
          <h4 className="text-xs font-black uppercase tracking-tight text-amber-900">
            Escudo Clínico Inactivo — Selecciona un paciente
          </h4>
        </div>
        <span className="text-[10px] text-amber-700 font-medium">
          Asigna un paciente para contrastar alergias conocidas y calcular dosis pediátrica
        </span>
      </div>

      <div className="relative">
        <div className="relative">
          <MagnifyingGlassIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nombre de paciente o CURP..."
            value={busqueda}
            onFocus={() => setMostrarDropdown(true)}
            onChange={(e) => {
              setBusqueda(e.target.value);
              setMostrarDropdown(true);
            }}
            className="w-full pl-10 pr-4 py-2 bg-white rounded-xl border border-amber-300/80 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
          />
        </div>

        {mostrarDropdown && (
          <div className="absolute z-20 left-0 right-0 mt-1.5 bg-white rounded-2xl border border-slate-200 shadow-xl max-h-48 overflow-y-auto divide-y divide-slate-100 custom-scrollbar">
            {cargandoPacientes ? (
              <div className="p-3 text-center text-xs text-slate-400">Cargando catálogo de pacientes...</div>
            ) : pacientesFiltrados.length === 0 ? (
              <div className="p-3 text-center text-xs text-slate-400">No se encontraron pacientes que coincidan.</div>
            ) : (
              pacientesFiltrados.map(p => (
                <button
                  key={p._id}
                  type="button"
                  onClick={() => {
                    onSelectPaciente(p);
                    setMostrarDropdown(false);
                    setBusqueda('');
                    toast.info(`Escudo Clínico activado para ${p.nombre}`);
                  }}
                  className="w-full text-left px-3.5 py-2.5 hover:bg-indigo-50 flex items-center justify-between transition-colors group cursor-pointer"
                >
                  <div className="min-w-0 pr-2">
                    <span className="text-xs font-bold text-slate-800 uppercase block truncate group-hover:text-indigo-600">
                      {p.nombre} {p.apellidoPaterno} {p.apellidoMaterno || ''}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">
                      {calcularEdad(p.fechaNacimiento) || 'Sin edad'} {p.alergias ? `• Alergias: ${p.alergias}` : ''}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg group-hover:bg-indigo-600 group-hover:text-white transition-colors shrink-0">
                    Seleccionar
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// 🛡️ Subcomponente: Banner de Alerta Clínica del Paciente
function EscudoClinicoBanner({ paciente }) {
  if (!paciente || (!paciente.alergias && !paciente.avisosMedicos)) return null;
  return (
    <UI.Alert
      variant="danger"
      icon={ShieldExclamationIcon}
      title={`Escudo Clínico Activo - Expediente de ${paciente.nombre} ${paciente.apellidoPaterno || ''}`}
      description={
        <div className="space-y-1">
          {paciente.alergias && (
            <p className="text-xs">
              <strong className="font-bold">Alergias Conocidas:</strong> {paciente.alergias}
            </p>
          )}
          {paciente.avisosMedicos && (
            <p className="text-xs">
              <strong className="font-bold">Avisos Médicos:</strong> {paciente.avisosMedicos}
            </p>
          )}
          <p className="text-[10px] mt-1 opacity-80 italic">
            El motor de Gemini IA verificará automáticamente tu dictado contra estas alergias para prevenir reacciones adversas graves.
          </p>
        </div>
      }
    />
  );
}

// 🎙️ Subcomponente: Zona de Micrófono, Visualizador y Subtítulos
function MicZone({ 
  loading, 
  isListening, 
  recordingSeconds = 0, 
  onToggleListening, 
  transcript, 
  setTranscript,
  waveformBars,
  micVolume,
  styles, 
  onEjemploClick,
  onProcesarDictado,
  onLimpiarDictado
}) {
  const formatTiempo = (segundos) => {
    const mins = Math.floor(segundos / 60);
    const secs = segundos % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <UI.Box className={styles.micZoneWrapper}>
      {/* Botón de Micrófono Principal */}
      <UI.AnimatedBox
        as="button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={onToggleListening}
        disabled={loading}
        className={
          isListening ? styles.micButtonListening : 
          loading ? styles.micButtonLoading :
          styles.micButtonIdle
        }
      >
        {loading ? (
          <div className={styles.micLoadingSpinner} />
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={styles.micIcon}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75v3m0 0a2.25 2.25 0 0 0 2.25-2.25V5.25a2.25 2.25 0 0 0-4.5 0v11.25M7.5 14.25v2.25A4.5 4.5 0 0 0 12 21a4.5 4.5 0 0 0 4.5-4.5v-2.25" />
          </svg>
        )}
      </UI.AnimatedBox>

      {/* Estado del Micrófono y Cronómetro */}
      <p className={styles.micStatusText}>
        {loading ? 'Analizando audio y estructurando receta con Gemini...' : 
         isListening ? `🎙️ Escuchando dictado (${formatTiempo(recordingSeconds)})... Pulsa de nuevo para pausar` : 
         transcript ? 'Dictado pausado. Puedes afinar el texto abajo o procesar con IA:' :
         'Presiona el micrófono para hablar con la IA'}
      </p>

      {/* 🌊 Espectro de Audio Reactivo en Tiempo Real */}
      <WaveformVisualizer 
        isListening={isListening} 
        bars={waveformBars} 
        volume={micVolume} 
      />

      {/* 📺 1. Subtítulos en Vivo mientras el médico habla */}
      {isListening && (
        <UI.AnimatedBox
          animation="entrance"
          className="w-full max-w-2xl bg-slate-900/95 text-white rounded-2xl p-4 shadow-xl border border-indigo-500/40 backdrop-blur-md text-left transition-all"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping shrink-0" />
              <span className="text-[11px] font-black uppercase tracking-widest text-indigo-300">
                Dictado en Vivo (Subtítulos)
              </span>
            </div>
            <div className="flex items-center gap-2">
              {micVolume > 5 && (
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-500/30 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Detectando voz
                </span>
              )}
              <span className="text-[10px] font-mono font-bold bg-white/10 px-2 py-0.5 rounded-md text-slate-300">
                {formatTiempo(recordingSeconds)}
              </span>
            </div>
          </div>

          <div className="min-h-[48px] flex items-center">
            {transcript ? (
              <p className="text-sm sm:text-base font-semibold text-slate-100 leading-relaxed">
                "{transcript}"
              </p>
            ) : (
              <p className="text-xs sm:text-sm italic text-slate-400 font-normal leading-relaxed">
                {micVolume > 5 
                  ? "🎙️ Captando señal de voz... Procesando palabras..."
                  : "Habla con naturalidad describiendo los síntomas, diagnóstico o medicamentos..."}
              </p>
            )}
          </div>
        </UI.AnimatedBox>
      )}

      {/* ✏️ 2. Editor del Dictado Pre-IA */}
      {!isListening && transcript && (
        <UI.AnimatedBox
          animation="entrance"
          className="w-full max-w-2xl bg-white rounded-2xl p-4 shadow-md border border-indigo-200 text-left space-y-3"
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <PencilSquareIcon className="w-4 h-4 text-indigo-600" />
              <span className="text-xs font-black uppercase tracking-wider text-slate-700">
                Revisión del Dictado Médico (Editable)
              </span>
            </div>
            <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100">
              Puedes corregir o agregar términos antes de procesar
            </span>
          </div>

          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            disabled={loading}
            rows={3}
            placeholder="Escribe o afina los síntomas, dosis o medicamentos dictados..."
            className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50/50 text-xs sm:text-sm font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition resize-none leading-relaxed"
          />

          <div className="flex items-center justify-between flex-wrap gap-2 pt-1 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleListening}
                disabled={loading}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <MicrophoneIcon className="w-3.5 h-3.5 text-indigo-600" /> Seguir Dictando
              </button>
              <button
                type="button"
                onClick={onLimpiarDictado}
                disabled={loading}
                className="px-2.5 py-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                title="Limpiar texto"
              >
                <TrashIcon className="w-3.5 h-3.5" /> Limpiar
              </button>
            </div>

            <button
              type="button"
              onClick={() => onProcesarDictado(transcript)}
              disabled={loading || !transcript.trim()}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-black text-xs uppercase tracking-wider shadow-md shadow-indigo-200 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <SparklesIcon className="w-4 h-4 text-amber-300" />
              Procesar con Gemini IA
            </button>
          </div>
        </UI.AnimatedBox>
      )}

      {/* 💡 3. Ejemplos Rápidos de Prueba */}
      {!loading && !isListening && !transcript && onEjemploClick && (
        <div className="mt-4 flex flex-col items-center gap-2 max-w-xl text-center">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            Prueba rápida con dictados clínicos de ejemplo:
          </span>
          <div className="flex flex-wrap justify-center gap-2">
            {[
              { label: 'Faringoamigdalitis', text: 'Paciente masculino con dolor intenso de garganta, disfagia y fiebre de 38.5 grados. Prescribo amoxicilina con ácido clavulánico 500 miligramos cada 8 horas.' },
              { label: 'Gastroenteritis aguda', text: 'Paciente femenina con evacuaciones líquidas, dolor abdominal tipo cólico y náuseas. Requiere suero de rehidratación oral y probióticos.' },
              { label: 'Infección urinaria', text: 'Paciente femenina con disuria, polaquiuria y dolor suprapúbico. Iniciar tratamiento con nitrofurantoína 100 miligramos cada 12 horas por 5 días.' }
            ].map((ejemplo, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onEjemploClick(ejemplo.text)}
                className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-lg border border-indigo-200/60 transition-all cursor-pointer shadow-xs hover:scale-105 active:scale-95 flex items-center gap-1"
              >
                <SparklesIcon className="w-3.5 h-3.5 text-indigo-500" />
                {ejemplo.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </UI.Box>
  );
}

// 📊 Subcomponente: Comparación entre Dictado Literal y Sugerencia IA
function AiComparisonSection({ aiResponse, setAiResponse, onConfirm, onReset, styles }) {
  const aplicarOptimizacion = (opt, index) => {
    const nuevasPrescripciones = aiResponse.datosMejorados.prescripciones.map(p => {
      if (p.nombre.toLowerCase().includes(opt.original.toLowerCase())) {
        return { ...p, nombre: opt.sugerida };
      }
      return p;
    });
    setAiResponse({
      ...aiResponse,
      datosMejorados: { ...aiResponse.datosMejorados, prescripciones: nuevasPrescripciones },
      optimizacionFarmacologica: aiResponse.optimizacionFarmacologica.filter((_, idx) => idx !== index)
    });
    toast.success(`Medicamento actualizado a ${opt.sugerida}`);
  };

  const aplicarAlternativaSeguraAlergia = (alternativa) => {
    if (!alternativa) return;
    const farmacoRiesgo = aiResponse.alertaAlergia?.farmacoRiesgo || '';
    const nuevasPrescripciones = aiResponse.datosMejorados.prescripciones.map(p => {
      if (farmacoRiesgo && p.nombre.toLowerCase().includes(farmacoRiesgo.toLowerCase())) {
        return { ...p, nombre: alternativa };
      }
      return p;
    });
    setAiResponse({
      ...aiResponse,
      datosMejorados: { ...aiResponse.datosMejorados, prescripciones: nuevasPrescripciones },
      alertaAlergia: { ...aiResponse.alertaAlergia, detectada: false, resuelta: true }
    });
    toast.success(`Fármaco contraindicado reemplazado por: ${alternativa}`);
  };

  const sinPrescripciones = (!aiResponse.datosMejorados?.prescripciones || aiResponse.datosMejorados.prescripciones.length === 0);

  const handleConfirmarConAlerta = (prescripciones, historial) => {
    if (aiResponse.alertaAlergia?.detectada) {
      Swal.fire({
        icon: 'warning',
        title: '⚠️ Alerta de Seguridad Activa',
        html: `
          <div class="text-left text-xs text-slate-700 space-y-2">
            <p>Se detectó un posible riesgo de <b>alergia / contraindicación</b> con <b>${aiResponse.alertaAlergia.farmacoRiesgo}</b> para este paciente.</p>
            <p class="text-rose-700 font-bold">${aiResponse.alertaAlergia.mensaje}</p>
            <p>¿Deseas confirmar la receta de todas formas bajo tu criterio médico?</p>
          </div>
        `,
        showCancelButton: true,
        confirmButtonText: 'Sí, confirmar bajo criterio médico',
        cancelButtonText: 'Cancelar y corregir',
        confirmButtonColor: '#EF4444',
        cancelButtonColor: '#4B5563'
      }).then((result) => {
        if (result.isConfirmed) {
          onConfirm(prescripciones, historial);
        }
      });
    } else {
      onConfirm(prescripciones, historial);
    }
  };

  return (
    <UI.Stack gap={6}>
      {aiResponse.isFallback && (
        <UI.Alert
          variant="warning"
          icon={ExclamationTriangleIcon}
          title="Modo de Contingencia Activa"
          description="La IA de Google ha excedido su cuota o no está disponible en este momento. Hemos generado una respuesta segura basada en algoritmos de respaldo locales."
        />
      )}

      {/* 🚨 1. BANNER CRÍTICO: ALERTA DE ALERGIA DETECTADA POR GEMINI IA */}
      {aiResponse.alertaAlergia?.detectada && (
        <div className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-400 text-rose-950 shadow-md animate-pulse">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-rose-600 text-white shrink-0 mt-0.5 shadow-sm">
              <ShieldExclamationIcon className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h4 className="text-sm font-black text-rose-900 uppercase tracking-tight flex items-center gap-2">
                  ⚠️ Alerta de Seguridad Clínica: Contraindicación Detectada
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-200 text-rose-800">
                    {aiResponse.alertaAlergia.gravedad === 'critica' ? 'Riesgo Crítico' : 'Riesgo Moderado'}
                  </span>
                </h4>
              </div>
              <p className="text-xs text-rose-800 mt-1 font-medium leading-relaxed">
                {aiResponse.alertaAlergia.mensaje}
              </p>
              
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-lg bg-white border border-rose-300 text-rose-700 font-bold">
                  Fármaco en riesgo: <u>{aiResponse.alertaAlergia.farmacoRiesgo}</u>
                </span>
                {aiResponse.alertaAlergia.alternativaSegura && (
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-100 border border-emerald-300 text-emerald-800 font-bold flex items-center gap-1">
                      ✨ Alternativa recomendada: {aiResponse.alertaAlergia.alternativaSegura}
                    </span>
                    <button
                      type="button"
                      onClick={() => aplicarAlternativaSeguraAlergia(aiResponse.alertaAlergia.alternativaSegura)}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
                    >
                      Aplicar alternativa
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ⚠️ 2. BANNER DE INTERACCIONES FARMACOLÓGICAS */}
      {aiResponse.interaccionesMedicamentosas?.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-400 text-amber-950 shadow-md space-y-2.5">
          <div className="flex items-center gap-2">
            <ExclamationTriangleIcon className="w-5 h-5 text-amber-600 shrink-0" />
            <h4 className="text-xs font-black uppercase tracking-wider text-amber-900">
              Interacciones Farmacológicas Detectadas ({aiResponse.interaccionesMedicamentosas.length})
            </h4>
          </div>
          <div className="space-y-2">
            {aiResponse.interaccionesMedicamentosas.map((inter, idx) => (
              <div key={idx} className="p-3 bg-white/95 rounded-xl border border-amber-200 text-xs shadow-xs">
                <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                  <span className="font-black text-amber-950">
                    {inter.farmacoA} ⚡ {inter.farmacoB}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                    inter.gravedad === 'critica' ? 'bg-rose-100 text-rose-800 border border-rose-300' :
                    inter.gravedad === 'alta' ? 'bg-amber-100 text-amber-800 border border-amber-300' :
                    'bg-blue-100 text-blue-800 border border-blue-300'
                  }`}>
                    Riesgo {inter.gravedad}
                  </span>
                </div>
                <p className="text-[11px] text-slate-700 leading-relaxed font-medium">{inter.mensaje}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Banner de Respuesta por Voz */}
      <UI.VoiceBanner 
        text={aiResponse.respuestaVoz}
        icon={SpeakerWaveIcon}
      />

      {sinPrescripciones && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-blue-900 text-xs flex items-start gap-3 shadow-xs">
          <LightBulbIcon className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-bold text-blue-800 text-sm">Dictado en espera de datos clínicos</p>
            <p className="text-xs text-blue-700 mt-1">
              El asistente captó: <strong className="italic">"{aiResponse.datosExtraidos?.historialClinico || '(Sin audio clínico detectable)'}"</strong>. Para que la IA estructure los fármacos y la receta, presiona el botón <strong>"Volver a dictar"</strong> y menciona síntomas, diagnóstico o medicamentos del paciente.
            </p>
          </div>
        </div>
      )}

      <UI.Grid cols={1} md={2} gap={6}>
        {/* Opción A: Original Literal */}
        <UI.Card className={styles.literalCard}>
          <h3 className={styles.literalHeaderTitle}>
            <span className={styles.literalDot}></span>
            Lo que tú dictaste
          </h3>
          <UI.Stack gap={4} className="flex-1">
            <UI.Box className={styles.literalHistoryBox}>
              <UI.Label variant="small" className="text-slate-400 block mb-1">Historial Captado</UI.Label>
              <p className="text-xs text-slate-600 italic">
                {aiResponse.datosExtraidos?.historialClinico || 'Sin texto registrado en este dictado.'}
              </p>
            </UI.Box>
            <UI.Stack gap={2}>
              <UI.Label variant="small" className="text-slate-400 block">Prescripciones</UI.Label>
              {aiResponse.datosExtraidos?.prescripciones?.length > 0 ? (
                aiResponse.datosExtraidos.prescripciones.map((p, i) => (
                  <UI.ItemRow
                    key={p.nombre ? `${p.nombre}-${i}` : `presc-lit-${i}`}
                    title={p.nombre}
                    subtitle={
                      p.disponibleEnFarmacia ? (
                        <span className="text-emerald-700 font-bold flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          🟢 En Farmacia: {p.stockActual || 0} pzas
                        </span>
                      ) : null
                    }
                    value={`${p.dosis} / ${p.frecuencia}`}
                  />
                ))
              ) : (
                <UI.Box className={styles.noPrescriptionBox}>
                  No se detectaron medicamentos específicos en esta versión.
                </UI.Box>
              )}
            </UI.Stack>
          </UI.Stack>
          <UI.Btn 
            variant="secondary"
            onClick={() => handleConfirmarConAlerta(aiResponse.datosExtraidos?.prescripciones, aiResponse.datosExtraidos?.historialClinico)}
            className={styles.btnLiteral}
          >
            Usar Versión Literal
          </UI.Btn>
        </UI.Card>

        {/* Opción B: Mejorada IA + Optimizaciones */}
        <UI.Stack gap={6} className={styles.aiCardWrapper}>
          <UI.Card className={styles.aiCard}>
            <div className="flex justify-end mb-2">
              <UI.Badge variant="info">Recomendado</UI.Badge>
            </div>
            <h3 className={styles.aiHeaderTitle}>
              <SparklesIcon className={styles.aiHeaderIcon} />
              Sugerencia IA
            </h3>
            <UI.Stack gap={4} className="flex-1">
              <UI.Box className={styles.aiHistoryBox}>
                <UI.Label variant="small" className="text-indigo-400 block mb-1">Diagnóstico Mejorado</UI.Label>
                <p className="text-xs text-slate-700 font-medium">
                  {aiResponse.datosMejorados?.historialClinico || 'A la espera de síntomas o diagnóstico del paciente.'}
                </p>
              </UI.Box>
              <UI.Stack gap={2}>
                <UI.Label variant="small" className="text-indigo-400 block">Pauta Sugerida</UI.Label>
                {aiResponse.datosMejorados?.prescripciones?.length > 0 ? (
                  aiResponse.datosMejorados.prescripciones.map((p, i) => (
                    <UI.ItemRow
                      key={p.nombre ? `sug-${p.nombre}-${i}` : `presc-sug-${i}`}
                      title={p.nombre}
                      subtitle={
                        p.disponibleEnFarmacia ? (
                          <span className="text-emerald-700 font-bold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            🟢 En Farmacia: {p.stockActual || 0} pzas
                            {p.fraccionControl && p.fraccionControl !== 'libre_venta' && (
                              <span className="text-purple-700 ml-1">
                                • {p.fraccionControl === 'antibiotico' ? 'Antibiótico' : 'Controlado'}
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="text-slate-400">
                            ⚪ Receta Externa / Sin stock en clínica
                          </span>
                        )
                      }
                      value={`${p.dosis} / ${p.frecuencia}`}
                      className="border-indigo-100"
                    />
                  ))
                ) : (
                  <UI.Box className={styles.aiNoPrescriptionBox}>
                    No se identificaron fármacos sugeridos. Revisar dictado manual.
                  </UI.Box>
                )}
              </UI.Stack>
            </UI.Stack>
            
            {/* Bloque de Optimización Farmacológica */}
            {aiResponse.optimizacionFarmacologica?.length > 0 && (
              <UI.Stack gap={3} className={styles.optimizacionWrapper}>
                <UI.Label variant="small" className="text-indigo-900 font-black block">Consejos de Optimización</UI.Label>
                {aiResponse.optimizacionFarmacologica.map((opt, i) => (
                  <UI.AnimatedBox 
                    key={opt.sugerida ? `${opt.sugerida}-${i}` : `opt-${i}`} 
                    animation="slide"
                    delay={i * 0.05}
                    className={styles.optimizacionCard}
                  >
                    <UI.Flex justify="between" align="start">
                      <UI.Stack gap={1}>
                        <UI.Badge variant={opt.tipo === 'clinica' ? 'success' : 'warning'}>
                          {opt.tipo === 'clinica' ? '✨ Mejor Opción' : '💰 Ahorro Sugerido'}
                        </UI.Badge>
                        <p className={styles.optimizacionText}>
                          Cambiar <span className="line-through opacity-50">{opt.original}</span> por <span className="text-indigo-600 underline font-bold">{opt.sugerida}</span>
                        </p>
                      </UI.Stack>
                      <button 
                        type="button"
                        onClick={() => aplicarOptimizacion(opt, i)}
                        className={styles.btnApplyOptimization}
                      >
                        Aplicar
                      </button>
                    </UI.Flex>
                    <p className={styles.optimizacionReason}>"{opt.razon}"</p>
                  </UI.AnimatedBox>
                ))}
              </UI.Stack>
            )}

            <UI.Btn 
              variant="primary"
              icon={CheckCircleIcon}
              onClick={() => handleConfirmarConAlerta(aiResponse.datosMejorados?.prescripciones, aiResponse.datosMejorados?.historialClinico)}
              className={styles.btnAcceptAI}
            >
              Aceptar Sugerencia IA
            </UI.Btn>
          </UI.Card>
        </UI.Stack>
      </UI.Grid>

      {/* Botón para volver a dictar */}
      <div className="flex justify-center pt-2">
        <button 
          type="button"
          onClick={onReset}
          className="w-full sm:w-auto px-6 py-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs uppercase tracking-wider rounded-xl transition-all border border-indigo-200 flex items-center justify-center gap-2 cursor-pointer shadow-xs hover:shadow active:scale-95"
        >
          <MicrophoneIcon className="w-4 h-4 text-indigo-600" />
          Volver a dictar o grabar nuevo audio
        </button>
      </div>
    </UI.Stack>
  );
}

// 🏛️ Componente Principal: AmbientAIModal
export default function AmbientAIModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  paciente, 
  onSelectPaciente, 
  pacientesDisponibles = [] 
}) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [waveformBars, setWaveformBars] = useState([]);
  const [micVolume, setMicVolume] = useState(0);
  
  const synthRef = useRef(window.speechSynthesis);
  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const mediaStreamRef = useRef(null);
  const transcriptRef = useRef('');
  const isListeningRef = useRef(false);
  const timerIntervalRef = useRef(null);
  const audioBase64Ref = useRef(null);
  const mimeTypeRef = useRef('audio/webm');

  // Referencias para análisis de audio en tiempo real
  const audioContextRef = useRef(null);
  const animationFrameRef = useRef(null);

  const styles = UIClasses.ambientAI;

  const detenerGrabacionLocal = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      try { audioContextRef.current.close(); } catch(e){}
      audioContextRef.current = null;
    }
    setMicVolume(0);
    setWaveformBars([]);

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try { mediaRecorderRef.current.stop(); } catch(e){}
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch(e){}
      recognitionRef.current = null;
    }
  };

  // Limpiar estado al cerrar
  useEffect(() => {
    if (!isOpen) {
      setTranscript('');
      transcriptRef.current = '';
      setRecordingSeconds(0);
      setAiResponse(null);
      setIsListening(false);
      isListeningRef.current = false;
      audioBase64Ref.current = null;
      detenerGrabacionLocal();
      detenerVoz();
    }
  }, [isOpen]);

  // Función para inicializar una sesión limpia de SpeechRecognition
  const iniciarSpeechRecognition = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      console.warn("SpeechRecognition no disponible en este navegador");
      return null;
    }

    try {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'es-MX';
      rec.maxAlternatives = 1;

      rec.onstart = () => {
        console.log("🎙️ SpeechRecognition: Sesión iniciada y lista");
      };

      rec.onresult = (event) => {
        let currentFull = '';
        for (let i = 0; i < event.results.length; i++) {
          currentFull += event.results[i][0].transcript + ' ';
        }
        const textoLimpio = currentFull.trim();
        console.log("🎙️ SpeechRecognition captado:", textoLimpio);
        if (textoLimpio) {
          setTranscript(textoLimpio);
          transcriptRef.current = textoLimpio;
        }
      };

      rec.onerror = (event) => {
        console.warn("🎙️ SpeechRecognition evento:", event.error);
        if (event.error === 'not-allowed') {
          toast.error("Permiso de micrófono denegado para reconocimiento de voz");
          isListeningRef.current = false;
          setIsListening(false);
        } else if (event.error === 'network') {
          console.info("SpeechRecognition aviso de red (se enviará audio a Gemini IA al finalizar).");
        }
      };

      rec.onend = () => {
        if (isListeningRef.current) {
          try {
            rec.start();
          } catch (e) {
            console.warn("Reinicio SpeechRec omitido");
          }
        }
      };

      rec.start();
      return rec;
    } catch (e) {
      console.error("Error al instanciar SpeechRec:", e);
      return null;
    }
  };

  const handleToggleListening = async () => {
    if (isListeningRef.current) {
      // Detener escucha y activar de inmediato el estado de análisis en proceso
      isListeningRef.current = false;
      setIsListening(false);
      setLoading(true);
      
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        try { audioContextRef.current.close(); } catch(e){}
        audioContextRef.current = null;
      }
      setMicVolume(0);
      setWaveformBars([]);

      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch(e){}
        recognitionRef.current = null;
      }

      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    } else {
      // Iniciar dictado
      if (!transcript) {
        setTranscript('');
        transcriptRef.current = '';
        audioChunksRef.current = [];
      }

      setRecordingSeconds(0);
      setAiResponse(null);
      isListeningRef.current = true;
      setIsListening(true);

      timerIntervalRef.current = setInterval(() => {
        setRecordingSeconds(prev => prev + 1);
      }, 1000);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;

        // 🌊 1. Conectar Analizador de Audio en Tiempo Real (AudioContext + AnalyserNode)
        try {
          const AudioContextClass = window.AudioContext || window.webkitAudioContext;
          if (AudioContextClass) {
            const audioCtx = new AudioContextClass();
            if (audioCtx.state === 'suspended') {
              await audioCtx.resume();
            }
            audioContextRef.current = audioCtx;
            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 64; // 32 frequency bins
            analyser.smoothingTimeConstant = 0.75;
            const source = audioCtx.createMediaStreamSource(stream);
            source.connect(analyser);

            const dataArray = new Uint8Array(analyser.frequencyBinCount);

            const updateLoop = () => {
              if (!isListeningRef.current) return;
              analyser.getByteFrequencyData(dataArray);

              // Calcular nivel general de volumen
              let sum = 0;
              for (let i = 0; i < dataArray.length; i++) {
                sum += dataArray[i];
              }
              const avg = sum / dataArray.length;
              setMicVolume(Math.min(100, Math.round((avg / 120) * 100)));

              // Mapear a 20 barras reactivas
              const bars = [];
              const numBars = 20;
              for (let i = 0; i < numBars; i++) {
                const idx = Math.floor((i / numBars) * dataArray.length);
                const val = dataArray[idx] || 0;
                // Altura mínima 8px, máxima 54px con respuesta al volumen acústico
                const h = Math.max(8, Math.min(54, Math.round((val / 255) * 48) + 8));
                bars.push(h);
              }
              setWaveformBars(bars);

              animationFrameRef.current = requestAnimationFrame(updateLoop);
            };

            updateLoop();
          }
        } catch (audioErr) {
          console.warn("Aviso: No se pudo iniciar AudioContext para ondas visuales:", audioErr);
        }

        // 🎙️ 2. Iniciar Reconocimiento de Voz
        recognitionRef.current = iniciarSpeechRecognition();

        // 📼 3. Iniciar MediaRecorder para capturar el audio real para Gemini
        let mime = 'audio/webm';
        if (!MediaRecorder.isTypeSupported('audio/webm')) {
          if (MediaRecorder.isTypeSupported('audio/mp4')) mime = 'audio/mp4';
          else if (MediaRecorder.isTypeSupported('audio/ogg')) mime = 'audio/ogg';
        }
        mimeTypeRef.current = mime;

        const mediaRecorder = new MediaRecorder(stream, { mimeType: mime });
        mediaRecorderRef.current = mediaRecorder;

        mediaRecorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) {
            audioChunksRef.current.push(e.data);
          }
        };

        mediaRecorder.onstop = async () => {
          const audioBlob = new Blob(audioChunksRef.current, { type: mimeTypeRef.current });
          detenerGrabacionLocal();

          if (audioBlob.size > 1000) {
            const reader = new FileReader();
            reader.onloadend = () => {
              const base64Data = reader.result.split(',')[1];
              audioBase64Ref.current = base64Data;
              enviarAudioOTextoALaIA(base64Data, mimeTypeRef.current, transcriptRef.current);
            };
            reader.readAsDataURL(audioBlob);
          } else if (transcriptRef.current && transcriptRef.current.trim().length > 3) {
            enviarAudioOTextoALaIA(null, null, transcriptRef.current);
          } else {
            setLoading(false);
            toast.warning("Audio muy breve. Intenta hablar con claridad nuevamente.");
          }
        };

        mediaRecorder.start(250);
        toast.info("🎙️ Micrófono activado. Habla describiendo síntomas o medicamentos.");
      } catch (err) {
        console.error("Error accediendo al micrófono:", err);
        isListeningRef.current = false;
        setIsListening(false);
        setLoading(false);
        if (timerIntervalRef.current) {
          clearInterval(timerIntervalRef.current);
          timerIntervalRef.current = null;
        }
        toast.error("No se pudo acceder al micrófono. Por favor verifica los permisos en el navegador.");
      }
    }
  };

  const handleEjemploRapido = (textoEjemplo) => {
    setTranscript(textoEjemplo);
    transcriptRef.current = textoEjemplo;
    enviarAudioOTextoALaIA(null, null, textoEjemplo);
  };

  const handleProcesarDictado = (textoAProcesar) => {
    const textoFinal = (textoAProcesar || transcript || transcriptRef.current).trim();
    if (!textoFinal && !audioBase64Ref.current) {
      return toast.warning("Dicta o escribe síntomas o fármacos antes de procesar.");
    }
    enviarAudioOTextoALaIA(audioBase64Ref.current, mimeTypeRef.current, textoFinal);
  };

  const handleLimpiarDictado = () => {
    setTranscript('');
    transcriptRef.current = '';
    audioChunksRef.current = [];
    audioBase64Ref.current = null;
    setRecordingSeconds(0);
  };

  const enviarAudioOTextoALaIA = async (audioBase64, mimeType, textoPrevio) => {
    setLoading(true);
    try {
      const payload = {
        textoTranscrito: textoPrevio || '',
        audioBase64: audioBase64 || null,
        mimeType: mimeType || 'audio/webm',
        pacienteId: paciente?._id || null
      };

      const res = await procesarAudioAmbientalIA(payload);
      const data = res.data?.data;
      const fallbackFlag = res.data?.isFallback;
      
      if (data) {
        setAiResponse({ ...data, isFallback: fallbackFlag });
        
        if (!textoPrevio && data.datosExtraidos?.historialClinico) {
          setTranscript(data.datosExtraidos.historialClinico);
          transcriptRef.current = data.datosExtraidos.historialClinico;
        }

        reproducirVozIA(data.respuestaVoz);
        if (data.alertaAlergia?.detectada) {
          toast.error(`⚠️ Alerta: Riesgo de alergia a ${data.alertaAlergia.farmacoRiesgo}`);
        } else if (fallbackFlag) {
          toast.warning("Modo de contingencia activo");
        } else {
          toast.success("¡Dictado analizado con éxito por Gemini IA!");
        }
      }
    } catch (error) {
      console.error(error);
      toast.error("Error al procesar el dictado con el Asistente IA.");
    } finally {
      setLoading(false);
    }
  };

  const confirmarSeleccion = (seleccionados, diagnosticoElegido) => {
    detenerVoz();
    onConfirm(seleccionados, diagnosticoElegido);
    onClose();
  };

  const handleResetAudio = () => {
    detenerVoz();
    setAiResponse(null);
    setTranscript('');
    transcriptRef.current = '';
    setRecordingSeconds(0);
    audioBase64Ref.current = null;
  };

  return (
    <UI.ModalGeneral
      mostrar={isOpen}
      onClose={() => { detenerVoz(); onClose(); }}
      titulo="Asistente de Voz IA — Co-Piloto Clínico"
      tamano="5xl"
      footer={
        <div className="flex justify-end w-full">
          <UI.Btn variant="secondary" onClick={() => { synthRef.current?.cancel(); onClose(); }}>
            Cerrar Asistente
          </UI.Btn>
        </div>
      }
    >
      <UI.Stack gap={5} className="p-2">
        {/* 👤 1. Selector de Paciente Integrado en el Modal */}
        <SelectorPacienteAmbiental 
          paciente={paciente} 
          onSelectPaciente={onSelectPaciente || (() => {})} 
          pacientesDisponibles={pacientesDisponibles} 
        />

        {/* 🛡️ 2. Alerta Estructurada: Escudo Clínico del Paciente */}
        <EscudoClinicoBanner paciente={paciente} />

        {/* 🎙️ 3. Zona del Micrófono y Subtítulos en Vivo */}
        {!aiResponse && (
          <MicZone 
            loading={loading}
            isListening={isListening}
            recordingSeconds={recordingSeconds}
            onToggleListening={handleToggleListening}
            transcript={transcript}
            setTranscript={setTranscript}
            waveformBars={waveformBars}
            micVolume={micVolume}
            styles={styles}
            onEjemploClick={handleEjemploRapido}
            onProcesarDictado={handleProcesarDictado}
            onLimpiarDictado={handleLimpiarDictado}
          />
        )}

        {/* 📊 4. Zona de Resultados y Comparativa */}
        {aiResponse && (
          <AiComparisonSection 
            aiResponse={aiResponse}
            setAiResponse={setAiResponse}
            onConfirm={confirmarSeleccion}
            onReset={handleResetAudio}
            styles={styles}
          />
        )}
      </UI.Stack>
    </UI.ModalGeneral>
  );
}
