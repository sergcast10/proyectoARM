import { eliminarCliente, listaClientes } from '@/api/clientes';
import ClienteModal from '@/components/ClienteModal';
import { 
  PencilSquareIcon, 
  TrashIcon, 
  UserPlusIcon,
  ArrowUpTrayIcon,
  PlusIcon,
  UsersIcon
} from '@heroicons/react/24/outline';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { useSortableData } from '@/hooks/useSortableData';
import { UI } from '@/components/ui/UI';
import { UIClasses } from '@/styles/UIClasses';

export default function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const cargarClientes = async (term = searchTerm) => {
    setLoading(true);
    try {
      const response = await listaClientes('nombre', term);
      setClientes(response.data || []);
    } catch (error) {
      console.error('Error al cargar clientes:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      cargarClientes();
    }, 300);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const handleModalClose = () => {
    setIsModalOpen(false);
    setClienteSeleccionado(null);
    cargarClientes();
  };

  const mostrarClienteModalSeleccionado = (cliente) => {
    setClienteSeleccionado(cliente);
    setIsModalOpen(true);
  };

  const eliminarClienteBoton = async (cliente) => {
    const id = cliente._id;
    const result = await Swal.fire({
      title: '¿Eliminar cliente?',
      text: `Estás a punto de eliminar a ${cliente.nombre}`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });

    if (!result.isConfirmed) return;

    try {
      await eliminarCliente(id);
      toast.success('Cliente eliminado correctamente');
      cargarClientes();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Error al eliminar cliente');
    }
  };

  const { items: sortedFilas } = useSortableData(clientes);
  const totalPages = Math.ceil(sortedFilas.length / itemsPerPage);

  const currentFilas = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedFilas.slice(start, start + itemsPerPage);
  }, [sortedFilas, currentPage]);

  return (
    <UI.Shell
      title="Gestión de Clientes"
      subtitle="Administración de Cartera Institucional"
      icon={UsersIcon}
      searchValue={searchTerm}
      onSearchChange={(e) => setSearchTerm(e.target.value)}
      actions={
        <div className="flex gap-4">
          <UI.Btn
            variant="success"
            icon={ArrowUpTrayIcon}
            onClick={() => setIsImportModalOpen(true)}
          >
            Importar
          </UI.Btn>
          <UI.Btn
            variant="primary"
            icon={PlusIcon}
            onClick={() => {
              setClienteSeleccionado(null);
              setIsModalOpen(true);
            }}
          >
            Nuevo Cliente
          </UI.Btn>
        </div>
      }
    >
      <UI.Table
        headers={["Nombre / Empresa", "Contacto", "RFC / Pago", "Estado", "Acciones"]}
        loading={loading}
        isEmpty={sortedFilas.length === 0}
        emptyIcon={UserPlusIcon}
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
            <UI.TD_TitleDesc 
              title={fila.nombre}
              desc={`${fila.clienteNumero || 'S/N'} — ${fila.metodoEnvio || 'Envío no definido'}`}
            />
            <UI.Col>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-slate-600">{fila.email}</span>
                <span className="text-[10px] text-slate-400 font-mono mt-0.5">{fila.telefono}</span>
              </div>
            </UI.Col>
            <UI.TD_TitleDesc 
              title={fila.rfc || 'XAXX010101000'}
              desc={fila.tipoPago}
            />
            <UI.TD_Badge 
              label={fila.activo ? 'Activo' : 'Inactivo'}
              variant={fila.activo ? 'success' : 'danger'}
            />
            <UI.TD_Actions 
              actions={[
                { icon: PencilSquareIcon, onClick: () => mostrarClienteModalSeleccionado(fila), title: "Editar" },
                { icon: TrashIcon, onClick: () => eliminarClienteBoton(fila), variant: "actionDanger", title: "Eliminar" }
              ]}
            />
          </UI.Row>
        ))}
      </UI.Table>

      <ClienteModal 
        isOpen={isModalOpen} 
        onClose={handleModalClose} 
        cliente={clienteSeleccionado} 
      />
      
      <UI.Import 
        isOpen={isImportModalOpen} 
        onClose={() => setIsImportModalOpen(false)} 
        type="clientes" 
        onImportSuccess={cargarClientes} 
      />
    </UI.Shell>
  );
}
