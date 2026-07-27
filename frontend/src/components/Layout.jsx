import { BellIcon, ClockIcon, UserIcon } from '@heroicons/react/24/outline';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { toast } from 'react-toastify';
import { io } from 'socket.io-client';
import Sidebar from '@/components/Sidebar';
import JarvisAssistant from '@/components/JarvisAssistant';
import { UIClasses } from '../styles/UIClasses';

export default function Layout({ children })  {
  const [isOpen, setIsOpen] = useState(true);
  const [notifCount, setNotifCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);

  const styles = UIClasses.layout;

  // 🔔 Notificaciones en Tiempo Real
  useEffect(() => {
    const token = localStorage.getItem('token');
    const socket = io((import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/api$/, ''), {
      auth: { token },
      withCredentials: true,
      transports: ['websocket', 'polling']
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

    return () => {
      try {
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
        {/* Usando flex-1 para que el contenido ocupe el espacio restante */}
        
        {/* Top Bar Premium */}
        <header className={styles.topBar}>
           <div className="flex items-center gap-4">
              <h1 className="text-xl font-black text-slate-800 uppercase tracking-tighter">
                  LABSYS <span className="text-indigo-600">PRO</span>
              </h1>
           </div>

           <div className="flex items-center gap-8">
              <div className="relative">
                <button 
                  onClick={() => setShowDropdown(!showDropdown)}
                  className="p-3 text-slate-400 hover:text-indigo-600 transition-all relative bg-slate-50 rounded-xl border border-slate-100"
                >
                    <BellIcon className="h-5 w-5" />
                    {notifCount > 0 && (
                      <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 rounded-full border-2 border-white text-[10px] font-black text-white flex items-center justify-center animate-pulse">
                        {notifCount}
                      </span>
                    )}
                </button>

                <AnimatePresence>
                  {showDropdown && (
                    <Motion.div
                      {...UIClasses.motion.modal}
                      className="absolute right-0 mt-4 w-96 bg-white rounded-[2rem] shadow-2xl border border-slate-100 z-50 overflow-hidden"
                    >
                      <div className="p-6 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
                        <h3 className="font-black text-xs text-slate-700 uppercase tracking-widest">Notificaciones</h3>
                        <span className="text-[9px] bg-indigo-100 text-indigo-600 px-2.5 py-1 rounded-lg font-black uppercase">Recientes</span>
                      </div>

                      <div className="max-h-96 overflow-y-auto custom-scrollbar">
                        {notifications.length === 0 ? (
                          <div className="p-12 text-center opacity-20 grayscale">
                            <BellIcon className="h-12 w-12 mx-auto mb-4" />
                            <p className="text-[10px] font-black uppercase tracking-widest">Sin actividad</p>
                          </div>
                        ) : (
                          notifications.map((n) => (
                            <div key={n.id} className="p-5 border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                              <div className="flex items-start gap-4">
                                <div className={`h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                                  n.type === 'error' ? 'bg-red-50 text-red-500' : 'bg-indigo-50 text-indigo-600'
                                }`}>
                                  <UserIcon className="h-5 w-5" />
                                </div>
                                <div className="flex-1">
                                  <p className="text-xs text-slate-600 font-bold leading-relaxed">
                                    <span className="font-black text-slate-900">{n.nickname}</span> {n.action}
                                  </p>
                                  <span className="text-[9px] text-slate-400 font-black uppercase tracking-tighter mt-2 flex items-center gap-1">
                                    <ClockIcon className="h-3 w-3" /> {n.timestamp.toLocaleTimeString()}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </Motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="h-10 w-px bg-slate-100"></div>

              <div className="flex items-center gap-4">
                  <div className="text-right hidden sm:block">
                      <p className="text-sm font-black text-slate-800 uppercase tracking-tight">Dr. Usuario</p>
                      <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Admin Global</p>
                  </div>
                  <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-600 shadow-lg shadow-indigo-100 flex items-center justify-center text-white font-black text-xs">
                    DU
                  </div>
              </div>
           </div>
        </header>

        {/* Área de Scrolleo Principal */}
        <main className={styles.mainScrollable}>
           {children || <Outlet />}
        </main>
      </div>
      
      {/* Asistente Global Flotante */}
      <JarvisAssistant />
    </div>
  );
}


