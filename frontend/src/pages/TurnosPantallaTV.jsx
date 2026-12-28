import { UIClasses } from '@/styles/UIClasses';
import { hablarTextoNatural } from '@/utils/speechHelper';
import {
    ClockIcon,
    SpeakerWaveIcon,
    TicketIcon
} from '@heroicons/react/24/outline';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import io from 'socket.io-client';
import { obtenerTurnosHoy } from '../api/turnos';

export default function TurnosPantallaTV() {
  const [turnos, setTurnos] = useState([]);
  const [ultimoLlamado, setUltimoLlamado] = useState(null);
  const [horaActual, setHoraActual] = useState(new Date());

  const cargarTurnos = async () => {
    try {
      const res = await obtenerTurnosHoy();
      const list = res.data?.data || [];
      setTurnos(list);

      // Buscar si hay algún turno activamente en estado 'llamando'
      const llamando = list.filter(t => t.estado === 'llamando');
      if (llamando.length > 0) {
        setUltimoLlamado(llamando[llamando.length - 1]);
      } else {
        // Si el turno fue atendido, completado o cancelado, liberar el hero
        setUltimoLlamado(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    cargarTurnos();

    // 1. Reloj digital en pantalla
    const timerClock = setInterval(() => {
      setHoraActual(new Date());
    }, 1000);

    // 2. Intervalo de refresco constante cada 3s para sincronización 100% garantizada
    const timerPoll = setInterval(() => {
      cargarTurnos();
    }, 3000);

    // 3. Conexión WebSockets en tiempo real vía proxy Same-Origin
    const socketUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    const socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000
    });

    const onTurnoActualizado = () => {
      cargarTurnos();
    };

    const onTurnoLlamado = (data) => {
      setUltimoLlamado(data);
      reproducirSonidoYVoz(data);
      cargarTurnos();
    };

    socket.on('turno:actualizado', onTurnoActualizado);
    socket.on('turno:llamado', onTurnoLlamado);

    return () => {
      clearInterval(timerClock);
      clearInterval(timerPoll);
      socket.off('turno:actualizado', onTurnoActualizado);
      socket.off('turno:llamado', onTurnoLlamado);
      socket.disconnect();
    };
  }, []);

  const reproducirSonidoYVoz = (turno) => {
    try {
      // 1. Sonido de campanilla / Chime con Web Audio API
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
        osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.3); // A5
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 1.2);
      }
    } catch (e) {
      console.error(e);
    }

    // 2. Anuncio por voz claro y natural
    if (turno) {
      setTimeout(() => {
        const texto = `Turno ${turno.numero}. ${turno.nombrePaciente}. Por favor pasar a ${turno.consultorio || 'Consultorio'}.`;
        hablarTextoNatural(texto, { rate: 0.95, pitch: 1.0 });
      }, 500);
    }
  };

  const turnosEnEspera = turnos.filter(t => t.estado === 'espera').slice(0, 6);

  const styles = UIClasses.turnos;

  return (
    <div className={styles.tvScreen}>
      {/* Header Superior Panorámico (Muestra TURNOS y la Hora/Minutos en Vivo) */}
      <div className={styles.tvHeader}>
        <div className="flex items-center gap-3">
          <p className="text-2xl md:text-3xl font-black uppercase tracking-[0.25em] text-blue-600">TURNOS</p>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-right">
            <span className="text-4xl md:text-5xl font-black font-mono text-slate-900">
              {horaActual.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
            </span>
            <span className="text-xs text-slate-500 block font-black uppercase tracking-widest mt-1">
              {horaActual.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}
            </span>
          </div>
        </div>
      </div>

      {/* Contenedor Principal: 1. Turno Llamado Centrado (Arriba/Medio) + 2. Próximos Turnos Horizontales (Debajo) */}
      <div className="flex-1 flex flex-col justify-between gap-6 py-2">
        {/* 🎯 1. Turno Llamado Centrado Principal */}
        <div className="w-full max-w-5xl mx-auto my-auto">
          <AnimatePresence mode="wait">
            {ultimoLlamado ? (
              <motion.div
                key={ultimoLlamado.numero + (ultimoLlamado._id || '')}
                {...UIClasses.motion.tvHeroTurno}
                className={styles.tvHeroCall}
              >
                <div className="flex items-center justify-center gap-2 text-blue-600 font-black uppercase tracking-[0.4em] text-sm">
                  <SpeakerWaveIcon className="w-6 h-6 animate-pulse" />
                  <span>TURNO LLAMADO A CONSULTORIO</span>
                </div>

                <div className={styles.tvNumberBig}>
                  {ultimoLlamado.numero}
                </div>

                <div className="space-y-3">
                  <h2 className="text-4xl md:text-6xl font-black text-slate-900 uppercase tracking-tight">
                    {ultimoLlamado.nombrePaciente}
                  </h2>
                  <div className="inline-block bg-blue-50 border-2 border-blue-200 px-8 py-3.5 rounded-2xl text-blue-700 font-black text-xl md:text-2xl uppercase tracking-widest shadow-sm mt-3">
                    PASE A: <span className="text-slate-900">{ultimoLlamado.consultorio || 'CONSULTORIO 5'}</span>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className={styles.tvHeroCall}>
                <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-3xl flex items-center justify-center mx-auto border border-blue-200 shadow-sm mb-4">
                  <TicketIcon className="w-10 h-10" />
                </div>
                <h2 className="text-3xl font-black text-slate-800 uppercase tracking-widest mb-1">SALA LIBRE</h2>
                <p className="text-sm text-slate-500 font-bold uppercase tracking-wider">Espere a que su turno aparezca en pantalla</p>
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* 🕒 2. Próximos Turnos Dispuestos Horizontalmente Debajo */}
        <div className="w-full bg-white border border-slate-200/90 rounded-3xl p-5 md:p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <h3 className="text-xs md:text-sm font-black uppercase tracking-[0.3em] text-slate-700 flex items-center gap-2">
              <ClockIcon className="w-5 h-5 text-blue-600" /> Próximos Turnos en Espera
            </h3>
            <span className="text-xs font-mono text-blue-600 font-black px-3 py-1 bg-blue-50 rounded-xl border border-blue-200">
              {turnosEnEspera.length} en espera
            </span>
          </div>

          {turnosEnEspera.length === 0 ? (
            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest text-center py-4">
              No hay turnos siguientes en espera
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 md:gap-4">
              {turnosEnEspera.map((t) => (
                <div
                  key={t._id}
                  className="p-4 bg-slate-50 hover:bg-blue-50/50 border border-slate-200/90 rounded-2xl flex flex-col justify-between text-center shadow-sm hover:shadow-md transition-all space-y-2"
                >
                  <span className="text-3xl md:text-4xl font-black font-mono text-blue-600 block">
                    {t.numero}
                  </span>
                  <p className="text-xs font-black text-slate-800 truncate">
                    {t.nombrePaciente}
                  </p>
                  <span className="text-[10px] font-black uppercase px-2.5 py-1 bg-white text-blue-700 rounded-lg border border-slate-200 truncate block">
                    {t.servicio}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
