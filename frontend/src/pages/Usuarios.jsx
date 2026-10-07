import { listaUsuarios } from "@/api/usuarios";
import LoadingSkeleton from '@/components/LoadingSkeleton';
import UsuarioModal from "@/components/UsuarioModal";
import { UI } from '@/components/ui/UI';
import { useApiError } from '@/hooks/useApiError';
import { useSortableData } from '@/hooks/useSortableData';
import { useDeleteUser } from '@/hooks/useUserMutations';
import {
    CalendarDaysIcon,
    EnvelopeIcon,
    PencilSquareIcon,
    PlusIcon,
    ShieldCheckIcon,
    TrashIcon,
    UserCircleIcon
} from '@heroicons/react/24/outline';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';

export default function ListaUsuarios() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState(null);
  const [roleFilter, setRoleFilter] = useState('todos');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const {
    data: usuarios = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['usuarios', searchTerm, roleFilter],
    queryFn: async () => {
      const res = await listaUsuarios('nombre', searchTerm);
      return res.data || [];
    },
  });

  // Mutación para eliminar usuarios
  const deleteUserMutation = useDeleteUser();
  const apiErrorInfo = useApiError(error);

  const handleModalClose = () => {
    setIsModalOpen(false);
    setUsuarioSeleccionado(null);
    refetch();
  };

  const eliminarUsuarioBoton = async (usuario) => {
    const result = await Swal.fire({
      title: '¿Eliminar usuario?',
      text: `Estás a punto de eliminar a ${usuario.nombre}`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) {
      try {
        await deleteUserMutation.mutateAsync(usuario._id);
        toast.success('Usuario eliminado correctamente');
        refetch();
      } catch (error) {
        toast.error('Error al eliminar al usuario');
      }
    }
  };

  // Filtrado por rol
  const usuariosFiltrados = useMemo(() => {
    // Excluir usuarios con rol 'superadmin' siempre
    if (roleFilter === 'admin') return usuarios.filter(u => (u.rol || '').toLowerCase() === 'admin');
    if (roleFilter === 'medico') return usuarios.filter(u => (u.rol || '').toLowerCase() === 'medico');
    if (roleFilter === 'recepcion') return usuarios.filter(u => (u.rol || '').toLowerCase() === 'recepcion');
    // Para 'todos' y demás, filtrar excluyendo superadmin
    return usuarios.filter(u => (u.rol || '').toLowerCase() !== 'superadmin');
  }, [usuarios, roleFilter]);

  const { items: sortedFilas } = useSortableData(usuariosFiltrados);
  const totalPages = Math.ceil(sortedFilas.length / itemsPerPage);

  const currentFilas = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedFilas.slice(start, start + itemsPerPage);
  }, [sortedFilas, currentPage]);

  return (
    <UI.Shell
      title="Gestión de Usuarios y Accesos"
      subtitle="Administración de credenciales, roles y perfiles de seguridad del sistema"
      icon={ShieldCheckIcon}
      searchValue={searchTerm}
      onSearchChange={(e) => setSearchTerm(e.target.value)}
      actions={
        <UI.Btn
          variant="primary"
          icon={PlusIcon}
          onClick={() => { setUsuarioSeleccionado(null); setIsModalOpen(true); }}
        >
          Nuevo Usuario
        </UI.Btn>
      }
    >
      {/* 🧭 Filtros de Roles y Métricas */}
      <UI.AnimatedBox animation="entrance" className="mb-6">
        <UI.Flex justify="between" items="center" className="flex-wrap gap-4">
          <div className="flex gap-2">
            {[
              { id: 'todos', label: `Todos (${usuarios.length})` },
              { id: 'admin', label: '👑 Administradores' },
              { id: 'medico', label: '🩺 Médicos' },
              { id: 'recepcion', label: '📋 Recepción' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => { setRoleFilter(tab.id); setCurrentPage(1); }}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border transition-all ${
                  roleFilter === tab.id
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <UI.Flex items="center" gap={2}>
            <UI.Badge 
              variant="info" 
              text={`${sortedFilas.length} Cuentas activas`} 
            />
          </UI.Flex>
        </UI.Flex>
      </UI.AnimatedBox>

      {/* 📊 Tabla de Usuarios */}
      <UI.AnimatedBox animation="entrance">
          {isLoading ? (
            <LoadingSkeleton rows={itemsPerPage} />
          ) : isError ? (
            <UI.Alert
              variant={apiErrorInfo?.variant || 'danger'}
              title={apiErrorInfo?.title || 'Error al cargar usuarios'}
              description={apiErrorInfo?.description}
            />
          ) : (
            <UI.Table
              tableId="tabla-usuarios"
              showQuickFilter={true}
              quickFilterPlaceholder="Filtrar usuarios en pantalla..."
              headers={["Usuario / Nickname", "Email / Permisos", "Fecha Registro", "Estado", "Acciones"]}
            isEmpty={sortedFilas.length === 0}
            emptyIcon={ShieldCheckIcon}
            emptyMessage="No se encontraron cuentas de usuario"
            pagination={
              <UI.Pagination 
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            }
          >
            {currentFilas.map((fila, idx) => (
              <UI.Row key={fila?._id ? `${fila._id}-${idx}` : idx} index={idx}>
                <UI.TD_TitleDesc 
                  icon={UserCircleIcon}
                  title={fila.nombre}
                  desc={`@${fila.nickname}`}
                />
                <UI.Col>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <EnvelopeIcon className="w-3.5 h-3.5 text-indigo-400" />
                      {fila.email}
                    </span>
                    <div className="mt-0.5">
                      <UI.Badge 
                        text={fila.rol || 'usuario'} 
                        variant={fila.rol === 'admin' ? 'danger' : fila.rol === 'medico' ? 'info' : 'gray'} 
                      />
                    </div>
                  </div>
                </UI.Col>
                <UI.Col>
                  <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                    <CalendarDaysIcon className="w-4 h-4 text-slate-400" />
                    <span className="font-mono font-bold">
                      {fila.createdAt ? new Date(fila.createdAt).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }) : '---'}
                    </span>
                  </div>
                </UI.Col>
                <UI.TD_Badge 
                  label={fila.activo !== false ? 'Activo' : 'Inactivo'}
                  variant={fila.activo !== false ? 'success' : 'danger'}
                />
                <UI.TD_Actions 
                  actions={[
                    { icon: PencilSquareIcon, onClick: () => { setUsuarioSeleccionado(fila); setIsModalOpen(true); }, title: "Editar" },
                    { icon: TrashIcon, onClick: () => eliminarUsuarioBoton(fila), variant: "actionDanger", title: "Eliminar" }
                  ]}
                />
              </UI.Row>
            ))}
          </UI.Table>
        )}
      </UI.AnimatedBox>

      <UsuarioModal 
        isOpen={isModalOpen} 
        onClose={handleModalClose} 
        usuario={usuarioSeleccionado} 
      />
    </UI.Shell>
  );
}
