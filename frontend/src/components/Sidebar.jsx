import {
    ArrowRightOnRectangleIcon,
    Bars3Icon,
    BeakerIcon,
    ChartBarIcon,
    PresentationChartLineIcon,
    Squares2X2Icon,
    ChevronDownIcon,
    CogIcon,
    DocumentTextIcon,
    HomeIcon,
    ListBulletIcon,
    IdentificationIcon as PatientsIcon,
    TicketIcon,
    UsersIcon,
    XMarkIcon,
    CalendarDaysIcon,
    SparklesIcon,
    ClipboardDocumentCheckIcon,
    DocumentChartBarIcon
} from '@heroicons/react/24/outline';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { UIClasses } from '../styles/UIClasses';

// Import SVG icons as React Components
import ClientIcon from '@/assets/icons/corporativo.svg?react';
import FacturaIcon from '@/assets/icons/factura.svg?react';
import MedicoIcon from '@/assets/icons/medico.svg?react';

export default function Sidebar({ isOpen, setIsOpen }) {
  const [reportesOpen, setReportesOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const navigate = useNavigate();

  const toggleUsuarioMenu = () => setUserMenuOpen((prev) => !prev);

  const nickname = localStorage.getItem('nickname') || 'Usuario';
  const rol = (localStorage.getItem('rol') || 'paciente').toLowerCase();

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('nickname');
    navigate('/login');
  };

  const allSections = [
    {
      title: 'Servicios de Salud',
      roles: ['admin', 'medico', 'paciente'],
      items: [
        { name: 'Inicio', icon: HomeIcon, path: '/home', roles: ['admin', 'medico', 'paciente'] },
        { name: 'Inteligencia', icon: PresentationChartLineIcon, path: '/dashboard', roles: ['admin', 'medico', 'paciente'] },
        { name: 'Agenda Médica', icon: CalendarDaysIcon, path: '/citas', roles: ['admin', 'medico', 'paciente'] },
        { name: 'Recetario', icon: DocumentTextIcon, path: '/recetas', roles: ['admin', 'medico'] },
        { name: 'Vademécum IA', icon: SparklesIcon, path: '/farmacos', roles: ['admin', 'medico'] },
      ]
    },
    {
      title: 'Gestión Comercial',
      roles: ['admin'],
      items: [
        { name: 'Órdenes Trabajo', icon: ClipboardDocumentCheckIcon, path: '/ordenes', roles: ['admin'] },
        { name: 'Cotizaciones', icon: TicketIcon, path: '/cotizaciones', roles: ['admin'] },
        { name: 'Facturación', icon: FacturaIcon, path: '/facturas', roles: ['admin'] },
      ]
    },
    {
      title: 'Catálogos y Control',
      roles: ['admin', 'medico', 'paciente'],
      items: [
        { name: 'Expedientes', icon: PatientsIcon, path: '/pacientes', roles: ['admin'] },
        { name: 'Corporativos', icon: ClientIcon, path: '/clientes', roles: ['admin'] },
        { name: 'Especialistas', icon: MedicoIcon, path: '/medicos', roles: ['admin', 'paciente'] },
        { name: 'Laboratorio', icon: BeakerIcon, path: '/laboratorio', roles: ['admin', 'medico'] },
        { name: 'Resultados Equipos', icon: ChartBarIcon, path: '/monitoreo-equipos', roles: ['admin'] },
      ]
    },
    {
      title: 'Administración',
      roles: ['admin'],
      items: [
        { name: 'Reportes Gen.', icon: DocumentChartBarIcon, path: '/reportes', roles: ['admin'] },
        { name: 'Usuarios', icon: UsersIcon, path: '/usuarios', roles: ['admin'] },
        { name: 'Configuración', icon: CogIcon, path: '/config', roles: ['admin'] },
        { name: 'Bitácora', icon: ListBulletIcon, path: '/logs', roles: ['admin'] },
      ]
    }
  ];

  const sections = allSections
    .filter(sec => sec.roles.includes(rol))
    .map(sec => ({
      ...sec,
      items: sec.items.filter(item => item.roles.includes(rol))
    }));

  const styles = UIClasses.layout;

  return (
    <div className={styles.sidebarContainer}>
      {/* 1. Mini Sidebar (Icons Only) */}
      <div className={styles.miniSidebar}>
        <button 
          onClick={() => setIsOpen(!isOpen)} 
          className={styles.toggleButton}
        >
          {isOpen ? <XMarkIcon className={styles.iconButton} /> : <Bars3Icon className={styles.iconButton} />}
        </button>

        {!isOpen && (
          <nav className={styles.collapsedNav}>
            {sections.map(sec => 
              sec.items.map(item => (
                <NavLink 
                  key={item.name} 
                  to={item.path} 
                  className={({ isActive }) => `${styles.collapsedIcon} ${isActive ? styles.collapsedActive : ''}`}
                  title={item.name}
                >
                  <item.icon className="w-5 h-5" />
                </NavLink>
              ))
            )}
          </nav>
        )}
      </div>

      {/* 2. Expanded Sidebar Panel */}
      <Motion.div 
        initial={false}
        animate={{ 
          width: isOpen ? 320 : 0, 
          opacity: isOpen ? 1 : 0,
          x: isOpen ? 0 : -20 
        }}
        transition={UIClasses.motion.springSoft}
        className={`${styles.expandedPanel} overflow-x-hidden`}
      >
        <div className="min-w-[320px] h-full flex flex-col">
          <div className={styles.panelHeader}>
            <div className="flex items-center gap-4">
              <div className="p-2.5 bg-indigo-600 rounded-xl shadow-lg shadow-indigo-500/20">
                <BeakerIcon className="w-6 h-6 text-white" />
              </div>
              <div className="flex flex-col">
                <span className={styles.panelTitle}>LABSYS <span className="text-indigo-500 font-medium">PRO</span></span>
                <span className={styles.panelSubtitle}>HIS Management Suite</span>
              </div>
            </div>
          </div>

          <nav className={styles.navList}>
            {sections.map((section) => (
              <div key={section.title} className={styles.navItem}>
                <h2 className={styles.sectionTitle}>{section.title}</h2>
                <div className="space-y-1">
                  {section.items.map((item) => (
                    <NavLink
                      key={item.name}
                      to={item.path}
                      className={({ isActive }) => 
                        `${styles.navLinkBase} ${isActive ? styles.navLinkActive : styles.navLinkInactive}`
                      }
                    >
                      <item.icon className={styles.navIcon} />
                      <span className={styles.navText}>{item.name}</span>
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}
          </nav>

          {/* User Profile Section */}
          <div className={styles.footerContainer}>
            <div className="relative">
              <button onClick={toggleUsuarioMenu} className={styles.userButton}>
                <div className={styles.userAvatar}>
                  {nickname.substring(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 text-left truncate">
                  <p className="text-xs font-black text-white">{nickname}</p>
                  <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mt-1">{rol}</p>
                </div>
                <ChevronDownIcon className={`w-3 h-3 text-zinc-600 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {userMenuOpen && (
                  <Motion.div 
                    {...UIClasses.motion.modal}
                    className={styles.userMenu}
                  >
                    <button onClick={logout} className={styles.logoutButton}>
                      <ArrowRightOnRectangleIcon className="w-4 h-4" />
                      Cerrar sesión
                    </button>
                  </Motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </Motion.div>
    </div>
  );
}
