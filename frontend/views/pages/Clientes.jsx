// pages/Clientes.jsx
import { PencilSquareIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/solid';
import { motion as Motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { eliminarCliente, listaClientes } from '../../api/clientes';
import {
  buttonAdd,
  buttonDelete,
  buttonEdit,
  Icon,
  table,
  tbody,
  tdlist,
  thlist,
  trhead,
  trlist,
  variantButton
} from '../../public/TailwindsTablas';
import ClienteModal from '../components/ClienteModal';
import ModalTabla from "../functions/ModalTabla";

export default function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);

  const cargarClientes = async () => {
    setLoading(true);
    try {
      const response = await listaClientes();
      setClientes(response.data);
    } catch (error) {
      console.error('Error al cargar clientes:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarClientes();
  }, []);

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

    if (!id || typeof id !== 'string' || id.length !== 24) 
    {
      console.warn('ID inválido para eliminación:', id);
      return;
    }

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
      console.error(error);
    }
  };

  // ✅ Columnas de la tabla
  const columnas = useMemo(() => [
    { key: "nombre", label: "Nombre" },
    { key: "email", label: "Email" },
    { key: "telefono", label: "Teléfono" },
    { key: "rfc", label: "RFC" },
    { key: "metodoEnvio", label: "Método de envío" },
    { key: "tipoPago", label: "Tipo de pago" },
    { key: "cfdi", label: "CFDI" },
    { key: "ticket", label: "Ticket" },
    { key: "activo", label: "Activo", formatter: v => v ? "✅" : "❌" }
  ], []);

  // ✅ Normalización de filas
  const filas = useMemo(() => clientes.map(c => ({
    _id: c._id,
    nombre: c.nombre || "",
    email: c.email || "",
    telefono: c.telefono || "",
    rfc: c.rfc || "",
    metodoEnvio: c.metodoEnvio || "",
    tipoPago: c.tipoPago || "",
    cfdi: c.cfdi || "",
    ticket: c.ticket || "",
    activo: c.activo ?? false
  })), [clientes]);

  // ✅ Skeleton Loader institucional
  const SkeletonTable = () => (
    <div className={table}>
      <table className="min-w-full">
        <thead className={trhead}>
          <tr>
            {columnas.map((col, i) => (
              <th key={i} className={thlist}>{col.label}</th>
            ))}
            <th className={thlist}>Acciones</th>
          </tr>
        </thead>
        <tbody className={tbody}>
          {[...Array(5)].map((_, i) => (
            <tr key={i} className={trlist}>
              {columnas.map((_, j) => (
                <td key={j} className={tdlist}>
                  <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                </td>
              ))}
              <td className={tdlist}>
                <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">👥 Clientes</h1>

      <div className="flex justify-start mb-4">
        <Motion.button variants={variantButton} onClick={() => setIsModalOpen(true)} className={buttonAdd}>
          <PlusIcon className={Icon} />
        </Motion.button>
      </div>

      <ClienteModal isOpen={isModalOpen} onClose={handleModalClose} cliente={clienteSeleccionado} loading={loading}/>

      {loading ? (
        <SkeletonTable />
      ) : (
        <ModalTabla columnas={columnas} datos={filas}
          acciones={[
            { label: "Editar", onClick: (fila) => mostrarClienteModalSeleccionado(fila), className: buttonEdit, Icono: PencilSquareIcon},
            { label: "Eliminar", onClick: (fila) => eliminarClienteBoton(fila), className: buttonDelete, Icono: TrashIcon}
          ]}
        />
      )}
    </div>
  );
}