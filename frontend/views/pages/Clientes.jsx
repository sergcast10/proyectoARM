import { PencilSquareIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/solid';
import { motion as Motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { eliminarCliente, listaClientes } from '../../api/clientes';
import { buttonAdd, buttonDelete, buttonEdit, divButtontd, generarVariantes, Icon, table, tbody, tdlist, thlist, trhead, trlist, variantButton, variantList } from '../../public/TailwindsTablas';
import ClienteModal from '../components/ClienteModal';
export default function Clientes() {
  // Nuevo estado para la lista de clientes
  const [clientes, setClientes] = useState([]);
  // Nuevo estado para controlar la carga
  const [loading, setLoading] = useState(false);

  // Nuevo estado para el modal
  const [isModalOpen, setIsModalOpen] = useState(false);
 
  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);
  const cargarClientes = async () => {
    setLoading(true);
    try 
    {
      const response = await listaClientes();
      setClientes(response.data);
    } 
    catch (error)
    {
      console.error('Error al cargar clientes:', error);
    } 
    finally 
    {
      setLoading(false);
    }
  };

  useEffect(() => {
    listaClientes()
      .then(res => setClientes(res.data))
      .catch(err => console.error("Error cargando clientes:", err));
  }, []);

 
  const handleModalClose = () => {
    setIsModalOpen(false);
    setClienteSeleccionado(null);
    cargarClientes();
  };
  
    const mostrarClienteModalSeleccionado = (cliente) => {
    setClienteSeleccionado(cliente);
    setIsModalOpen(true);
  }


const eliminarClienteBoton = async (cliente) => {
  const id = cliente._id;

  if (!id || typeof id !== 'string' || id.length !== 24) {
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

  return (
    
    <div className="shadow rounded-lg border border-gray-200">
      <h1 className="text-2xl font-bold">Clientes</h1>
      <div className="flex justify-start mb-4">
            <Motion.button  variant={variantButton} onClick={() => setIsModalOpen(true)}  className = {buttonAdd}>
                <PlusIcon className={Icon} />
        </Motion.button>
      </div>

      <ClienteModal isOpen={isModalOpen} onClose={handleModalClose} cliente = {clienteSeleccionado} loading={loading}/>
 
            {/* Tabla de clientes */}
   
        <table className={table}>
          <thead className={trhead}>
            <tr>
              <th className={thlist}>Nombre</th>
              <th className={thlist}>Email</th>
              <th className={thlist}>Teléfono</th>
              <th className={thlist}>RFC</th>
              <th className={thlist}>Método de envío</th>
              <th className={thlist}>Tipo de pago</th>
              <th className={thlist}>CFDI</th>
              <th className={thlist}>Ticket</th>
              <th className={thlist}>Activo</th>
              <th className={thlist}></th>
            </tr>
          </thead>
          <tbody className={tbody} variant={variantList}>
            {clientes.map((cliente, index) => (
              <Motion.tr key={cliente._id} {...generarVariantes(index)} className={trlist}>
                <td className={tdlist}>{cliente.nombre}</td>
                <td className={tdlist}>{cliente.email}</td>
                <td className={tdlist}>{cliente.telefono}</td>
                <td className={tdlist}>{cliente.rfc}</td>
                <td className={tdlist}>{cliente.metodoEnvio}</td>
                <td className={tdlist}>{cliente.tipoPago}</td>
                <td className={tdlist}>{cliente.cfdi}</td>
                <td className={tdlist}>{cliente.ticket}</td>
                <td className={tdlist}>{cliente.activo ? '✅' : '❌'}</td>
                <td className={tdlist}>
                  <div className={divButtontd}>
                    <Motion.button variant={variantButton} onClick={() => mostrarClienteModalSeleccionado(cliente)} className={buttonEdit}>
                      <PencilSquareIcon className="h-5 w-5 text-white" />
                    </Motion.button>
                    <Motion.button variant={variantButton} onClick={() => eliminarClienteBoton(cliente)} className={buttonDelete}>
                      <TrashIcon className="h-5 w-5 text-white" />
                    </Motion.button>
                  </div>
                </td>
              </Motion.tr>
            ))}
          </tbody>
        </table>
    </div>
  );
}