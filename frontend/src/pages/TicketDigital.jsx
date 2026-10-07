import { useEffect, useState, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';
import {
  BuildingOffice2Icon,
  ClockIcon,
  ArrowDownTrayIcon,
  ArrowPathIcon,
  SparklesIcon,
  CheckBadgeIcon,
  BellAlertIcon,
  DevicePhoneMobileIcon
} from '@heroicons/react/24/outline';
import axios from 'axios';

export default function TicketDigital() {
  const [searchParams] = useSearchParams();
  const ticketCardRef = useRef(null);

  const numeroParam = searchParams.get('numero') || 'T-001';
  const servicioParam = searchParams.get('servicio') || 'Consulta General';
  const clinicaParam = searchParams.get('clinica') || 'LABSYSPRO CLINICAL';
  const fechaParam = searchParams.get('fecha') || new Date().toLocaleString('es-MX');
  const autodownloadParam = searchParams.get('autodownload') === '1';
  const autoDescargadoRef = useRef(false);

  const [turno, setTurno] = useState({
    numero: numeroParam,
    servicio: servicioParam,
    clinica: clinicaParam,
    fechaHora: fechaParam,
    estado: 'espera',
    consultorio: 'Consultorio 1'
  });

  const [cargando, setCargando] = useState(false);
  const [descargando, setDescargando] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');

  // 🔄 Consultar estado en vivo del turno desde la API pública
  const consultarEstadoEnVivo = useCallback(async () => {
    try {
      setCargando(true);
      const res = await axios.get(`/api/turnos/publico/${numeroParam}`);
      if (res.data?.data) {
        const d = res.data.data;
        setTurno((prev) => ({
          ...prev,
          estado: d.estado || prev.estado,
          consultorio: d.consultorio || prev.consultorio,
          servicio: d.servicio || prev.servicio
        }));
      }
    } catch {
      // Si falla la red, el ticket local en pantalla sigue funcionando perfectamente
    } finally {
      setCargando(false);
    }
  }, [numeroParam]);

  useEffect(() => {
    consultarEstadoEnVivo();
    const interval = setInterval(consultarEstadoEnVivo, 8000);
    return () => clearInterval(interval);
  }, [consultarEstadoEnVivo]);

  // 🎨 Generar y descargar la imagen gráfica del ticket en alta resolución (Canvas PNG)
  const handleDescargarImagen = async () => {
    setDescargando(true);
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const width = 800;
      const height = 1180;
      canvas.width = width;
      canvas.height = height;

      // 1. Fondo Degradado Suave
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, '#f8fafc');
      bgGrad.addColorStop(1, '#e2e8f0');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Tarjeta Principal Blanca con bordes redondeados
      const pad = 40;
      const cardX = pad;
      const cardY = pad;
      const cardW = width - pad * 2;
      const cardH = height - pad * 2;
      const radius = 36;

      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.15)';
      ctx.shadowBlur = 30;
      ctx.shadowOffsetY = 15;

      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, radius);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();

      // 3. Encabezado de la Tarjeta (Degradado Azul/Índigo)
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, 200, [radius, radius, 0, 0]);
      const headerGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + 200);
      headerGrad.addColorStop(0, '#3b82f6');
      headerGrad.addColorStop(0.5, '#4f46e5');
      headerGrad.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = headerGrad;
      ctx.fill();
      ctx.restore();

      // Texto de Encabezado
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.font = '900 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('COMPROBANTE DIGITAL OFICIAL', width / 2, cardY + 60);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 32px sans-serif';
      ctx.fillText(turno.clinica.toUpperCase(), width / 2, cardY + 115);

      ctx.fillStyle = '#a5f3fc';
      ctx.font = '700 18px sans-serif';
      ctx.fillText('EXPEDICIÓN DE TURNO ELECTRÓNICO', width / 2, cardY + 155);

      // 4. Perforaciones decorativas de Ticket
      const perfY = cardY + 200;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(cardX, perfY, 20, 0, Math.PI * 2);
      ctx.arc(cardX + cardW, perfY, 20, 0, Math.PI * 2);
      ctx.fill();

      // Línea punteada de corte
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(cardX + 30, perfY);
      ctx.lineTo(cardX + cardW - 30, perfY);
      ctx.stroke();
      ctx.setLineDash([]);

      // 5. Etiqueta "SU NÚMERO DE TURNO ES:"
      ctx.fillStyle = '#64748b';
      ctx.font = '900 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SU NÚMERO DE TURNO ES:', width / 2, perfY + 70);

      // 6. Número de Turno Gigante
      ctx.fillStyle = '#312e81';
      ctx.font = '900 128px monospace';
      ctx.fillText(turno.numero, width / 2, perfY + 205);

      // 7. Badge de Servicio
      const badgeY = perfY + 260;
      ctx.fillStyle = '#e0e7ff';
      ctx.beginPath();
      ctx.roundRect(width / 2 - 280, badgeY, 560, 60, 30);
      ctx.fill();

      ctx.fillStyle = '#3730a3';
      ctx.font = '900 24px sans-serif';
      ctx.fillText(turno.servicio.toUpperCase(), width / 2, badgeY + 39);

      // 8. Fila de Datos: Fecha y Consultorio
      const infoBoxY = badgeY + 100;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(cardX + 30, infoBoxY, cardW - 60, 160, 24);
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Consultorio
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 16px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('UBICACIÓN DE ATENCIÓN:', cardX + 60, infoBoxY + 45);
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 24px sans-serif';
      ctx.fillText(turno.consultorio || 'Sala Principal', cardX + 60, infoBoxY + 80);

      // Fecha
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 16px sans-serif';
      ctx.fillText('FECHA Y HORA DE EMISIÓN:', cardX + 60, infoBoxY + 120);
      ctx.fillStyle = '#334155';
      ctx.font = '800 20px sans-serif';
      ctx.fillText(turno.fechaHora, cardX + 60, infoBoxY + 145);

      // 9. Código de barras decorativo
      const barY = infoBoxY + 210;
      ctx.fillStyle = '#0f172a';
      for (let i = 0; i < 48; i++) {
        const barW = (i % 3 === 0 ? 6 : (i % 2 === 0 ? 3 : 2));
        const barH = 50 + (i % 5 === 0 ? 15 : 0);
        ctx.fillRect(cardX + 90 + (i * 11), barY, barW, barH);
      }

      ctx.fillStyle = '#64748b';
      ctx.font = '700 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`* ${turno.numero} - ${Date.now().toString().slice(-6)} *`, width / 2, barY + 85);

      // 10. Pie de ticket
      ctx.fillStyle = '#10b981';
      ctx.font = '900 16px sans-serif';
      ctx.fillText('🌱 TICKET ECOLÓGICO DIGITAL • GUARDA ESTA IMAGEN', width / 2, cardH + cardY - 30);

      // Convertir Canvas a imagen descargable
      const dataUrl = canvas.toDataURL('image/png');

      // Intentar descarga directa en el dispositivo móvil
      try {
        const blob = await (await fetch(dataUrl)).blob();
        const blobUrl = window.URL.createObjectURL(blob);
        const enlace = document.createElement('a');
        enlace.download = `ticket-${turno.numero}.png`;
        enlace.href = blobUrl;
        document.body.appendChild(enlace);
        enlace.click();
        setTimeout(() => {
          document.body.removeChild(enlace);
          window.URL.revokeObjectURL(blobUrl);
        }, 100);

        setMensajeExito('✅ ¡Ticket descargado automáticamente en tu celular!');
        setTimeout(() => setMensajeExito(''), 5000);
      } catch (dlErr) {
        console.warn('Fallback a descarga directa por DataURL:', dlErr);
        const enlace = document.createElement('a');
        enlace.download = `ticket-${turno.numero}.png`;
        enlace.href = dataUrl;
        document.body.appendChild(enlace);
        enlace.click();
        document.body.removeChild(enlace);

        setMensajeExito('✅ ¡Ticket guardado en tus descargas!');
        setTimeout(() => setMensajeExito(''), 5000);
      }
    } catch (err) {
      console.error('Error al generar imagen de ticket:', err);
    } finally {
      setDescargando(false);
    }
  };

  // 🚀 Descarga automática inmediata al abrir el enlace por QR
  useEffect(() => {
    if (autodownloadParam && !autoDescargadoRef.current && turno.numero) {
      autoDescargadoRef.current = true;
      // Pequeño retardo para asegurar que el DOM y fuentes estén renderizados
      const timer = setTimeout(() => {
        handleDescargarImagen();
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [autodownloadParam, turno.numero]);

  const getEstadoBadge = () => {
    switch (turno.estado) {
      case 'llamando':
        return {
          texto: `¡LLAMANDO EN ${turno.consultorio || 'CONSULTORIO'}!`,
          clase: 'bg-rose-500 text-white animate-bounce shadow-lg shadow-rose-500/30'
        };
      case 'atendiendo':
        return {
          texto: `EN ATENCIÓN (${turno.consultorio})`,
          clase: 'bg-emerald-600 text-white shadow-md'
        };
      case 'completado':
        return {
          texto: 'TURNO ATENDIDO',
          clase: 'bg-slate-500 text-white'
        };
      default:
        return {
          texto: 'EN SALA DE ESPERA',
          clase: 'bg-amber-500 text-white shadow-md'
        };
    }
  };

  const badge = getEstadoBadge();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 text-slate-100 p-4 flex flex-col items-center justify-center font-sans select-none">
      {/* 📱 Notificación Flotante de Éxito al Descargar */}
      {mensajeExito && (
        <Motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="fixed top-5 z-50 px-6 py-3.5 bg-emerald-500 text-slate-950 font-black text-xs md:text-sm rounded-2xl shadow-2xl flex items-center gap-2.5 border-2 border-emerald-300"
        >
          <CheckBadgeIcon className="w-5 h-5 text-slate-950 shrink-0" />
          <span>{mensajeExito}</span>
        </Motion.div>
      )}

      <div className="w-full max-w-md space-y-4">
        {/* 🎟️ BOLETO DIGITAL / TARJETA GRÁFICA */}
        <div
          ref={ticketCardRef}
          className="bg-white text-slate-900 rounded-[2.5rem] shadow-2xl overflow-hidden border-2 border-indigo-200/80 relative"
        >
          {/* Encabezado con Degradado Institucional */}
          <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-900 p-6 text-center text-white relative overflow-hidden">
            <div className="flex items-center justify-center gap-1.5 mb-1 opacity-80">
              <SparklesIcon className="w-4 h-4 text-cyan-300" />
              <span className="text-[10px] font-black uppercase tracking-widest">
                Comprobante Digital Oficial
              </span>
            </div>

            <h1 className="text-xl font-black uppercase tracking-tight flex items-center justify-center gap-2">
              <BuildingOffice2Icon className="w-6 h-6 text-cyan-300 shrink-0" />
              <span className="truncate">{turno.clinica}</span>
            </h1>

            <span className="text-[11px] font-semibold text-cyan-200 block mt-1">
              EXPEDICIÓN DE TURNO ELECTRÓNICO
            </span>
          </div>

          {/* Perforaciones Visuales de Boleto */}
          <div className="relative flex items-center justify-between px-2 -my-3">
            <div className="w-6 h-6 rounded-full bg-slate-950 -ml-3 shadow-inner"></div>
            <div className="flex-1 border-b-2 border-dashed border-slate-300 mx-2"></div>
            <div className="w-6 h-6 rounded-full bg-slate-950 -mr-3 shadow-inner"></div>
          </div>

          {/* Cuerpo Central del Ticket */}
          <div className="p-6 md:p-8 text-center space-y-5">
            <div className="space-y-1">
              <span className="text-xs font-black uppercase text-slate-400 tracking-widest block">
                Su número de turno es:
              </span>
              <div className="text-7xl font-black font-mono tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-700 to-indigo-950 py-1">
                {turno.numero}
              </div>
            </div>

            {/* Servicio */}
            <div className="inline-block px-5 py-2 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-2xl text-xs font-black uppercase tracking-wider shadow-xs">
              {turno.servicio}
            </div>

            {/* Estado del Turno en Vivo */}
            <div className="pt-2">
              <div
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider transition-all ${badge.clase}`}
              >
                {turno.estado === 'llamando' && <BellAlertIcon className="w-4 h-4 animate-pulse" />}
                <span>{badge.texto}</span>
              </div>
            </div>

            {/* Datos de Ubicación y Fecha */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-left space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-bold uppercase text-[10px]">Consultorio Asignado:</span>
                <span className="font-extrabold text-slate-800">{turno.consultorio || 'Por asignar'}</span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-200/60 pt-2">
                <span className="text-slate-400 font-bold uppercase text-[10px]">Fecha de Emisión:</span>
                <span className="font-bold text-slate-600 flex items-center gap-1">
                  <ClockIcon className="w-3.5 h-3.5 text-slate-400" />
                  {turno.fechaHora}
                </span>
              </div>
            </div>

            {/* Código de barras decorativo */}
            <div className="pt-2 space-y-1 opacity-70">
              <div className="h-10 w-full bg-[repeating-linear-gradient(90deg,#0f172a,#0f172a_2px,transparent_2px,transparent_6px,#0f172a_6px,#0f172a_10px,transparent_10px,transparent_12px)] rounded-sm"></div>
              <span className="text-[10px] font-mono font-bold text-slate-400">
                *{turno.numero}*
              </span>
            </div>
          </div>
        </div>

        {/* 🔘 Botón Principal: Guardar Imagen en el Celular */}
        <button
          type="button"
          onClick={handleDescargarImagen}
          disabled={descargando}
          className="w-full py-4 px-6 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 active:scale-98 text-slate-950 font-black text-sm md:text-base rounded-2xl shadow-xl shadow-emerald-500/20 flex items-center justify-center gap-3 transition-all cursor-pointer border border-emerald-300"
        >
          <ArrowDownTrayIcon className="w-6 h-6 stroke-[2.5]" />
          <span>{descargando ? 'Generando imagen...' : '📥 Guardar imagen en mi celular'}</span>
        </button>

        {/* 🔄 Botón Secundario: Refrescar Estado */}
        <button
          type="button"
          onClick={consultarEstadoEnVivo}
          disabled={cargando}
          className="w-full py-3 px-4 bg-white/10 hover:bg-white/15 active:scale-98 text-slate-200 text-xs font-bold uppercase tracking-wider rounded-2xl border border-white/10 flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <ArrowPathIcon className={`w-4 h-4 ${cargando ? 'animate-spin' : ''}`} />
          <span>{cargando ? 'Actualizando...' : 'Actualizar Estado del Turno'}</span>
        </button>

        {/* 💡 Instrucciones amigables */}
        <div className="text-center space-y-1 pt-2">
          <p className="text-[11px] text-slate-400 font-medium flex items-center justify-center gap-1">
            <DevicePhoneMobileIcon className="w-4 h-4 text-cyan-400" />
            <span>También puedes tomar una captura de pantalla a este boleto.</span>
          </p>
          <p className="text-[10px] text-slate-500">
            Esta pantalla se actualiza en automático cuando el médico te llame.
          </p>
        </div>
      </div>
    </div>
  );
}
