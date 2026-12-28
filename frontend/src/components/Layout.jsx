import { obtenerCitasHoy } from '@/api/citas';
import { obtenerEstadoSuscripcion } from '@/api/suscripcion';
import GuiaUsuarioModal from '@/components/GuiaUsuarioModal';
import JarvisAssistant from '@/components/JarvisAssistant';
import Navbar from '@/components/Navbar';
import Sidebar from '@/components/Sidebar';
import { useEffect, useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { toast } from 'react-toastify';
import { io } from 'socket.io-client';
import { UIClasses } from '../styles/UIClasses';

export default function Layout({ children })  {
  const [isOpen, setIsOpen] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [notifCount, setNotifCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [mostrarGuia, setMostrarGuia] = useState(false);
  const [alertaSuscripcion, setAlertaSuscripcion] = useState(null);

  const styles = UIClasses.layout;

  // ⌨️ Atajo de teclado global: Alt + G para abrir Guía de Usuario
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.altKey && (e.key === 'g' || e.key === 'G')) {
        e.preventDefault();
        setMostrarGuia(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // 🔔 Notificaciones en Tiempo Real y Citas para Hoy
  useEffect(() => {
    // 1. Cargar y notificar citas programadas para el día de hoy
    const cargarCitasHoy = async () => {
      const activeToken = localStorage.getItem('token');
      if (!activeToken) return;
      try {
        const res = await obtenerCitasHoy();
        const citasHoy = res.data?.data || [];
        if (citasHoy.length > 0) {
          setNotifCount(prev => prev + citasHoy.length);
          const notifsCitas = citasHoy.map((cita) => {
            const hora = new Date(cita.fechaHora).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
            const persona = cita.paciente ? `${cita.paciente.nombre} ${cita.paciente.apellidoPaterno || ''}` : (cita.medico?.nombre || 'Consulta');
            return {
              id: cita._id || Date.now() + Math.random(),
              action: `Cita programada HOY a las ${hora} HRS - ${persona} ("${cita.motivoVisita || 'Sin motivo'}")`,
              nickname: '📅 Agenda Hoy',
              timestamp: new Date(cita.fechaHora),
              type: 'warning',
              isCitaHoy: true
            };
          });

          setNotifications(prev => [...notifsCitas, ...prev.slice(0, 14)]);

          toast.info(`📅 Aviso de Agenda: Tienes ${citasHoy.length} cita(s) programada(s) para hoy`, {
            position: "top-right",
            autoClose: 7000
          });
        }
      } catch (err) {
        console.error('Error al verificar citas de hoy:', err);
      }
    };

    cargarCitasHoy();

    const token = localStorage.getItem('token');
    const socketUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    
    const socket = io(socketUrl, {
      auth: { token },
      withCredentials: true,
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000
    });

    socket.on('connect', () => {
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('connect_error', () => {
      // Capturar silenciosamente reintentos de conexión mientras el servidor backend reinicia
      setIsConnected(false);
    });

    socket.on('notification', (data) => {
      const { type, message } = data;
      setNotifCount(prev => prev + 1);
      setNotifications(prev => [{
        id: Date.now(),
        action: message,
        nickname: data.nickname || 'Sistema',
        timestamp: new Date(),
        type: data.type || 'info'
      }, ...prev.slice(0, 14)]);
      
      const config = { position: "top-right", autoClose: 4000 };
      switch (type) {
        case 'success': toast.success(message, config); break;
        case 'error': toast.error(message, config); break;
        case 'warning': toast.warn(message, config); break;
        default: toast.info(message, config); break;
      }
    });

    // 💳 Verificación de Membresía SaaS y escucha de alertas (Solo para superadmin)
    const rolActual = localStorage.getItem('rol');
    const handleAlertaMembresia = (e) => {
      if (e.detail && localStorage.getItem('rol') === 'superadmin') {
        setAlertaSuscripcion(e.detail);
      }
    };
    window.addEventListener('saas:alerta_membresia', handleAlertaMembresia);

    if (token && rolActual === 'superadmin') {
      obtenerEstadoSuscripcion()
        .then(res => {
          const data = res.data?.data;
          if (data) {
            if (data.estado === 'periodo_gracia') {
              setAlertaSuscripcion({ tipo: 'periodo_gracia', dias: data.diasGraciaRestantes });
            } else if (data.diasRestantes <= 5) {
              setAlertaSuscripcion({ tipo: 'por_vencer', dias: data.diasRestantes });
            }
          }
        })
        .catch(() => {
          // Silencioso en contingencia
        });
    }

    const onSuscripcionRenovada = (datos) => {
      if (localStorage.getItem('rol') === 'superadmin') {
        setAlertaSuscripcion(null);
        toast.success(datos.mensaje || '¡Suscripción SaaS renovada con éxito!', { position: 'top-right', autoClose: 5000 });
      }
    };
    socket.on('suscripcion:renovada', onSuscripcionRenovada);

    return () => {
      window.removeEventListener('saas:alerta_membresia', handleAlertaMembresia);
      socket.off('suscripcion:renovada', onSuscripcionRenovada);
      try {
        socket.off('connect_error');
        socket.off('notification');
        if (socket.connected) {
          socket.disconnect();
        } else {
          socket.close();
        }
      } catch (e) {
        // Silenciar desconexión previa en DEV StrictMode
      }
    };
  }, []);

  return (
    <div className={styles.sidebarContainer}>
      <Sidebar isOpen={isOpen} setIsOpen={setIsOpen} />

      <div className={styles.contentArea}>
        {/* Banner Preventivo de Membresía SaaS (Oculto temporalmente a petición) */}
        {false && alertaSuscripcion && localStorage.getItem('rol') === 'superadmin' && (
          <div className={`py-2 px-4 text-xs font-bold transition-all shadow-xs ${
            alertaSuscripcion.tipo === 'periodo_gracia'
              ? 'bg-rose-600 text-white'
              : 'bg-amber-400 text-amber-950'
          }`}>
            <div className="max-w-6xl mx-auto flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="text-base">⚠️</span>
                <span>
                  {alertaSuscripcion.tipo === 'periodo_gracia'
                    ? `Atención: La membresía de la clínica ha expirado. Te quedan ${alertaSuscripcion.dias || 1} día(s) de periodo de gracia antes del bloqueo total.`
                    : `Aviso de vencimiento: La membresía de tu clínica vence en ${alertaSuscripcion.dias || 1} día(s).`}
                </span>
              </div>
              <Link
                to="/membresia-vencida"
                className={`px-3 py-1 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all shadow-xs ${
                  alertaSuscripcion.tipo === 'periodo_gracia'
                    ? 'bg-white text-rose-700 hover:bg-rose-50'
                    : 'bg-amber-950 text-white hover:bg-black'
                }`}
              >
                Renovar Ahora ➔
              </Link>
            </div>
          </div>
        )}

        {/* Usando flex-1 para que el contenido ocupe el espacio restante */}
        
        {/* Navbar Moderno y Potenciado */}
        <Navbar
          isOpen={isOpen}
          setIsOpen={setIsOpen}
          notifCount={notifCount}
          setNotifCount={setNotifCount}
          notifications={notifications}
          setNotifications={setNotifications}
          onOpenHelp={() => setMostrarGuia(true)}
          isConnected={isConnected}
        />

        {/* Área de Scrolleo Principal */}
        <main className={styles.mainScrollable}>
           {children || <Outlet />}
        </main>
      </div>
      
      {/* Asistente Global Flotante */}
      <JarvisAssistant />

      {/* Modal Guía de Usuario y Tour Interactivo */}
      <GuiaUsuarioModal 
        isOpen={mostrarGuia} 
        onClose={() => setMostrarGuia(false)} 
      />
    </div>
  );
}


