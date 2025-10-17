import { useEffect, useState } from 'react';
import { listarMedicos, eliminarMedico } from '../../api/medicos';
import MedicoModal from '../components/MedicoModal';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { buttonAdd, buttonDelete, buttonEdit, trhead, tbody, thlist, trlist, tdlist, table, variantButton, divButtontd, generarVariantes, variantList,backdropEfect, Icon } from '../../public/TailwindsTablas';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { TrashIcon, PencilSquareIcon,PlusIcon } from '@heroicons/react/24/solid';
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
        <Motion.button variants={variantButton} onClick={()=>{setMedicoSeleccionado(null); setIsModalOpen(true);}} className = {buttonAdd}>
            <PlusIcon className={Icon} />
        </Motion.button>
      </div>

      <MedicoModal isOpen={isModalOpen} onClose={handleModalClose} medico={medicoSeleccionado} loading={loading}/>

      <div className="overflow-x-auto shadow rounded-lg border border-gray-200 dark:border-gray-700">
        <table className={table}>
          <thead className={trhead}>
            <tr>
              <th className={thlist}>Nombre</th>
              <th className={thlist}>Especialidad</th>
              <th className={thlist}>Teléfono</th>
              <th className={thlist}>Email</th>
              <th className={thlist}></th>
            </tr>
          </thead>
          <tbody className={tbody} variant = {variantList} >
            {medicos.map((medico, index) => (
              <Motion.tr key={medico._id}{...generarVariantes(index)}  variants={backdropEfect} className={trlist}>
                <td className={tdlist}>{medico.nombre}</td>
                <td className={tdlist}>{medico.especialidad}</td>
                <td className={tdlist}>{medico.telefono}</td>
                <td className={tdlist}>{medico.email}</td>
                <td className={tdlist}>
                  <div className={divButtontd}>
                    <Motion.button  variants={variantButton} onClick={() => {setMedicoSeleccionado(medico);   setIsModalOpen(true); }} className = {buttonEdit}>
                      <PencilSquareIcon className={Icon} />
                    </Motion.button>

                    <Motion.button variants={variantButton} onClick={() => eliminarMedicoBoton(medico)} className= {buttonDelete}>
                      <TrashIcon className={Icon} />
                    </Motion.button>
                  </div>
                </td>
              </Motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
    </AnimatePresence>
  );
}