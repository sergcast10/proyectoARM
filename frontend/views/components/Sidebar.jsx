import {
    ArrowRightOnRectangleIcon,
    Bars3Icon,
    BeakerIcon,
    ChevronDownIcon,
    CogIcon,
    DocumentTextIcon,
    HomeIcon,
    IdentificationIcon as PatientsIcon,
    TicketIcon,
    UsersIcon,
    XMarkIcon
} from '@heroicons/react/24/outline';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import * as styles from '../../public/NavTailwind';

// Import SVG icons as React Components (assumes SVGR is configured)
import ClientIcon from '../src/assets/icons/corporativo.svg?react';
import FacturaIcon from '../src/assets/icons/factura.svg?react';
import MedicoIcon from '../src/assets/icons/medico.svg?react';

export default function Sidebar({ isOpen, setIsOpen }) {
  const [reportesOpen, setReportesOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const navigate = useNavigate();

  const toggleReportes = () => setReportesOpen((prev) => !prev);
  const toggleUsuarioMenu = () => setUserMenuOpen((prev) => !prev);

  const nickname = localStorage.getItem('nickname') || 'Usuario';

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('nickname');
    navigate('/login');
  };

  const sections = [
    {
      title: 'Principal',
      items: [
        { name: 'Dashboard', icon: HomeIcon, path: '/Dashboard' },
      ]
    },
    {
      title: 'Ventas y Operación',
      items: [
        { name: 'Ordenes', icon: DocumentTextIcon, path: '/ordenes' },
        { name: 'Cotizaciones', icon: TicketIcon, path: '/cotizaciones' },
        { name: 'Facturas', icon: FacturaIcon, path: '/facturas' },
      ]
    },
    {
      title: 'Catálogos Clínicos',
      items: [
        { name: 'Pacientes', icon: PatientsIcon, path: '/pacientes' },
        { name: 'Clientes', icon: ClientIcon, path: '/clientes' },
        { name: 'Médicos', icon: MedicoIcon, path: '/medicos' },
      ]
    },
    {
      title: 'Sistema',
      items: [
        { name: 'Usuarios', icon: UsersIcon, path: '/usuarios' },
        { name: 'Configuración', icon: CogIcon, path: '/config' },
      ]
    }
  ];

  return (
    <div className={styles.sidebarContainer}>
      {/* 1. Mini Sidebar (Icons Only) */}
      <div className={styles.miniSidebar}>
        <button onClick={() => setIsOpen(!isOpen)} className={styles.toggleButton}>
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
                  <item.icon className="h-full w-full" />
                </NavLink>
              ))
            )}
          </nav>
        )}
      </div>

      {/* 2. Expanded Sidebar Panel */}
      <Motion.div 
        initial={false}
        animate={{ width: isOpen ? 240 : 0 }}
        transition={{ duration: 0.1, ease: 'easeOut' }}
        className={styles.expandedPanel}
      >
        <div className={styles.panelHeader}>
          <div className="flex items-center gap-2">
            <BeakerIcon className="w-8 h-8 text-indigo-500" />
            <div className="flex flex-col">
              <span className={styles.panelTitle}>LABSYS</span>
              <span className={styles.panelSubtitle}>Professional v2.0</span>
            </div>
          </div>
        </div>

        <nav className={styles.navList}>
          {sections.map((section) => (
            <div key={section.title} className="mb-6">
              <h2 className={styles.sectionTitle}>{section.title}</h2>
              <ul className="space-y-1">
                {section.items.map((item) => (
                  <li key={item.name} className={styles.navItem}>
                    <NavLink
                      to={item.path}
                      className={({ isActive }) => 
                        `${styles.navLinkBase} ${isActive ? styles.navLinkActive : styles.navLinkInactive}`
                      }
                    >
                      <item.icon className={styles.navIcon} />
                      <span className={styles.navText}>{item.name}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Special Item: Reportes */}
          <div className={styles.reportesItem}>
            <button 
              onClick={toggleReportes} 
              className={styles.reportesButton}
            >
              <DocumentTextIcon className={styles.navIcon} />
              <span className="flex-1 text-left">Reportes</span>
              <ChevronDownIcon className={`w-4 h-4 transition-transform ${reportesOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
              {reportesOpen && (
                <Motion.ul 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className={styles.reportesSubmenu}
                >
                  <li><NavLink to="/reportes/cortes" className={styles.subNavLink}>Cortes por Sucursal</NavLink></li>
                  <li><NavLink to="/reportes/ventas" className={styles.subNavLink}>Ventas por Cliente</NavLink></li>
                  <li><NavLink to="/reportes/examenes" className={styles.subNavLink}>Exámenes Realizados</NavLink></li>
                </Motion.ul>
              )}
            </AnimatePresence>
          </div>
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
                <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest leading-none mt-1">Administrador</p>
              </div>
              <ChevronDownIcon className="w-3 h-3 text-zinc-600" />
            </button>

            <AnimatePresence>
              {userMenuOpen && (
                <Motion.div 
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 10, opacity: 0 }}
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
      </Motion.div>
    </div>
  );
}