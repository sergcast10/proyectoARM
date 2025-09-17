import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bars3Icon,
  XMarkIcon,
  HomeIcon,
  DocumentTextIcon,
  UsersIcon,
  TicketIcon,
  CogIcon,
  IdentificationIcon as PatientsIcon,
  BriefcaseIcon  as clientIcon,
} from '@heroicons/react/24/outline';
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
    { name: 'Dashboard', icon: HomeIcon, path: '/Dashboard' },
    { name: 'Facturas', icon: DocumentTextIcon, path: '/facturas' },
    { name: 'Usuarios', icon: UsersIcon, path: '/usuarios' },
    { name: 'Cotizaciones', icon: TicketIcon, path: '/cotizaciones' },
    { name: 'Pacientes', icon: PatientsIcon, path: '/pacientes' },
    {name: 'Clientes', icon: clientIcon, path: '/clientes'},
    { name: 'Médicos', icon: clientIcon, path: '/medicos' },
    { name: 'Reportes', icon: DocumentTextIcon, path: '/reportes' },
    { name: 'Configuración', icon: CogIcon, path: '/config' },
  ];

  return (
    <div className="fixed top-0 left-0 h-screen flex z-40">
      {/* Mini sidebar */}
      <div className="w-16 bg-blue-900 text-white flex flex-col items-center py-4">
        <button onClick={() => setIsOpen(!isOpen)} className="bg-blue-600 p-2 rounded hover:bg-blue-700">
          {isOpen ? <XMarkIcon className="h-5 w-5" /> : <Bars3Icon className="h-5 w-5" />}
        </button>

        {!isOpen && (
          <nav className="flex flex-col gap-6 mt-6">
            {menuItems.map((item) => (
              <NavLink key={item.name} to={item.path}>
                <item.icon className="h-6 w-6 text-white hover:text-gray-300" />
              </NavLink>
            ))}
          </nav>
        )}
      </div>

      {/* Expandable panel */}
      <div className={`bg-blue-900 text-white shadow-lg transition-all duration-300 overflow-hidden ${isOpen ? 'w-56' : 'w-0'}`}>
        <div className="h-16 flex items-center justify-center border-b border-gray-700 px-2">
          {isOpen && <h1 className="text-lg font-bold truncate">MENU</h1>}
        </div>

        <nav className="flex-1 overflow-hidden py-2">
          <ul>
            {menuItems.map((item) => (
              <li key={item.name} className="px-2">
                <NavLink to={item.path} className={({ isActive }) => `flex items-center px-3 py-2 rounded-lg transition-colors mb-1 text-sm 
                ${ isActive ? 'bg-blue-600 text-white shadow-md' : 'text-gray-300 hover:bg-gray-700 hover:text-white'}`}>
                  <item.icon className="h-5 w-5 mr-2 shrink-0" />
                  {isOpen && <span className="truncate">{item.name}</span>}
                </NavLink>
              </li>
            ))}
          </ul>

          {/* Reportes submenu */}
          <li className="px-2 list-none">
            <button onClick={toggleReportes} className="w-full flex items-center px-3 py-2 rounded-lg text-sm text-gray-300 hover:bg-gray-700 hover:text-white">
              <DocumentTextIcon className="h-5 w-5 mr-2 shrink-0" />
              {isOpen && <span className="flex-1 text-left">Reportes</span>}
              {isOpen && <span>{reportesOpen ? '▾' : '▸'}</span>}
            </button>

            {reportesOpen && isOpen && (
              <ul className="pl-10 mt-1 space-y-1 text-sm text-gray-400 transition-all duration-300 ease-in-out">
                <li><NavLink to="/reportes/cortes">Cortes por Sucursal</NavLink></li>
                <li><NavLink to="/reportes/ventas">Ventas por Cliente</NavLink></li>
                <li><NavLink to="/reportes/examenes">Exámenes Realizados</NavLink></li>
              </ul>
            )}
          </li>
        </nav>

        {/* Footer con submenú de usuario */}
        <div className="p-2 border-t border-gray-700">
          {isOpen && (
            <div className="relative px-2 mt-4">
              <button onClick={toggleUsuarioMenu} className="w-full flex items-center justify-center py-2 rounded-lg text-sm text-white hover:bg-gray-700">
                <div className="h-8 w-8 rounded-full bg-gray-600 flex items-center justify-center">
                  <span className="text-xs">US</span>
                </div>
              </button>

              {userMenuOpen && (
                <ul className="absolute bottom-12 left-2 w-48 bg-red-800 shadow-lg rounded-lg text-sm text-white overflow-hidden z-50">
                  <li>
                    <button onClick={logout} className="w-full text-left px-4 py-2 hover:bg-red-700">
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