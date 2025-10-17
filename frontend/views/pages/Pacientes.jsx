import { useEffect, useState } from 'react';
import ModalPaciente from "../components/PacienteModal";
import { listaPacientes, eliminarPaciente } from '@/api/paciente';
import { motion as Motion } from 'framer-motion';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { buttonAdd, buttonDelete, buttonEdit, trhead, tbody, thlist, trlist, tdlist, table, variantButton,divButtontd,generarVariantes,variantList,Icon } from '../../public/TailwindsTablas';
import { TrashIcon, PencilSquareIcon,XMarkIcon,CheckIcon, PlusIcon } from '@heroicons/react/24/solid';

export default function PacientesPage() {
  const [pacientes, setPacientes] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pacienteSeleccionado, setPacienteSeleccionado] = useState(null);
 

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
        <Motion.button  variants={variantButton} onClick={() => setIsModalOpen(true)}  className = {buttonAdd}>
            <PlusIcon className={Icon} />
        </Motion.button>
      </div>

      <ModalPaciente isOpen={isModalOpen} onClose={handleModalClose} paciente={pacienteSeleccionado} loading={loading}/>

      <div className="shadow rounded-lg border border-gray-200">

          <table className={table}>
            <thead  className={trhead}>
              <tr>
                <th className={thlist}>Nombre</th>
                <th className={thlist}>Cliente</th>
                <th className={thlist}>Email</th>
                <th className={thlist}>Teléfono</th>
                <th className={thlist}>Género</th>
                <th className={thlist}>Fecha Nac.</th>
                <th className={thlist}>Padre o Tutor</th>
                <th className={thlist}>Ofertas</th>
                <th className={thlist}></th>
              </tr>
            </thead>
            <tbody className= {tbody} variant = {variantList}>
              {pacientes.map((paciente, index) => (
                <Motion.tr key={paciente._id} {...generarVariantes(index)} layout="position" className={trlist}>
                  <td className={tdlist}>{paciente.nombre}</td>
                  <td className={tdlist}>{paciente.cliente?.nombre || 'Cliente eliminado'}</td>
                  <td className={tdlist}>{paciente.email}</td>
                  <td className={tdlist}>{paciente.telefono}</td>
                  <td className={tdlist}>{paciente.genero}</td>
                  <td className={tdlist}>{new Date(paciente.fechaNacimiento).toLocaleDateString()}</td>
                  <td className={tdlist}>{paciente.padreTutor}</td>
                  <td className={tdlist}>{paciente.ofertas ? 'Sí' : 'No'}</td>
                  <td className={tdlist}>
                    <div  className={divButtontd} >
                      <Motion.button  variants={variantButton} onClick={() => mostrarPacienteModalSeleccionado(paciente)}  className = {buttonEdit}>
                        <PencilSquareIcon className={Icon} />
                      </Motion.button>

                      <Motion.button  variants={variantButton} onClick={() => eliminarPacienteBoton(paciente)} className = {buttonDelete}>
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
  );
}