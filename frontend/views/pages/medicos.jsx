import { useEffect, useState } from 'react';
import { listarMedicos, eliminarMedico } from '../../api/medicos';
import MedicoModal from '../components/MedicoModal';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
export default function Medicos() {
  const [medicos, setMedicos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [medicoSeleccionado, setMedicoSeleccionado] = useState(null);
 

  const cargarMedicos = async () => {
    setLoading(true);
    try {
      const res = await listarMedicos();
      setMedicos(res.data);
    } catch (err) {
      console.error('Error al cargar médicos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarMedicos();
  }, []);

  const handleModalClose = () => {
    setIsModalOpen(false);
    setMedicoSeleccionado(null);
    cargarMedicos();
  };

  const eliminarMedicoBoton = async (medico) => {
    const result = await Swal.fire(
    {
      title: '¿Eliminar paciente?',
      text: `Estás a punto de eliminar a ${medico.nombre}`,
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
        await eliminarMedico(medico._id);
        toast.success('Paciente eliminado correctamente');
        cargarMedicos();
      } 
      catch (error) 
      {
        toast.error('Error al eliminar paciente');
        console.error(error);
      }
    }
  };
  return (
    <AnimatePresence>
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">👨‍⚕️ Médicos Registrados</h1>

      <div className="flex justify-between items-center mb-4">
        <Motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => {   setMedicoSeleccionado(null);   setIsModalOpen(true); }} className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">
          + Registrar Médico
        </Motion.button>
      </div>

      <MedicoModal isOpen={isModalOpen} onClose={handleModalClose} medico={medicoSeleccionado} loading={loading}/>

      <div className="overflow-x-auto shadow rounded-lg border border-gray-200 dark:border-gray-700">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gradient-to-r from-green-600 to-emerald-500 text-white text-sm">
            <tr>
              <th className="px-4 py-3 text-left font-semibold uppercase tracking-wider">Nombre</th>
              <th className="px-4 py-3 text-left font-semibold uppercase tracking-wider">Especialidad</th>
              <th className="px-4 py-3 text-left font-semibold uppercase tracking-wider">Teléfono</th>
              <th className="px-4 py-3 text-left font-semibold uppercase tracking-wider">Email</th>
              <th className="px-4 py-3 text-left font-semibold uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100 dark:bg-zinc-900 dark:divide-gray-800">
            {medicos.map((medico) => (
              <tr key={medico._id} className="hover:bg-gray-50 dark:hover:bg-zinc-800 transition">
                <td className="px-4 py-3">{medico.nombre}</td>
                <td className="px-4 py-3">{medico.especialidad}</td>
                <td className="px-4 py-3">{medico.telefono}</td>
                <td className="px-4 py-3">{medico.email}</td>
                <td className="px-4 py-3 space-x-2">
                  <div className="flex justify-center gap-2">
                    <Motion.button whileHover={{ scale: 1.05, backgroundColor: '#facc15' }} whileTap={{ scale: 0.95 }} onClick={() => {   setMedicoSeleccionado(medico);   setIsModalOpen(true); }} className="bg-yellow-400 text-white px-4 py-2 rounded hover:bg-yellow-700">
                      Editar
                    </Motion.button>

                    <Motion.button whileHover={{ scale: 1.05, backgroundColor: '#dc2626' }} whileTap={{ scale: 0.95 }} onClick={() => eliminarMedicoBoton(medico)} className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700">
                      Eliminar
                    </Motion.button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
    </AnimatePresence>
  );
}