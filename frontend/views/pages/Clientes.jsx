import { useEffect, useState } from 'react';
import { listaClientes, eliminarCliente } from '../../api/clientes';
import ClienteModal from '../components/ClienteModal';
import { motion as Motion } from 'framer-motion';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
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
    cargarClientes();
  }, []);
  
  const variantList = {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5, delay: 0 * 0.05 },
    index: 0
  };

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
            <Motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => setIsModalOpen(true)} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
          + Nuevo Cliente
        </Motion.button>
      </div>

      <ClienteModal isOpen={isModalOpen} onClose={handleModalClose} cliente = {clienteSeleccionado} loading={loading}/>
 
            {/* Tabla de clientes */}
      {loading ? (<p className="text-gray-500">Cargando clientes...</p>) : (
        <table className="min-w-full divide-y divide-gray-200 shadow rounded-lg border border-gray-200">
          <thead className="bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-sm uppercase tracking-wider">
            <tr>
              <th className="px-6 py-3 text-left font-bold">Nombre</th>
              <th className="px-6 py-3 text-left font-bold">Email</th>
              <th className="px-6 py-3 text-left font-bold">Teléfono</th>
              <th className="px-6 py-3 text-left font-bold">Método de envío</th>
              <th className="px-6 py-3 text-left font-bold">Acciones</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100" variant = {variantList} initial="initial" animate="animate">
            {clientes.map((cliente) => (
              <Motion.tr  key={cliente._id}  className="hover:bg-gray-50 transition text-center overflow-hidden">
                <td className="px-2 py-1">{cliente.nombre}</td>
                <td className="px-2 py-1">{cliente.email}</td>
                <td className="px-2 py-1">{cliente.telefono}</td>
                <td className="px-2 py-1">{cliente.metodoEnvio}</td>
                <td className="text-center">
                    <div className="flex justify-center gap-2">
                      <Motion.button whileHover={{ scale: 1.05, backgroundColor: '#facc15' }} whileTap={{ scale: 0.95 }} onClick={() => mostrarClienteModalSeleccionado(cliente)} className="bg-yellow-400 text-white px-4 py-2 rounded hover:bg-yellow-700">
                        Editar
                      </Motion.button>
                      
                      <Motion.button whileHover={{ scale: 1.05, backgroundColor: '#dc2626' }} whileTap={{ scale: 0.95 }} onClick={() => eliminarClienteBoton(cliente)} className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700">
                        Eliminar
                      </Motion.button>
                    </div>
                </td>
              </Motion.tr>  
            ))}
          </tbody>
        </table>
      )}


    </div>
  );
}