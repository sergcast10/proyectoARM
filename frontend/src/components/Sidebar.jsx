import { UIClasses } from '@/styles/UIClasses';
import {
  ArrowRightOnRectangleIcon,
  Bars3Icon,
  BeakerIcon,
  CalendarDaysIcon,
  ChartBarIcon,
  ChatBubbleLeftRightIcon,
  ChevronDownIcon,
  ClipboardDocumentCheckIcon,
  CogIcon,
  DocumentChartBarIcon,
  DocumentTextIcon,
  HomeIcon,
  ListBulletIcon,
  IdentificationIcon as PatientsIcon,
  PresentationChartLineIcon,
  SparklesIcon,
  TicketIcon,
  UsersIcon,
  XMarkIcon,
  BuildingOffice2Icon,
  ShieldCheckIcon,
  CircleStackIcon
} from '@heroicons/react/24/outline';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import LegalDisclaimerModal from '@/components/ui/LegalDisclaimerModal';
import BackupModal from '@/components/ui/BackupModal';

// Importación de SVG como componentes de React
import ClientIcon from '@/assets/icons/corporativo.svg?react';
import FacturaIcon from '@/assets/icons/factura.svg?react';
import MedicoIcon from '@/assets/icons/medico.svg?react';

export default function Sidebar({ isOpen, setIsOpen }) {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [showLegalModal, setShowLegalModal] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const navigate = useNavigate();

  const toggleUsuarioMenu = () => setUserMenuOpen((prev) => !prev);

  const nickname = localStorage.getItem('nickname') || 'Usuario';
  const rol = (localStorage.getItem('rol') || 'paciente').toLowerCase();
  const clinicaNombre = localStorage.getItem('clinicaNombre') || 'UNIDAD DE DIAGNÓSTICO SALUD+PLUS';

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('nickname');
    localStorage.removeItem('rol');
    localStorage.removeItem('tenantId');
    localStorage.removeItem('clinicaNombre');
    navigate('/login');
  };

  const allSections = [
    {
      title: 'Panel Principal',
      roles: ['superadmin', 'admin', 'medico', 'contador', 'cliente', 'paciente'],
      items: [
        { name: 'Inicio', icon: HomeIcon, path: '/home', roles: ['superadmin', 'admin', 'medico', 'contador', 'cliente', 'paciente'] },
        { name: 'Dashboard y Métricas', icon: PresentationChartLineIcon, path: '/dashboard', roles: ['superadmin', 'admin', 'medico'] },
      ]
    },
    {
      title: 'Recepción & Consulta',
      roles: ['superadmin', 'admin', 'medico', 'contador', 'cliente', 'paciente'],
      items: [
        { name: 'Pacientes', icon: PatientsIcon, path: '/pacientes', roles: ['superadmin', 'admin', 'medico'] },
        { name: 'Agenda de Citas', icon: CalendarDaysIcon, path: '/citas', roles: ['superadmin', 'admin', 'medico', 'cliente', 'paciente'] },
        { name: 'Turnos y Kiosco', icon: TicketIcon, path: '/turnos', roles: ['superadmin', 'admin', 'medico', 'contador', 'cliente', 'paciente'] },
        { name: 'Médicos', icon: MedicoIcon, path: '/medicos', roles: ['superadmin', 'admin', 'paciente'] },
        { name: 'Recetas Médicas', icon: DocumentTextIcon, path: '/recetas', roles: ['superadmin', 'admin', 'medico'] },
        { name: 'Medicamentos (Vademécum)', icon: SparklesIcon, path: '/farmacos', roles: ['superadmin', 'admin', 'medico'] },
        { name: 'WhatsApp Asistente', icon: ChatBubbleLeftRightIcon, path: '/whatsapp', roles: ['superadmin', 'admin', 'medico', 'contador'] },
      ]
    },
    {
      title: 'Laboratorio Clínico',
      roles: ['superadmin', 'admin', 'medico', 'contador', 'cliente'],
      items: [
        { name: 'Órdenes de Exámenes', icon: ClipboardDocumentCheckIcon, path: '/ordenes', roles: ['superadmin', 'admin', 'contador'] },
        { name: 'Resultados de Laboratorio', icon: BeakerIcon, path: '/laboratorio', roles: ['superadmin', 'admin', 'medico', 'cliente'] },
        { name: 'Conexión de Equipos', icon: ChartBarIcon, path: '/monitoreo-equipos', roles: ['superadmin', 'admin'] },
      ]
    },
    {
      title: 'Caja & Facturación',
      roles: ['superadmin', 'admin', 'contador', 'cliente'],
      items: [
        { name: 'Facturación', icon: FacturaIcon, path: '/facturas', roles: ['superadmin', 'admin', 'contador', 'cliente'] },
        { name: 'Cotizaciones', icon: TicketIcon, path: '/cotizaciones', roles: ['superadmin', 'admin', 'contador', 'cliente'] },
        { name: 'Empresas y Convenios', icon: ClientIcon, path: '/clientes', roles: ['superadmin', 'admin', 'contador'] },
      ]
    },
    {
      title: 'Administración',
      roles: ['superadmin', 'admin', 'contador'],
      items: [
        // { name: 'Clínicas (SaaS)', icon: BuildingOffice2Icon, path: '/organizaciones', roles: ['superadmin'] }, // Oculto temporalmente a petición
        { name: 'Reportes', icon: DocumentChartBarIcon, path: '/reportes', roles: ['superadmin', 'admin', 'contador'] },
        { name: 'Usuarios y Roles', icon: UsersIcon, path: '/usuarios', roles: ['superadmin', 'admin'] },
        { name: 'Configuración', icon: CogIcon, path: '/config', roles: ['superadmin', 'admin'] },
        { name: 'Bitácora del Sistema', icon: ListBulletIcon, path: '/logs', roles: ['superadmin', 'admin'] },
      ]
    }
  ];

  const sections = allSections
    .filter(sec => sec.roles.includes(rol))
    .map(sec => ({
      ...sec,
      items: sec.items.filter(item => item.roles.includes(rol))
    }))
    .filter(sec => sec.items.length > 0);

  const styles = UIClasses.layout;

  return (
    <div className={styles.sidebarContainer}>
      {/* 1. Mini Sidebar (Icons Only) */}
      <div className={styles.miniSidebar}>
        <button 
          onClick={() => setIsOpen(!isOpen)} 
          className={styles.toggleButton}
          title={isOpen ? "Contraer menú" : "Expandir menú"}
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
                  <item.icon className={styles.navIcon} />
                </NavLink>
              ))
            )}
          </nav>
        )}
      </div>

      {/* 2. Expanded Sidebar Panel */}
      <Motion.div 
        {...UIClasses.motion.sidebarDrawer(isOpen)}
        className={styles.expandedPanel}
        id="tour-sidebar"
      >
        <div className={styles.expandedInnerContainer}>
          <div className={styles.panelHeader}>
            <div className={styles.brandWrapper}>
              <div className={styles.brandIconWrapper}>
                <BeakerIcon className={styles.brandIcon} />
              </div>
              <div className={styles.brandTextWrapper}>
                <span className={styles.panelTitle}>LABSYS <span className={styles.brandAccent}>PRO</span></span>
                <span className={`${styles.panelSubtitle} truncate max-w-[170px] block`} title={clinicaNombre}>
                  {clinicaNombre}
                </span>
              </div>
            </div>
          </div>

          <nav className={styles.navList}>
            {sections.map((section) => (
              <div key={section.title} className={styles.navItem}>
                <h2 className={section.title ? styles.sectionTitle : "hidden"}>{section.title}</h2>
                <div className={styles.navSubList}>
                  {section.items.map((item) => {
                    const navId = item.path === '/citas' ? 'tour-nav-citas' 
                      : item.path === '/pacientes' ? 'tour-nav-pacientes' 
                      : item.path === '/laboratorio' ? 'tour-nav-laboratorio' 
                      : item.path === '/whatsapp' ? 'tour-nav-whatsapp' 
                      : undefined;

                    return (
                      <NavLink
                        key={item.name}
                        to={item.path}
                        id={navId}
                        className={({ isActive }) => 
                          `${styles.navLinkBase} ${isActive ? styles.navLinkActive : styles.navLinkInactive}`
                        }
                      >
                        <item.icon className={styles.navIcon} />
                        <span className={styles.navText}>{item.name}</span>
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* User Profile Section */}
          <div className={styles.footerContainer}>
            <div className={styles.userWrapper}>
              <button onClick={toggleUsuarioMenu} className={styles.userButton}>
                <div className={styles.userAvatar}>
                  {nickname.substring(0, 2).toUpperCase()}
                </div>
                <div className={styles.userInfoWrapper}>
                  <p className={styles.userName}>{nickname}</p>
                  <p className={`${styles.userRole} truncate max-w-[120px]`} title={clinicaNombre}>
                    {rol} {rol !== 'superadmin' ? `• ${clinicaNombre}` : '• Global'}
                  </p>
                </div>
                <ChevronDownIcon className={`${styles.userChevron} ${userMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {userMenuOpen && (
                  <Motion.div 
                    {...UIClasses.motion.userMenuPopover}
                    className={styles.userMenu}
                  >
                    {(rol === 'admin' || rol === 'superadmin') && (
                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          setShowBackupModal(true);
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs text-slate-600 hover:bg-slate-100 flex items-center gap-2 font-medium border-b border-slate-100 transition-colors"
                      >
                        <CircleStackIcon className="w-4 h-4 text-emerald-600" />
                        Copia de Seguridad (Backup)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        setShowLegalModal(true);
                      }}
                      className="w-full text-left px-4 py-2.5 text-xs text-slate-600 hover:bg-slate-100 flex items-center gap-2 font-medium border-b border-slate-100 transition-colors"
                    >
                      <ShieldCheckIcon className="w-4 h-4 text-indigo-600" />
                      Términos & Descargo Legal
                    </button>
                    <button onClick={logout} className={styles.logoutButton}>
                      <ArrowRightOnRectangleIcon className={styles.navIcon} />
                      Cerrar sesión
                    </button>
                  </Motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <LegalDisclaimerModal
            isOpen={showLegalModal}
            onClose={() => setShowLegalModal(false)}
          />

          <BackupModal
            isOpen={showBackupModal}
            onClose={() => setShowBackupModal(false)}
          />
        </div>
      </Motion.div>
    </div>
  );
}
