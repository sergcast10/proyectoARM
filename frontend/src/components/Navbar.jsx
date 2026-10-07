import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BellIcon,
  ClockIcon,
  UserIcon,
  CalendarDaysIcon,
  QuestionMarkCircleIcon,
  MagnifyingGlassIcon,
  Bars3Icon,
  Bars3BottomLeftIcon,
  ChevronDownIcon,
  ArrowRightOnRectangleIcon,
  Cog6ToothIcon,
  ShieldCheckIcon,
  SparklesIcon,
  HomeIcon,
  PresentationChartLineIcon,
  IdentificationIcon,
  TicketIcon,
  DocumentTextIcon,
  BeakerIcon,
  ClipboardDocumentCheckIcon,
  ChartBarIcon,
  BanknotesIcon,
  ReceiptPercentIcon,
  BuildingOfficeIcon,
  DocumentChartBarIcon,
  UsersIcon,
  ChatBubbleLeftRightIcon,
  XMarkIcon,
  CheckCircleIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import Swal from 'sweetalert2';
import { toast } from 'react-toastify';
import LegalDisclaimerModal from '@/components/ui/LegalDisclaimerModal';

// Módulos para la paleta de búsqueda rápida (Ctrl + K)
const QUICK_SEARCH_ITEMS = [
  { name: 'Inicio', path: '/home', category: 'General', icon: HomeIcon, roles: ['superadmin', 'admin', 'medico', 'contador', 'cliente', 'paciente'] },
  { name: 'Dashboard y Métricas', path: '/dashboard', category: 'Analítica', icon: PresentationChartLineIcon, roles: ['superadmin', 'admin', 'medico'] },
  { name: 'Expedientes de Pacientes', path: '/pacientes', category: 'Clínica', icon: IdentificationIcon, roles: ['superadmin', 'admin', 'medico'] },
  { name: 'Agenda de Citas', path: '/citas', category: 'Clínica', icon: CalendarDaysIcon, roles: ['superadmin', 'admin', 'medico', 'cliente', 'paciente'] },
  { name: 'Turnos y Kiosco', path: '/turnos', category: 'Recepción', icon: TicketIcon, roles: ['superadmin', 'admin', 'medico', 'contador', 'cliente', 'paciente'] },
  { name: 'Directorio de Médicos', path: '/medicos', category: 'Clínica', icon: UsersIcon, roles: ['superadmin', 'admin', 'paciente'] },
  { name: 'Recetas Médicas', path: '/recetas', category: 'Clínica', icon: DocumentTextIcon, roles: ['superadmin', 'admin', 'medico'] },
  { name: 'Vademécum / Medicamentos', path: '/farmacos', category: 'Clínica', icon: SparklesIcon, roles: ['superadmin', 'admin', 'medico'] },
  { name: 'Órdenes de Exámenes', path: '/ordenes', category: 'Laboratorio', icon: ClipboardDocumentCheckIcon, roles: ['superadmin', 'admin', 'contador'] },
  { name: 'Resultados de Laboratorio', path: '/laboratorio', category: 'Laboratorio', icon: BeakerIcon, roles: ['superadmin', 'admin', 'medico', 'cliente'] },
  { name: 'Monitoreo de Equipos', path: '/monitoreo-equipos', category: 'Laboratorio', icon: ChartBarIcon, roles: ['superadmin', 'admin'] },
  { name: 'Facturación & Cobranza', path: '/facturas', category: 'Finanzas', icon: BanknotesIcon, roles: ['superadmin', 'admin', 'contador', 'cliente'] },
  { name: 'Cotizaciones', path: '/cotizaciones', category: 'Finanzas', icon: ReceiptPercentIcon, roles: ['superadmin', 'admin', 'contador', 'cliente'] },
  { name: 'Empresas y Convenios', path: '/clientes', category: 'Finanzas', icon: BuildingOfficeIcon, roles: ['superadmin', 'admin', 'contador'] },
  { name: 'Reportes del Sistema', path: '/reportes', category: 'Gestión', icon: DocumentChartBarIcon, roles: ['superadmin', 'admin', 'contador'] },
  { name: 'Gestión de Usuarios', path: '/usuarios', category: 'Seguridad', icon: UsersIcon, roles: ['superadmin', 'admin'] },
  { name: 'Configuración General', path: '/config', category: 'Sistema', icon: Cog6ToothIcon, roles: ['superadmin', 'admin'] },
  { name: 'Bitácora de Auditoría', path: '/logs', category: 'Seguridad', icon: ShieldCheckIcon, roles: ['superadmin', 'admin'] },
  { name: 'Asistente WhatsApp', path: '/whatsapp', category: 'IA & Mensajería', icon: ChatBubbleLeftRightIcon, roles: ['superadmin', 'admin', 'medico', 'contador'] },
];

