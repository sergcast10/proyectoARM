// src/components/Layout.jsx
import { useState } from 'react';
import Sidebar from '@/views/components/Sidebar';
import { Outlet } from 'react-router-dom';

export default function Layout({ children })  {
  const [isOpen, setIsOpen] = useState(true); // Estado central para el sidebar

  return (
    <div className="flex h-screen">
      <Sidebar isOpen={isOpen} setIsOpen={setIsOpen} />

      {/* Contenido que se ajusta dinámicamente */}
      <div className={`flex-1 transition-all duration-300 ${isOpen ? 'ml-72' : 'ml-16'} p-8`}>
        <h1 className="bg-blue-500 text-white p-4 text-2xl">FACTURMEX</h1>
        {children || <Outlet />}
      </div>
      
    </div>
  );
}