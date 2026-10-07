import { useEffect, useState } from 'react';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import QRCode from 'qrcode';
import {
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  PrinterIcon,
  QrCodeIcon,
  BuildingOffice2Icon,
  SignalIcon,
  WifiIcon,
  ArrowsPointingOutIcon,
  LockClosedIcon,
  ShieldCheckIcon,
  DevicePhoneMobileIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import { UIClasses } from '@/styles/UIClasses';
import { crearTurno, activarKiosco, verificarKiosco } from '../api/turnos';
import { getServiciosKiosco, getIconComponent } from '@/utils/kioscoConfig';
import { getEstadoImpresora, imprimirBluetooth } from '@/utils/thermalPrinter';
import { obtenerConfiguracion } from '@/api/configuracion';
import axiosInstance from '@/api/axiosInstance';
import { socket } from '@/socket';

export default function TurnosKiosco() {
  const [loading, setLoading] = useState(false);
  const [kioscoAutenticado, setKioscoAutenticado] = useState(false);
  const [verificandoDispositivo, setVerificandoDispositivo] = useState(true);
  const [pinKiosco, setPinKiosco] = useState('');
  const [nombreDispositivo, setNombreDispositivo] = useState(() => localStorage.getItem('kiosco_device_nombre') || 'Tableta Kiosco');
  const [errorPin, setErrorPin] = useState('');
  const [activando, setActivando] = useState(false);
  const [infoDispositivo, setInfoDispositivo] = useState(null);
  const [mostrarModalDesvincular, setMostrarModalDesvincular] = useState(false);
  const [ticketEmitido, setTicketEmitido] = useState(null);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [nombreClinica, setNombreClinica] = useState('LABSYSPRO CLINICAL');
  const [imprimiendoManual, setImprimiendoManual] = useState(false);
  const [hostRed, setHostRed] = useState(window.location.host);
  const [tunnelUrl, setTunnelUrl] = useState('');
  const [estadoImpresora, setEstadoImpresora] = useState({
    modo: 'navegador',
    online: true,
    ipImpresora: '192.168.1.200'
  });
  const [segundosRestantes, setSegundosRestantes] = useState(30);

  const styles = UIClasses.turnosKiosco;

  const [serviciosKiosco, setServiciosKiosco] = useState(() => {
    return getServiciosKiosco().filter((s) => s.activo !== false);
  });

  // 🛡️ 1. Verificar si este dispositivo físico está autorizado como Kiosco
  useEffect(() => {
    const verificarDispositivoActual = async () => {
      const token = localStorage.getItem('kiosco_device_token');
      if (!token) {
        setKioscoAutenticado(false);
        setVerificandoDispositivo(false);
        return;
      }

      try {
        const res = await verificarKiosco(token);
        if (res.data?.autorizado) {
          setKioscoAutenticado(true);
          setInfoDispositivo(res.data?.data);
        } else {
          localStorage.removeItem('kiosco_device_token');
          setKioscoAutenticado(false);
        }
      } catch (err) {
        // En caso de modo offline local, mantener acceso previo si ya estaba registrado
        setKioscoAutenticado(true);
      } finally {
        setVerificandoDispositivo(false);
      }
    };

    verificarDispositivoActual();
  }, []);

  // 🔑 Handler para activar la tableta / kiosco con PIN maestro
  const handleActivarDispositivo = async (e) => {
    if (e) e.preventDefault();
    if (!pinKiosco || pinKiosco.trim().length === 0) {
      setErrorPin('Por favor ingresa el PIN de activación.');
      return;
    }

    setActivando(true);
    setErrorPin('');
    try {
      const res = await activarKiosco(pinKiosco.trim(), nombreDispositivo || 'Tableta Kiosco');
      if (res.data?.status === 'success' && res.data?.data?.token) {
        localStorage.setItem('kiosco_device_token', res.data.data.token);
        localStorage.setItem('kiosco_device_nombre', res.data.data.nombre);
        setInfoDispositivo(res.data.data);
        setKioscoAutenticado(true);
        setPinKiosco('');
      } else {
        setErrorPin(res.data?.message || 'PIN incorrecto');
      }
    } catch (err) {
      setErrorPin(err.response?.data?.message || 'PIN incorrecto. Consulta al administrador de la clínica.');
    } finally {
      setActivando(false);
    }
  };

  const handleDesvincular = () => {
    localStorage.removeItem('kiosco_device_token');
    localStorage.removeItem('kiosco_device_nombre');
    setKioscoAutenticado(false);
    setInfoDispositivo(null);
    setMostrarModalDesvincular(false);
    setPinKiosco('');
  };

  // 🌐 Detectar IP de red local y túnel público Cloudflare para que cualquier celular pueda abrir el ticket
  useEffect(() => {
    const consultarRed = async () => {
      try {
        const res = await axiosInstance.get('/turnos/red-info');
        setTunnelUrl(res.data?.tunnelUrl || '');

        if (res.data?.localIp && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
          setHostRed(`${res.data.localIp}:${window.location.port || 5000}`);
        }
      } catch {
        // Fallback a host actual
      }
    };
    consultarRed();
    const intervalRed = setInterval(consultarRed, 10000);
    return () => clearInterval(intervalRed);
  }, []);

  // 🏥 Cargar nombre oficial de la clínica / empresa
  useEffect(() => {
    const cargarClinica = async () => {
      try {
        const res = await obtenerConfiguracion();
        if (res.data?.nombreEmpresa) {
          setNombreClinica(res.data.nombreEmpresa);
        } else if (res.data?.nombre) {
          setNombreClinica(res.data.nombre);
        }
      } catch {
        const guardada = localStorage.getItem('kiosco_nombre_clinica');
        if (guardada) setNombreClinica(guardada);
      }
    };
    cargarClinica();
  }, []);

  // 📡 Registro de dispositivo Kiosco en WebSockets y consulta de estado de impresora
  useEffect(() => {
    if (!kioscoAutenticado) return;

    if (socket?.connected) {
      socket.emit('dispositivo:registrar', {
        tipo: 'kiosco',
        nombre: nombreDispositivo || 'Kiosco de Autoservicio (Recepción)',
        detalles: { resolucion: `${window.innerWidth}x${window.innerHeight}` }
      });
    }

    const checkPrinter = async () => {
      const st = await getEstadoImpresora();
      setEstadoImpresora(st);
    };

    checkPrinter();
    const interval = setInterval(checkPrinter, 20000);

    return () => clearInterval(interval);
  }, [kioscoAutenticado, nombreDispositivo]);

  // 🔄 Sincronización en vivo con cambios realizados por el Administrador
  useEffect(() => {
    const actualizarServicios = () => {
      const todos = getServiciosKiosco();
      setServiciosKiosco(todos.filter((s) => s.activo !== false));
    };

    window.addEventListener('kiosco:config_updated', actualizarServicios);
    window.addEventListener('storage', actualizarServicios);

    return () => {
      window.removeEventListener('kiosco:config_updated', actualizarServicios);
      window.removeEventListener('storage', actualizarServicios);
    };
  }, []);

  // 📱 Generación de Código QR con URL al Ticket Digital (Priorizando Túnel Cloudflare para celulares 4G/5G y WiFi)
  useEffect(() => {
    if (!ticketEmitido) {
      setQrCodeUrl('');
      return;
    }

    const fechaTicket = ticketEmitido.fechaHora || new Date().toLocaleDateString('es-MX', {
      day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    const protocolo = window.location.protocol;
    const baseOrigin = tunnelUrl ? tunnelUrl.replace(/\/+$/, '') : `${protocolo}//${hostRed}`;
    const urlTicket = `${baseOrigin}/ticket-digital?numero=${encodeURIComponent(ticketEmitido.numero)}&servicio=${encodeURIComponent(ticketEmitido.tituloServicio || ticketEmitido.servicio)}&clinica=${encodeURIComponent(nombreClinica)}&fecha=${encodeURIComponent(fechaTicket)}&autodownload=1`;

    QRCode.toDataURL(urlTicket, {
      width: 250,
      margin: 2,
      color: {
        dark: '#1e1b4b',
        light: '#ffffff'
      },
      errorCorrectionLevel: 'M'
    })
      .then((url) => setQrCodeUrl(url))
      .catch((err) => console.error('Error generando QR del turno:', err));
  }, [ticketEmitido, nombreClinica, hostRed, tunnelUrl]);


  // 🖨️ Impresión manual opcional a demanda del paciente
  const handleImprimirTicketManual = async () => {
    if (!ticketEmitido || imprimiendoManual) return;
    setImprimiendoManual(true);
    try {
      if (estadoImpresora.modo === 'bluetooth') {
        await imprimirBluetooth(ticketEmitido);
      } else {
        window.print();
      }
    } catch (e) {
      console.error('Error al imprimir ticket térmico manual:', e);
      window.print();
    } finally {
      setTimeout(() => setImprimiendoManual(false), 2000);
    }
  };

  const handleFinalizar = () => {
    setTicketEmitido(null);
  };

  // ⏳ Retorno automático al menú de servicios tras 30 segundos de cortesía
  useEffect(() => {
    if (!ticketEmitido) {
      setSegundosRestantes(30);
      return;
    }
    setSegundosRestantes(30);
    const interval = setInterval(() => {
      setSegundosRestantes((prev) => {
        if (prev <= 1) {
          setTicketEmitido(null);
          return 30;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [ticketEmitido]);

  // 🎫 Emisión de ticket inmediata al presionar el servicio
  const handleSeleccionarServicio = async (item) => {
    setLoading(true);
    try {
      const res = await crearTurno({
        nombrePaciente: item.titulo,
        servicio: item.servicio,
        prioridad: item.prioridad,
        consultorio: item.consultorio || (item.id === 'consulta' ? 'Consultorio 5' : 'Consultorio 1'),
        motivo: `Kiosco: ${item.titulo}`
      });
      const nuevo = res.data?.data;
      const ahora = new Date();
      const fechaTexto = ahora.toLocaleDateString('es-MX', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      setTicketEmitido({
        ...nuevo,
        tituloServicio: item.titulo,
        fechaHora: fechaTexto
      });
    } catch (err) {
      console.error(err);
      if (err.response?.status === 403) {
        localStorage.removeItem('kiosco_device_token');
        setKioscoAutenticado(false);
        setErrorPin(err.response?.data?.message || 'Dispositivo no autorizado. Requiere PIN de la clínica.');
      }
    } finally {
      setLoading(false);
    }
  };

  // ⏳ Pantalla de carga mientras se verifica el token del dispositivo
  if (verificandoDispositivo) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-white select-none">
        <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-xs uppercase font-bold tracking-widest text-indigo-300">
          Verificando autorización de la terminal...
        </p>
      </div>
    );
  }

  // 🔒 Pantalla de Bloqueo / Activación para Tabletas no autorizadas
  if (!kioscoAutenticado) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white flex flex-col justify-between p-4 md:p-8 relative overflow-hidden select-none font-sans">
        {/* Orbes de luz de fondo */}
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-500/15 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-500/15 rounded-full blur-[140px] pointer-events-none" />

        {/* Encabezado Superior */}
        <div className="flex justify-between items-center relative z-10 border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center">
              <BuildingOffice2Icon className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-sm font-black uppercase tracking-wider text-white">{nombreClinica}</h1>
              <p className="text-[10px] text-indigo-300 font-bold uppercase tracking-widest">Kiosco de Autoservicio</p>
            </div>
          </div>
          <div className="px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-500/15 text-rose-300 border border-rose-500/30 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            Terminal Protegida
          </div>
        </div>

        {/* Tarjeta Central de Activación */}
        <div className="my-auto max-w-md mx-auto w-full relative z-10 py-6">
          <Motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-slate-900/90 backdrop-blur-xl border border-slate-800/80 p-6 md:p-8 rounded-3xl shadow-2xl text-center space-y-5"
          >
            <div className="w-16 h-16 mx-auto rounded-3xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shadow-inner">
              <LockClosedIcon className="w-8 h-8" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-black uppercase tracking-tight text-white">
                Dispositivo No Autorizado
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Por seguridad, la emisión de turnos está restringida a terminales autorizadas por la clínica. Para habilitar esta tableta, ingresa el PIN maestro.
              </p>
            </div>

            {/* Nombre del Dispositivo */}
            <div className="text-left space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Nombre para esta Tableta:
              </label>
              <input 
                type="text"
                value={nombreDispositivo}
                onChange={(e) => setNombreDispositivo(e.target.value)}
                placeholder="Ej: Tableta Sala de Espera"
                className="w-full bg-slate-950/80 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 font-medium"
              />
            </div>

            {/* Indicador de Dígitos PIN */}
            <div className="space-y-2 pt-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                PIN de Activación:
              </label>
              <div className="flex justify-center items-center gap-3 py-1">
                {[0, 1, 2, 3].map((idx) => {
                  const hasValue = pinKiosco.length > idx;
                  return (
                    <div 
                      key={idx}
                      className={`w-4 h-4 rounded-full border-2 transition-all duration-200 ${
                        hasValue 
                          ? 'bg-indigo-500 border-indigo-400 scale-110 shadow-lg shadow-indigo-500/50' 
                          : 'border-slate-700 bg-slate-800/60'
                      }`}
                    />
                  );
                })}
              </div>
              {pinKiosco && (
                <span className="text-[11px] font-mono font-bold text-indigo-300">
                  {pinKiosco.length} dígitos ingresados
                </span>
              )}
            </div>

            {/* Teclado Numérico Táctil */}
            <div className="grid grid-cols-3 gap-2.5 max-w-xs mx-auto">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'].map((tecla) => (
                <button
                  key={tecla}
                  type="button"
                  onClick={() => {
                    if (tecla === 'C') {
                      setPinKiosco('');
                      setErrorPin('');
                    } else if (tecla === '⌫') {
                      setPinKiosco(prev => prev.slice(0, -1));
                      setErrorPin('');
                    } else {
                      if (pinKiosco.length < 8) {
                        setPinKiosco(prev => prev + tecla);
                        setErrorPin('');
                      }
                    }
                  }}
                  className={`py-3.5 rounded-2xl font-black text-sm transition-all select-none cursor-pointer active:scale-95 ${
                    tecla === 'C'
                      ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25'
                      : tecla === '⌫'
                      ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/25'
                      : 'bg-slate-800/90 hover:bg-slate-700 text-white border border-slate-700/60 shadow-sm'
                  }`}
                >
                  {tecla}
                </button>
              ))}
            </div>

            {errorPin && (
              <Motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold"
              >
                {errorPin}
              </Motion.div>
            )}

            {/* Botón de Activación */}
            <button
              type="button"
              disabled={activando || pinKiosco.length < 4}
              onClick={handleActivarDispositivo}
              className={`w-full py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg ${
                activando || pinKiosco.length < 4
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                  : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-indigo-600/30 cursor-pointer active:scale-98'
              }`}
            >
              {activando ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Verificando PIN...</span>
                </>
              ) : (
                <>
                  <ShieldCheckIcon className="w-4 h-4" />
                  <span>Vincular y Habilitar Dispositivo</span>
                </>
              )}
            </button>

            {/* Nota amigable para pacientes */}
            <div className="pt-3 border-t border-slate-800 text-[11px] text-slate-500 space-y-1">
              <p>¿Eres paciente y escaneaste el código QR?</p>
              <p className="text-slate-400 font-medium">
                Tu comprobante de turno se consulta directamente en el enlace de tu ticket digital sin requerir PIN.
              </p>
            </div>
          </Motion.div>
        </div>

        {/* Pie de Página */}
        <div className="text-center text-[10px] text-slate-600 font-bold uppercase tracking-wider relative z-10">
          LABSYSPRO MEDICAL HIS • SEGURIDAD DE PUNTO DE ACCESO
        </div>
      </div>
    );
  }

  return (
    <div className={styles.screen}>
      {/* 🏢 Orbes de diseño de fondo */}
      <div className={styles.orbBlue} />
      <div className={styles.orbIndigo} />

      {/* 🟢 Badge de Modo Ticket Digital Ecológico & Dispositivo Autorizado */}
      <div className="absolute top-4 right-6 z-30 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setMostrarModalDesvincular(true)}
          className="px-3 py-1.5 rounded-full text-[11px] font-bold tracking-wider backdrop-blur-md flex items-center gap-1.5 shadow-sm border border-indigo-200 bg-white/90 text-indigo-900 hover:bg-white cursor-pointer transition-all"
          title="Ver estado de autorización del Kiosco"
        >
          <ShieldCheckIcon className="w-4 h-4 text-emerald-600" />
          <span className="hidden sm:inline">{infoDispositivo?.nombre || nombreDispositivo || 'Tablet Autorizada'}</span>
        </button>

        <div className="px-3.5 py-1.5 rounded-full text-[11px] font-bold tracking-wider backdrop-blur-md flex items-center gap-2 shadow-sm border border-emerald-300/80 bg-emerald-500/10 text-emerald-800">
          <QrCodeIcon className="w-4 h-4 text-emerald-600" />
          <span>Ticket Digital Móvil QR • Cero Papel 🌱</span>
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        </div>

        <button
          type="button"
          onClick={() => {
            if (!document.fullscreenElement) {
              document.documentElement.requestFullscreen().catch(() => {});
            } else {
              document.exitFullscreen().catch(() => {});
            }
          }}
          className="p-2 rounded-full bg-white/80 hover:bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80 shadow-xs transition-all backdrop-blur-md cursor-pointer"
          title="Pantalla Completa"
        >
          <ArrowsPointingOutIcon className="w-4 h-4" />
        </button>
      </div>

      {/* 🖥️ Contenedor Principal: Catálogo de Servicios o Comprobante Emitido */}
      <div className={styles.mainContainer}>
        <AnimatePresence mode="wait">
          {ticketEmitido ? (
            /* 🎫 Comprobante de Ticket Generado para Impresión */
            <>
              {/* Estilos CSS específicos para impresora térmica de 80mm */}
              <style>{`
                @media print {
                  body * {
                    visibility: hidden !important;
                  }
                  #kiosco-ticket-impreso, #kiosco-ticket-impreso * {
                    visibility: visible !important;
                  }
                  #kiosco-ticket-impreso {
                    position: fixed !important;
                    left: 0 !important;
                    top: 0 !important;
                    width: 76mm !important;
                    margin: 0 !important;
                    padding: 4mm !important;
                    background: #ffffff !important;
                    color: #000000 !important;
                    border: none !important;
                    box-shadow: none !important;
                    font-family: monospace, monospace !important;
                    font-size: 13px !important;
                    line-height: 1.3 !important;
                    text-align: center !important;
                  }
                  @page {
                    size: 80mm auto;
                    margin: 0;
                  }
                }
              `}</style>

              <div
                id="kiosco-ticket-impreso"
                className={styles.ticketConfirmCard}
              >
                <div className={styles.ticketIconWrapper}>
                  <CheckCircleIcon className={styles.ticketIcon} />
                </div>

                <span className={styles.ticketEmitidoTag}>
                  ¡TICKET EMITIDO CON ÉXITO!
                </span>

                <div className={styles.ticketNumberHeader}>
                  <span className={styles.ticketNumberLabel}>SU NÚMERO DE TURNO ES:</span>
                  <span className={styles.ticketNumberText}>
                    {ticketEmitido.numero}
                  </span>
                </div>

                <div className={styles.ticketPatientBadge}>
                  <p className={styles.ticketServiceName}>{ticketEmitido.tituloServicio}</p>
                </div>

                {/* 📱 CÓDIGO QR DIGITAL DEL TURNO (SIN PAPEL) */}
                <div className="bg-gradient-to-b from-indigo-50/70 via-white to-blue-50/50 p-6 rounded-3xl border border-indigo-100 shadow-inner space-y-3 my-3 no-print">
                  <div className="flex items-center justify-center gap-2">
                    <QrCodeIcon className="w-5 h-5 text-indigo-600" />
                    <span className="text-xs font-black uppercase tracking-widest text-indigo-950">
                      Ticket Digital con QR
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase border border-emerald-200">
                      Cero Papel 🌱
                    </span>
                  </div>

                  {qrCodeUrl ? (
                    <div className="flex flex-col items-center justify-center">
                      <div className="p-3.5 bg-white rounded-2xl shadow-md border-2 border-indigo-100 hover:scale-105 transition-transform duration-200 inline-block">
                        <img
                          src={qrCodeUrl}
                          alt="Código QR del Turno"
                          className="w-48 h-48 md:w-56 md:h-56 object-contain"
                        />
                      </div>
                      <div className="mt-3 space-y-1 text-center">
                        <div className="flex items-center justify-center gap-1.5 text-xs font-black text-slate-800 uppercase tracking-wide">
                          <BuildingOffice2Icon className="w-4 h-4 text-indigo-600" />
                          <span>{nombreClinica}</span>
                        </div>
                        <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-500">
                          <ClockIcon className="w-3.5 h-3.5 text-slate-400" />
                          <span>{ticketEmitido.fechaHora}</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="w-48 h-48 flex items-center justify-center bg-white rounded-2xl border border-slate-200 mx-auto">
                      <span className="text-xs font-bold text-slate-400 animate-pulse">Generando QR...</span>
                    </div>
                  )}

                  <div className="pt-1 space-y-1">
                    <p className="text-xs font-bold text-indigo-900 bg-white/90 py-2 px-4 rounded-xl inline-block border border-indigo-100 shadow-2xs">
                      ⚡ Escanea con tu cámara: se descargará automáticamente a tu celular
                    </p>
                    {tunnelUrl ? (
                      <p className="text-[10px] text-emerald-600 font-bold flex items-center justify-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        🌐 Compatible con datos móviles (4G / 5G) y Wi-Fi
                      </p>
                    ) : (
                      <p className="text-[10px] text-amber-700 font-bold flex items-center justify-center gap-1">
                        <span>📶 Modo local: Conéctate al Wi-Fi de la clínica ({hostRed})</span>
                      </p>
                    )}
                  </div>
                </div>


                <div className={styles.ticketInstructionsWrapper}>
                  <p className={styles.ticketInstructionsText}>
                    <ClockIcon className="w-4 h-4" /> Tome asiento en la sala. Será llamado en la pantalla de turnos.
                  </p>
                  <p className="text-[11px] text-slate-400 font-bold">
                    Tómate el tiempo necesario para escanear el código QR. Al terminar, presiona el botón para finalizar.
                  </p>
                </div>

                {/* 🔘 Acciones: Finalizar (liberar pantalla) */}
                <div className="pt-2 flex flex-wrap items-center justify-center gap-3 no-print">
                  <button
                    type="button"
                    onClick={handleFinalizar}
                    className="px-8 py-4 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-2xl text-xs md:text-sm font-black uppercase tracking-wider transition-all shadow-lg shadow-indigo-500/25 flex items-center gap-2.5 cursor-pointer"
                  >
                    <CheckIcon className="w-5 h-5" />
                    <span>Listo, ya escaneé mi turno</span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/20 font-mono font-bold">
                      {segundosRestantes}s
                    </span>
                  </button>

                  {/* 🖨️ Botón temporalmente desactivado para uso futuro con impresora térmica:
                  <button
                    type="button"
                    onClick={handleImprimirTicketManual}
                    disabled={imprimiendoManual}
                    className="px-4 py-3.5 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-600 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all border border-slate-200 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <PrinterIcon className="w-4 h-4 text-slate-500" />
                    {imprimiendoManual ? 'Imprimiendo...' : 'Imprimir en papel'}
                  </button>
                  */}
                </div>

              </div>
            </>
          ) : (
            /* 🩺 Selección Directa de Servicio */
            <Motion.div
              key="servicio-select"
              {...UIClasses.motion.page}
              className={styles.motionWrapper}
            >
              <div className={styles.serviceGrid}>
                {serviciosKiosco.map((item) => {
                  const Icon = getIconComponent(item.iconoNombre);
                  return (
                    <button
                      key={item.id}
                      disabled={loading}
                      onClick={() => handleSeleccionarServicio(item)}
                      className={`${styles.serviceCard} bg-gradient-to-br ${item.gradient}`}
                    >
                      <div className={styles.serviceIconBadgeWrapper}>
                        <div className={styles.serviceIconBox}>
                          <Icon className={styles.serviceIcon} />
                        </div>
                        <span className={styles.serviceBadge}>
                          {item.badge}
                        </span>
                      </div>

                      <div className={styles.serviceTitleGroup}>
                        <h3 className={styles.serviceTitle}>
                          {item.titulo}
                        </h3>
                        <p className={styles.serviceSub}>
                          {item.subtitulo}
                        </p>
                      </div>

                      <div className={styles.serviceActionText}>
                        TOCAR PARA OBTENER TICKET ➔
                      </div>
                    </button>
                  );
                })}
              </div>
            </Motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 🏢 Pie de Página */}
      <div className={styles.footerWrapper}>
        <p className={styles.footerText}>
          SISTEMA DE TOMA DE TICKETS AUTOSERVICIO • PANTALLA TÁCTIL
        </p>
      </div>

      {/* 🔐 Modal de Información y Desvinculación de Tableta */}
      <AnimatePresence>
        {mostrarModalDesvincular && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <Motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-100 space-y-4 text-slate-800"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                    <ShieldCheckIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-sm text-slate-900">Tableta Autorizada</h3>
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Terminal de Autoservicio</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMostrarModalDesvincular(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 cursor-pointer"
                >
                  <XMarkIcon className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-xs space-y-1.5">
                <p className="flex justify-between">
                  <span className="text-slate-500 font-medium">Nombre:</span>
                  <span className="font-bold text-slate-800">{infoDispositivo?.nombre || nombreDispositivo}</span>
                </p>
                <p className="flex justify-between">
                  <span className="text-slate-500 font-medium">Estado:</span>
                  <span className="font-black text-emerald-600">● Vinculado y Activo</span>
                </p>
              </div>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                Si desvinculas este dispositivo, la tableta quedará bloqueada y volverá a solicitar el PIN maestro de la clínica para poder emitir turnos.
              </p>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMostrarModalDesvincular(false)}
                  className="flex-1 py-2.5 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                >
                  Cerrar
                </button>
                <button
                  type="button"
                  onClick={handleDesvincular}
                  className="flex-1 py-2.5 rounded-xl font-bold text-xs bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer shadow-sm"
                >
                  Desvincular Kiosco
                </button>
              </div>
            </Motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
