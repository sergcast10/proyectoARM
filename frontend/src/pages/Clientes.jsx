import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import {
  UsersIcon,
  PlusIcon,
  ArrowUpTrayIcon,
  PencilSquareIcon,
  TrashIcon,
  BuildingOffice2Icon,
  EnvelopeIcon,
  PhoneIcon,
  CreditCardIcon,
  IdentificationIcon
} from '@heroicons/react/24/outline';
import { eliminarCliente, listaClientes, exportarClientesExcel } from '@/api/clientes';
import { ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import ClienteModal from '@/components/ClienteModal';
import { UI } from '@/components/ui/UI';
import { useSortableData } from '@/hooks/useSortableData';
import { UIClasses } from '@/styles/UIClasses';

export default function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);
  const [statusFilter, setStatusFilter] = useState('todos');
  const [tipoCuentaFilter, setTipoCuentaFilter] = useState('todos');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const handleExportarExcel = async () => {
    setExporting(true);
    try {
      const response = await exportarClientesExcel('nombre', searchTerm);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `clientes_${new Date().toISOString().slice(0, 10)}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('Archivo Excel de clientes descargado con éxito');
    } catch (error) {
      console.error('Error al exportar clientes:', error);
      toast.error('Error al exportar clientes a Excel');
    } finally {
      setExporting(false);
    }
  };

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
      confirmButtonColor: '#ef4444',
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

  // Filtrado por estado y tipo de cuenta
  const clientesFiltrados = useMemo(() => {
    return clientes.filter(c => {
      // Estado
      if (statusFilter === 'activos' && c.activo === false) return false;
      if (statusFilter === 'inactivos' && c.activo !== false) return false;

      // Tipo de contribuyente o cuenta
      const rfc = (c.rfc || '').trim();
      const tipoPersona = (c.tipoPersona || '').toLowerCase();
      if (tipoCuentaFilter === 'moral' && (tipoPersona === 'fisica' || (rfc.length === 13 && !tipoPersona))) return false;
      if (tipoCuentaFilter === 'fisica' && (tipoPersona === 'moral' || (rfc.length === 12 && !tipoPersona))) return false;
      if (tipoCuentaFilter === 'con_rfc' && !rfc) return false;
      if (tipoCuentaFilter === 'sin_rfc' && rfc) return false;

      return true;
    });
  }, [clientes, statusFilter, tipoCuentaFilter]);

  const { items: sortedFilas } = useSortableData(clientesFiltrados);
  const totalPages = Math.ceil(sortedFilas.length / itemsPerPage);

  const currentFilas = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedFilas.slice(start, start + itemsPerPage);
  }, [sortedFilas, currentPage]);

  const activosCount = useMemo(() => clientes.filter(c => c.activo !== false).length, [clientes]);

  return (
    <UI.Shell
      title="Cartera de Clientes"
      subtitle="Administración de cuentas comerciales, empresas y clientes particulares"
      icon={UsersIcon}
      searchValue={searchTerm}
      onSearchChange={(e) => setSearchTerm(e.target.value)}
      actions={
        <div className="flex gap-3">
          <UI.Btn 
            variant="secondary" 
            icon={ArrowDownTrayIcon}
            onClick={handleExportarExcel}
            disabled={exporting || clientes.length === 0}
          >
            {exporting ? 'Exportando...' : 'Exportar Excel'}
          </UI.Btn>
          <UI.Btn 
            variant="secondary" 
            icon={ArrowUpTrayIcon} 
            onClick={() => setIsImportModalOpen(true)}
          >
            Importar Excel
          </UI.Btn>
          <UI.Btn 
            variant="primary" 
            icon={PlusIcon} 
            onClick={() => { setClienteSeleccionado(null); setIsModalOpen(true); }}
          >
            Nuevo Cliente
          </UI.Btn>
        </div>
      }
    >
      {/* 🧭 Filtros y Métricas */}
      <UI.AnimatedBox animation="entrance" className="mb-6">
        <UI.Flex justify="between" items="center" className="flex-wrap gap-4">
          <div className="flex flex-wrap gap-2 items-center">
            {[
              { id: 'todos', label: `Todos (${clientes.length})` },
              { id: 'activos', label: `🟢 Activos (${activosCount})` },
              { id: 'inactivos', label: `🔴 Inactivos (${clientes.length - activosCount})` }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => { setStatusFilter(tab.id); setCurrentPage(1); }}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border transition-all ${
                  statusFilter === tab.id
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}

            {/* Selector de Tipo de Cliente */}
            <div className="flex items-center gap-1.5 ml-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Tipo:</span>
              <select
                value={tipoCuentaFilter}
                onChange={(e) => { setTipoCuentaFilter(e.target.value); setCurrentPage(1); }}
                className="text-xs font-bold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="todos">Todos los tipos</option>
                <option value="moral">🏢 Empresas (Moral)</option>
                <option value="fisica">👤 Particulares (Física)</option>
                <option value="con_rfc">📑 Con RFC registrado</option>
                <option value="sin_rfc">⚠️ Sin RFC</option>
              </select>
            </div>
          </div>

          <UI.Flex items="center" gap={2}>
            <UI.Badge 
              variant="info" 
              text={`${sortedFilas.length} Cuentas`} 
            />
          </UI.Flex>
        </UI.Flex>
      </UI.AnimatedBox>

      {/* 📊 Tabla de Clientes */}
      <UI.AnimatedBox animation="entrance">
        <UI.Table
          tableId="tabla-clientes"
          showQuickFilter={true}
          quickFilterPlaceholder="Filtrar clientes en pantalla..."
          headers={["Nombre / Empresa", "Contacto", "RFC / Pago", "Estado", "Acciones"]}
          loading={loading}
          isEmpty={sortedFilas.length === 0}
          emptyIcon={BuildingOffice2Icon}
          emptyMessage="No se encontraron cuentas o clientes registrados"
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
                icon={BuildingOffice2Icon}
                title={fila.nombre}
                desc={`${fila.clienteNumero || 'S/N'} • ${fila.metodoEnvio || 'Envío Digital'}`}
              />
              <UI.Col>
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <EnvelopeIcon className="w-3.5 h-3.5 text-indigo-400" />
                    {fila.email || 'Sin correo'}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400 font-bold flex items-center gap-1.5">
                    <PhoneIcon className="w-3.5 h-3.5 text-slate-400" />
                    {fila.telefono || 'Sin teléfono'}
                  </span>
                </div>
              </UI.Col>
              <UI.Col>
                <div className="flex flex-col gap-0.5">
                  <span className="font-mono font-black text-xs text-slate-800 flex items-center gap-1.5">
                    <IdentificationIcon className="w-3.5 h-3.5 text-slate-400" />
                    {fila.rfc || 'XAXX010101000'}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1.5">
                    <CreditCardIcon className="w-3.5 h-3.5 text-emerald-500" />
                    {fila.tipoPago || 'Contado'}
                  </span>
                </div>
              </UI.Col>
              <UI.TD_Badge 
                label={fila.activo !== false ? 'Activo' : 'Inactivo'} 
                variant={fila.activo !== false ? 'success' : 'danger'}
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
      </UI.AnimatedBox>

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
