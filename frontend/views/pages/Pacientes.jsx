import { useEffect, useState } from 'react';
import ModalPaciente from "../components/PacienteModal";
import { listaPacientes, eliminarPaciente } from '../../api/paciente';
import { motion as Motion } from 'framer-motion';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';

export default function PacientesPage() {
  const [pacientes, setPacientes] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pacienteSeleccionado, setPacienteSeleccionado] = useState(null);

  function generarVariantes(index = 0) {
  return {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 },
    transition: {
      delay: index * 0.05,
      duration: 0.3,
      ease: 'easeOut'
    }
  };
}

  const varianttrans = {
     initial:{ opacity: 0, y: 10 }, 
     animate:{ opacity: 1, y: 0 }, 
     transition:{ delay: 0 * 0.05 }
  };

  const variantButton = {
    whileHover:{ scale: 1.05 },
     whileTap:{ scale: 0.95 }
  };
  const CargarPacientes = async () => {
    setLoading(true);
    try {
      const res = await listaPacientes();
      setPacientes(res.data);
    } catch (error) {
      console.error('Error al obtener pacientes:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    CargarPacientes();
  }, []);

  const handleModalClose = () => {
    setIsModalOpen(false);
    setPacienteSeleccionado(null);
    CargarPacientes();
  };

  const mostrarPacienteModalSeleccionado = (paciente) => {
    setPacienteSeleccionado(paciente);
    setIsModalOpen(true);
  };

  const eliminarPacienteBoton = async (paciente) => {
    const result = await Swal.fire(
    {
      title: '¿Eliminar paciente?',
      text: `Estás a punto de eliminar a ${paciente.nombre} ${paciente.apellido}`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) 
    {
      try 
      {
        await eliminarPaciente(paciente._id);
        toast.success('Paciente eliminado correctamente');
        CargarPacientes();
      } 
      catch (error) 
      {
        toast.error('Error al eliminar paciente');
        console.error(error);
      }
    }
  };

  return (
    <div className="shadow rounded-lg border border-gray-200">
      <h1 className="text-2xl font-bold mb-4">Pacientes</h1>

      <div className="flex justify-between items-center mb-4">
        <Motion.button  variants={variantButton} onClick={() => setIsModalOpen(true)} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
          + Nuevo Paciente
        </Motion.button>
      </div>

      <ModalPaciente isOpen={isModalOpen} onClose={handleModalClose} paciente={pacienteSeleccionado} loading={loading}/>

      <div className="shadow rounded-lg border border-gray-200">
        {loading ? (
          <p className="text-center text-gray-500">Cargando pacientes...</p>
        ) : (
          <table className="min-w-full divide-y divide-gray-200 shadow rounded-lg border border-gray-200">
            <thead className="bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-sm uppercase tracking-wider font-bold">
              <tr>
                <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider">Nombre</th>
                <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider">Cliente</th>
                <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider">Email</th>
                <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider">Teléfono</th>
                <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider">Género</th>
                <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider">Fecha Nac.</th>
                <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider">Padre o Tutor</th>
                <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider">Ofertas</th>
                <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider">Acciones</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {pacientes.map((paciente, index) => (
                <Motion.tr key={paciente._id} {...generarVariantes(index)}  variants={varianttrans} className="hover:bg-gray-50 transition text-center">
                  <td>{paciente.nombre}</td>
                  <td>{paciente.cliente?.nombre || 'Cliente eliminado'}</td>
                  <td>{paciente.email}</td>
                  <td>{paciente.telefono}</td>
                  <td>{paciente.genero}</td>
                  <td>{new Date(paciente.fechaNacimiento).toLocaleDateString()}</td>
                  <td>{paciente.padreTutor}</td>
                  <td>{paciente.ofertas ? 'Sí' : 'No'}</td>
                  <td className="text-center">
                    <div className="flex justify-center gap-2">
                      <Motion.button  variants={variantButton} onClick={() => mostrarPacienteModalSeleccionado(paciente)} className="bg-yellow-400 text-white px-4 py-2 rounded hover:bg-yellow-700">
                        Editar
                      </Motion.button>

                      <Motion.button  variants={variantButton} onClick={() => eliminarPacienteBoton(paciente)} className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700">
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
    </div>
  );
}