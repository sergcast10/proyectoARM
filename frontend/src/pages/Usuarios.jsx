import { eliminarUsuario, listaUsuarios } from "@/api/usuarios";

import UsuarioModal from "@/components/UsuarioModal";


import { 
  PencilSquareIcon, 
  TrashIcon, 
  UsersIcon,
  PlusIcon,
  ShieldCheckIcon
} from '@heroicons/react/24/outline';
import { motion as Motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { useSortableData } from '@/hooks/useSortableData';
import { UIClasses } from '@/styles/UIClasses';import { UI } from '@/components/ui/UI';


export default function ListaUsuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  async function cargarUsuarios(term = searchTerm) {
    setLoading(true);
    try {
      const res = await listaUsuarios('nombre', term);
      setUsuarios(res.data || []);
    } catch (err) {
      console.error('Error al cargar usuarios:', err);
      toast.error("Error al conectar con el servidor");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const handler = setTimeout(() => {
      cargarUsuarios();
    }, 300);
    return () => clearTimeout(handler);
  }, [searchTerm]);
  
  const handleModalClose = () => {
    setIsModalOpen(false);
    setUsuarioSeleccionado(null);
    cargarUsuarios();
  };

  const eliminarUsuarioBoton = async (usuario) => {
    const result = await Swal.fire({
      title: '¿Eliminar usuario?',
      text: `Estás a punto de eliminar a ${usuario.nombre}`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) {
      try {
        await eliminarUsuario(usuario._id);
        toast.success('Usuario eliminado correctamente');
        cargarUsuarios();
      } catch (error) {
        toast.error('Error al eliminar al usuario');
      }
    }
  };

  const { items: sortedFilas } = useSortableData(usuarios);
  const totalPages = Math.ceil(sortedFilas.length / itemsPerPage);

  const currentFilas = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedFilas.slice(start, start + itemsPerPage);
  }, [sortedFilas, currentPage]);

  return (
    <UI.Shell
      title="Usuarios del Sistema"
      subtitle="Administración de accesos y perfiles de seguridad"
      icon={UsersIcon}
      searchValue={searchTerm}
      onSearchChange={(e) => setSearchTerm(e.target.value)}
      actions={
        <Motion.button 
          whileHover={UIClasses.motion.hover}
          whileTap={UIClasses.motion.tap}
          onClick={() => { setUsuarioSeleccionado(null); setIsModalOpen(true); }} 
          className={UIClasses.buttons.primary}
        >
          <PlusIcon className="w-5 h-5" /> Nuevo Usuario
        </Motion.button>
      }
    >
      <UI.Table
        headers={["Usuario / Nickname", "Email / Rol", "F. Creación", "Estado", "Acciones"]}
        loading={loading}
        isEmpty={sortedFilas.length === 0}
        emptyIcon={ShieldCheckIcon}
        pagination={
          <UI.Pagination 
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        }
      >
        {currentFilas.map((fila, idx) => (
          <UI.Row key={fila._id} index={idx}>
            <UI.Col>
              <div className="flex flex-col">
                <span className={UIClasses.text.title}>
                  {fila.nombre}
                </span>
                <span className={UIClasses.text.description}>
                  @{fila.nickname}
                </span>
              </div>
            </UI.Col>
            <UI.Col>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-slate-600">{fila.email}</span>
                <span className={UIClasses.text.badge + " mt-1 bg-indigo-50 text-indigo-600 border-indigo-100"}>
                  {fila.rol}
                </span>
              </div>
            </UI.Col>
            <UI.Col>
              <span className="text-sm text-slate-500 font-mono">
                {fila.createdAt ? new Date(fila.createdAt).toLocaleDateString() : '---'}
              </span>
            </UI.Col>
            <UI.Col>
              <span className={fila.activo ? "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase bg-emerald-50 text-emerald-600 border border-emerald-100" : "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase bg-red-50 text-red-600 border border-red-100"}>
                {fila.activo ? 'Activo' : 'Inactivo'}
              </span>
            </UI.Col>
            <UI.Col className="text-right">
              <div className="flex justify-end gap-2">
                <button 
                  onClick={() => setUsuarioSeleccionado(fila) || setIsModalOpen(true)}
                  className={UIClasses.buttons.action}
                  title="Editar"
                >
                  <PencilSquareIcon className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => eliminarUsuarioBoton(fila)}
                  className={UIClasses.buttons.actionDanger}
                  title="Eliminar"
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              </div>
            </UI.Col>
          </UI.Row>
        ))}
      </UI.Table>

      <UsuarioModal 
        isOpen={isModalOpen} 
        onClose={handleModalClose} 
        usuario={usuarioSeleccionado} 
        loading={loading}
      />
    </UI.Shell>
  );
}




