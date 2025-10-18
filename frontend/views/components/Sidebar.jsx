import {
  Bars3Icon,
  CogIcon,
  DocumentTextIcon,
  HomeIcon,
  IdentificationIcon as PatientsIcon,
  TicketIcon,
  UsersIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import * as styles from '../../public/NavTailwind';
// import medicoIcon from '../src/assets/icons/medico.svg?react';
import ClientIcon from '../src/assets/icons/corporativo.svg?react';
import FacturaIcon from '../src/assets/icons/factura.svg?react';
import MedicoIcon from '../src/assets/icons/medico.svg?react';
export default function Sidebar({ isOpen, setIsOpen }) {
  const [reportesOpen, setReportesOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const navigate = useNavigate();

  const toggleReportes = () => setReportesOpen((prev) => !prev);
  const toggleUsuarioMenu = () => setUserMenuOpen((prev) => !prev);

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('nickname');
    navigate('/login');
  };

const menuItems = [
  { name: 'Dashboard', icon: () => <HomeIcon className={styles.navIcon}   />, path: '/Dashboard' },
  { name: 'Facturas', icon: () => <FacturaIcon className={styles.navIcon} />, path: '/facturas' },
  { name: 'Usuarios', icon: () => <UsersIcon className={styles.navIcon} />, path: '/usuarios' },
  { name: 'Cotizaciones', icon: () => <TicketIcon className={styles.navIcon} />, path: '/cotizaciones' },
  { name: 'Pacientes', icon: () => <PatientsIcon className={styles.navIcon} />, path: '/pacientes' },
  { name: 'Clientes', icon: () => <ClientIcon className={styles.navIcon} />, path: '/clientes' },
  { name: 'Médicos', icon: () => <MedicoIcon className={styles.navIcon} />, path: '/medicos' },
  { name: 'Configuración', icon: () => <CogIcon className={styles.navIcon} />, path: '/config' },
  { name: 'Ordenes', icon: () => <DocumentTextIcon className={styles.navIcon} />, path: '/ordenes' }
];

  return (
<div className={styles.sidebarContainer}>
  <div className={styles.miniSidebar}>
    <button onClick={() => setIsOpen(!isOpen)} className={styles.toggleButton}>
      {isOpen ? <XMarkIcon className={styles.iconButton} /> : <Bars3Icon className={styles.iconButton} />}
    </button>

    {!isOpen && (
      <nav className={styles.collapsedNav}>
        {menuItems.map((item) => (
          <NavLink key={item.name} to={item.path}>
            <item.icon className={styles.collapsedIcon} />
          </NavLink>
        ))}
      </nav>
    )}
  </div>

  <div className={`${styles.expandedPanel} ${isOpen ? 'w-56' : 'w-0'}`}>
    <div className={styles.panelHeader}>
      {isOpen && <h1 className={styles.panelTitle}>MENU</h1>}
    </div>

    <nav className={styles.navList}>
      <ul>
        {menuItems.map((item) => (
          <li key={item.name} className={styles.navItem}>
            <NavLink to={item.path} className={({ isActive }) =>   `${styles.navLinkBase} ${isActive ? styles.navLinkActive : styles.navLinkInactive}`}>
              <item.icon className={styles.navIcon} />
              {isOpen && <span className={styles.navText}>{item.name}</span>}
            </NavLink>
          </li>
        ))}
      </ul>

      <li className={styles.reportesItem}>
        <button onClick={toggleReportes} className={styles.reportesButton}>
          <DocumentTextIcon className={styles.navIcon} />
          {isOpen && <span className="flex-1 text-left">Reportes</span>}
          {isOpen && <span>{reportesOpen ? '▾' : '▸'}</span>}
        </button>

        {reportesOpen && isOpen && (
          <ul className={styles.reportesSubmenu}>
            <li><NavLink to="/reportes/cortes">Cortes por Sucursal</NavLink></li>
            <li><NavLink to="/reportes/ventas">Ventas por Cliente</NavLink></li>
            <li><NavLink to="/reportes/examenes">Exámenes Realizados</NavLink></li>
          </ul>
        )}
      </li>
    </nav>

    <div className={styles.footerContainer}>
      {isOpen && (
        <div className="relative px-2 mt-4">
          <button onClick={toggleUsuarioMenu} className={styles.userButton}>
            <div className={styles.userAvatar}>
              <span className="text-xs">US</span>
            </div>
          </button>

          {userMenuOpen && (
            <ul className={styles.userMenu}>
              <li>
                <button onClick={logout} className={styles.logoutButton}>
                  Cerrar sesión
                </button>
              </li>
            </ul>
          )}
        </div>
      )}
    </div>
  </div>
</div>
  );
}