export default function Navbar({
  isOpen,
  setIsOpen,
  notifCount,
  setNotifCount,
  notifications,
  setNotifications,
  onOpenHelp,
  isConnected = true,
}) {
  const navigate = useNavigate();

  // Estados locales
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showLegalModal, setShowLegalModal] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Referencias para detección de clics fuera
  const notifRef = useRef(null);
  const userRef = useRef(null);
  const searchInputRef = useRef(null);

  // Datos del usuario desde sesión
  const nickname = localStorage.getItem('nickname') || 'Usuario';
  const rol = (localStorage.getItem('rol') || 'Admin').toLowerCase();
  const clinicaNombre = localStorage.getItem('clinicaNombre') || 'LABSYS PRO';

  // Iniciales del usuario
  const userInitials = useMemo(() => {
    if (!nickname) return 'US';
    const parts = nickname.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return nickname.substring(0, 2).toUpperCase();
  }, [nickname]);

  // Color de badge según rol
  const roleBadgeStyle = useMemo(() => {
    switch (rol) {
      case 'superadmin':
        return 'bg-purple-50 text-purple-700 border-purple-200 ring-purple-500/10';
      case 'admin':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200 ring-indigo-500/10';
      case 'medico':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-500/10';
      case 'contador':
        return 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-500/10';
      case 'cliente':
      case 'paciente':
        return 'bg-cyan-50 text-cyan-700 border-cyan-200 ring-cyan-500/10';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200 ring-slate-500/10';
    }
  }, [rol]);

  // Cerrar dropdowns al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifDropdown(false);
      }
      if (userRef.current && !userRef.current.contains(event.target)) {
        setShowUserDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Atajo de teclado: Ctrl + K o Cmd + K para abrir buscador rápido
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setShowSearchModal((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Foco automático al abrir modal de búsqueda
  useEffect(() => {
    if (showSearchModal) {
      setSearchQuery('');
      setSelectedIndex(0);
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
  }, [showSearchModal]);

  // Filtrar módulos accesibles por el rol actual y query
  const filteredModules = useMemo(() => {
    const accessible = QUICK_SEARCH_ITEMS.filter((item) => item.roles.includes(rol));
    if (!searchQuery.trim()) return accessible;
    const q = searchQuery.toLowerCase();
    return accessible.filter(
      (item) => item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)
    );
  }, [rol, searchQuery]);

  // Manejador de teclado en la paleta de búsqueda
  const handleSearchKeyNavigation = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1 < filteredModules.length ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 >= 0 ? prev - 1 : filteredModules.length - 1));
    } else if (e.key === 'Enter' && filteredModules[selectedIndex]) {
      e.preventDefault();
      navigate(filteredModules[selectedIndex].path);
      setShowSearchModal(false);
    } else if (e.key === 'Escape') {
      setShowSearchModal(false);
    }
  };

  // Limpiar notificaciones
  const handleLimpiarNotificaciones = () => {
    setNotifCount(0);
    setNotifications([]);
    setShowNotifDropdown(false);
    toast.info('Notificaciones marcadas como leídas', { position: 'top-right', autoClose: 2000 });
  };

  // Cerrar sesión
  const handleLogout = async () => {
    setShowUserDropdown(false);
    const result = await Swal.fire({
      title: '¿Cerrar sesión?',
      text: 'Se finalizará tu sesión actual en el sistema.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#4f46e5',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'Sí, salir',
      cancelButtonText: 'Cancelar',
      customClass: {
        popup: 'rounded-3xl shadow-2xl border border-slate-100 font-sans',
        confirmButton: 'rounded-xl font-bold px-6 py-2.5',
        cancelButton: 'rounded-xl font-bold px-6 py-2.5'
      }
    });

    if (result.isConfirmed) {
      localStorage.clear();
      navigate('/login');
      toast.success('Has cerrado sesión correctamente', { position: 'top-right', autoClose: 3000 });
    }
  };

  return (
    <>
      <header className="h-20 bg-white/80 backdrop-blur-xl border-b border-slate-200/80 flex items-center justify-between px-4 sm:px-8 sticky top-0 z-30 transition-all duration-300">
        
        {/* Lado Izquierdo: Botón Toggle Sidebar + Marca & Clínica */}
        <div className="flex items-center gap-3 sm:gap-5" id="tour-topbar-brand">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="p-2.5 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-indigo-50/70 border border-slate-200/60 transition-all active:scale-95 cursor-pointer shadow-xs"
            title={isOpen ? "Ocultar menú lateral" : "Mostrar menú lateral"}
            aria-label="Alternar menú lateral"
          >
            {isOpen ? (
              <Bars3BottomLeftIcon className="w-5 h-5 transition-transform" />
            ) : (
              <Bars3Icon className="w-5 h-5 transition-transform" />
            )}
          </button>

          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-lg sm:text-xl font-black text-slate-800 uppercase tracking-tighter flex items-center gap-1.5">
                LABSYS <span className="text-indigo-600 font-extrabold">PRO</span>
              </span>

              {/* Indicador de conexión en tiempo real */}
              <div 
                className={`hidden sm:flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wide border shadow-2xs ${
                  isConnected 
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
                title={isConnected ? 'Conexión Socket.IO activa en tiempo real' : 'Reconectando con el servidor...'}
              >
                <span className="relative flex h-2 w-2">
                  {isConnected && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  )}
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${isConnected ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                </span>
                <span className="capitalize">{isConnected ? 'En Línea' : 'Reconectando'}</span>
              </div>
            </div>

            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate max-w-[160px] sm:max-w-[260px]">
              {clinicaNombre}
            </span>
          </div>
        </div>

        {/* Centro: Buscador Rápido Global (Ctrl + K) */}
        <div className="hidden md:flex items-center justify-center flex-1 max-w-md mx-6">
          <button
            onClick={() => setShowSearchModal(true)}
            className="w-full flex items-center justify-between px-4 py-2.5 bg-slate-100/70 hover:bg-white hover:shadow-md border border-slate-200/80 rounded-2xl text-slate-400 hover:text-slate-600 transition-all duration-200 group cursor-pointer"
            title="Búsqueda rápida de módulos (Ctrl + K)"
          >
            <div className="flex items-center gap-3">
              <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
              <span className="text-xs font-semibold text-slate-500 group-hover:text-slate-700">
                Buscar módulo o acción...
              </span>
            </div>
            <kbd className="hidden lg:inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-bold text-slate-500 bg-white border border-slate-200 rounded-md shadow-2xs group-hover:border-indigo-300">
              Ctrl K
            </kbd>
          </button>
        </div>

        {/* Lado Derecho: Acciones, Notificaciones & Perfil */}
        <div className="flex items-center gap-2 sm:gap-4">
          
          {/* Botón Buscar en móvil */}
          <button
            onClick={() => setShowSearchModal(true)}
            className="md:hidden p-2.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-50 rounded-xl border border-slate-200/60 transition-all cursor-pointer shadow-xs"
            title="Buscar módulo (Ctrl + K)"
          >
            <MagnifyingGlassIcon className="w-5 h-5" />
          </button>

          {/* Botón Centro de Ayuda & Tour */}
          <button
            id="tour-topbar-help"
            onClick={onOpenHelp}
            className="flex items-center gap-2 px-3 py-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50/70 rounded-xl border border-slate-200/70 transition-all duration-200 font-bold text-xs uppercase tracking-wider shadow-xs cursor-pointer active:scale-95"
            title="Centro de Ayuda, Guía y Tour (Alt + G)"
          >
            <QuestionMarkCircleIcon className="w-5 h-5 text-indigo-500" />
            <span className="hidden xl:inline text-[11px]">Guía / Tour</span>
          </button>

          {/* Dropdown de Notificaciones */}
          <div className="relative" ref={notifRef} id="tour-topbar-notifications">
            <button
              onClick={() => setShowNotifDropdown(!showNotifDropdown)}
              className="p-2.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-50 transition-all duration-200 relative rounded-xl border border-slate-200/70 cursor-pointer shadow-xs active:scale-95"
              title="Notificaciones y Avisos de Agenda"
            >
              <BellIcon className="w-5 h-5" />
              {notifCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 bg-gradient-to-r from-red-500 to-rose-600 rounded-full border-2 border-white text-[10px] font-black text-white flex items-center justify-center animate-pulse shadow-sm">
                  {notifCount > 99 ? '99+' : notifCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {showNotifDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.96 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="absolute right-0 mt-3 w-84 sm:w-96 bg-white/95 backdrop-blur-2xl rounded-3xl shadow-2xl border border-slate-200/80 z-50 overflow-hidden divide-y divide-slate-100"
                >
                  <div className="p-4 sm:p-5 flex items-center justify-between bg-slate-50/70">
                    <div className="flex items-center gap-2">
                      <BellIcon className="w-4 h-4 text-indigo-600" />
                      <h3 className="font-black text-xs text-slate-800 uppercase tracking-wider">
                        Notificaciones
                      </h3>
                      {notifCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-black">
                          {notifCount} nuevas
                        </span>
                      )}
                    </div>
                    {notifications.length > 0 && (
                      <button
                        onClick={handleLimpiarNotificaciones}
                        className="text-[11px] font-bold text-slate-400 hover:text-indigo-600 transition-colors flex items-center gap-1 cursor-pointer"
                        title="Marcar todas como leídas"
                      >
                        <CheckCircleIcon className="w-3.5 h-3.5" />
                        Limpiar
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto custom-scrollbar divide-y divide-slate-50">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center flex flex-col items-center justify-center">
                        <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-300 flex items-center justify-center mb-3">
                          <BellIcon className="w-6 h-6" />
                        </div>
                        <p className="text-xs font-bold text-slate-600">Todo al día</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">No tienes notificaciones pendientes</p>
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className="p-4 hover:bg-slate-50/80 transition-colors flex items-start gap-3.5"
                        >
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-white shadow-2xs ${
                              n.isCitaHoy
                                ? 'bg-amber-500'
                                : n.type === 'error'
                                ? 'bg-rose-500'
                                : 'bg-indigo-600'
                            }`}
                          >
                            {n.isCitaHoy ? (
                              <CalendarDaysIcon className="w-4 h-4" />
                            ) : (
                              <UserIcon className="w-4 h-4" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-slate-700 font-medium leading-snug">
                              <span className="font-black text-slate-900">{n.nickname}</span>{' '}
                              {n.action}
                            </p>
                            <div className="mt-1.5 flex items-center justify-between">
                              <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                                <ClockIcon className="w-3 h-3" />
                                {n.timestamp instanceof Date
                                  ? n.timestamp.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
                                  : new Date(n.timestamp).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
                              </span>
                              {n.isCitaHoy && (
                                <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[9px] font-black rounded-md">
                                  Cita Hoy
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Separador vertical */}
          <div className="h-8 w-px bg-slate-200/80 mx-1"></div>

          {/* Perfil de Usuario con Menú Desplegable */}
          <div className="relative" ref={userRef} id="tour-topbar-profile">
            <button
              onClick={() => setShowUserDropdown(!showUserDropdown)}
              className="flex items-center gap-2.5 sm:gap-3 p-1.5 sm:pr-3 rounded-2xl hover:bg-slate-100/70 border border-transparent hover:border-slate-200/60 transition-all duration-200 cursor-pointer group"
              title="Opciones de cuenta"
            >
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-600 shadow-md shadow-indigo-500/20 flex items-center justify-center text-white font-black text-xs tracking-wider">
                {userInitials}
              </div>

              <div className="text-left hidden sm:block">
                <p className="text-xs font-black text-slate-800 uppercase tracking-tight truncate max-w-[120px]">
                  {nickname}
                </p>
                <span
                  className={`inline-block px-2 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wider border ring-1 ${roleBadgeStyle}`}
                >
                  {rol}
                </span>
              </div>

              <ChevronDownIcon
                className={`w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 transition-transform duration-200 ${
                  showUserDropdown ? 'rotate-180 text-indigo-600' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {showUserDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.96 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="absolute right-0 mt-3 w-64 bg-white/95 backdrop-blur-2xl rounded-3xl shadow-2xl border border-slate-200/80 z-50 overflow-hidden divide-y divide-slate-100"
                >
                  {/* Cabecera del usuario */}
                  <div className="p-4 bg-slate-50/70">
                    <p className="text-xs font-black text-slate-900 uppercase tracking-tight truncate">
                      {nickname}
                    </p>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">
                      Rol: <span className="text-indigo-600 font-black">{rol}</span>
                    </p>
                    <p className="text-[10px] text-slate-400 truncate mt-1">
                      {clinicaNombre}
                    </p>
                  </div>

                  {/* Enlaces y acciones */}
                  <div className="p-2 space-y-1">
                    {(rol === 'superadmin' || rol === 'admin') && (
                      <Link
                        to="/config"
                        onClick={() => setShowUserDropdown(false)}
                        className="w-full flex items-center gap-3 px-3 py-2.5 text-xs font-bold text-slate-700 hover:text-indigo-600 hover:bg-indigo-50/60 rounded-xl transition-all"
                      >
                        <Cog6ToothIcon className="w-4 h-4 text-slate-400" />
                        <span>Configuración del Sistema</span>
                      </Link>
                    )}

                    <button
                      onClick={() => {
                        setShowUserDropdown(false);
                        onOpenHelp?.();
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 text-xs font-bold text-slate-700 hover:text-indigo-600 hover:bg-indigo-50/60 rounded-xl transition-all cursor-pointer text-left"
                    >
                      <QuestionMarkCircleIcon className="w-4 h-4 text-slate-400" />
                      <span>Guía y Tour Interactivo</span>
                    </button>

                    <button
                      onClick={() => {
                        setShowUserDropdown(false);
                        setShowLegalModal(true);
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 text-xs font-bold text-slate-700 hover:text-indigo-600 hover:bg-indigo-50/60 rounded-xl transition-all cursor-pointer text-left"
                    >
                      <ShieldCheckIcon className="w-4 h-4 text-slate-400" />
                      <span>Términos Legales & Licencia</span>
                    </button>
                  </div>

                  {/* Cerrar Sesión */}
                  <div className="p-2 bg-slate-50/40">
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-3 py-2.5 text-xs font-black text-rose-600 hover:bg-rose-50 rounded-xl transition-all cursor-pointer text-left uppercase tracking-wider"
                    >
                      <ArrowRightOnRectangleIcon className="w-4 h-4 text-rose-500" />
                      <span>Cerrar Sesión</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

        </div>
      </header>

      {/* Modal / Paleta de Búsqueda Rápida (Ctrl + K) */}
      <AnimatePresence>
        {showSearchModal && (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -20 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Barra de entrada de búsqueda */}
              <div className="relative border-b border-slate-100 flex items-center px-5 py-4">
                <MagnifyingGlassIcon className="w-5 h-5 text-indigo-600 mr-3 flex-shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSelectedIndex(0);
                  }}
                  onKeyDown={handleSearchKeyNavigation}
                  placeholder="Escribe para buscar un módulo o pantalla..."
                  className="w-full bg-transparent text-sm text-slate-800 placeholder-slate-400 focus:outline-none font-medium"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <XMarkIcon className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => setShowSearchModal(false)}
                  className="ml-3 p-1.5 rounded-lg bg-slate-100 text-slate-400 hover:text-slate-700 text-xs font-mono font-bold cursor-pointer"
                >
                  ESC
                </button>
              </div>

              {/* Lista de resultados */}
              <div className="max-h-96 overflow-y-auto p-2 custom-scrollbar space-y-1">
                {filteredModules.length === 0 ? (
                  <div className="p-8 text-center">
                    <p className="text-xs font-bold text-slate-600">No se encontraron resultados</p>
                    <p className="text-[11px] text-slate-400 mt-1">Intenta con otro término de búsqueda</p>
                  </div>
                ) : (
                  filteredModules.map((item, index) => {
                    const Icon = item.icon;
                    const isSelected = index === selectedIndex;
                    return (
                      <button
                        key={item.path}
                        onClick={() => {
                          navigate(item.path);
                          setShowSearchModal(false);
                        }}
                        onMouseEnter={() => setSelectedIndex(index)}
                        className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl transition-all cursor-pointer text-left ${
                          isSelected
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                            : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`p-2 rounded-xl ${
                              isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <p
                              className={`text-xs font-bold ${
                                isSelected ? 'text-white' : 'text-slate-800'
                              }`}
                            >
                              {item.name}
                            </p>
                            <p
                              className={`text-[10px] font-semibold ${
                                isSelected ? 'text-indigo-200' : 'text-slate-400'
                              }`}
                            >
                              {item.category}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-md ${
                            isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-400'
                          }`}
                        >
                          Ir ➔
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Pie de la paleta */}
              <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-medium px-4">
                <span>Navega con las flechas <kbd className="font-mono bg-white px-1 py-0.5 rounded border border-slate-200">↑</kbd> <kbd className="font-mono bg-white px-1 py-0.5 rounded border border-slate-200">↓</kbd></span>
                <span>Seleccionar <kbd className="font-mono bg-white px-1 py-0.5 rounded border border-slate-200">↵ Enter</kbd></span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal de Aviso Legal & Auditoría */}
      <LegalDisclaimerModal
        isOpen={showLegalModal}
        onClose={() => setShowLegalModal(false)}
      />
    </>
  );
}
