// pages/Medicos.jsx
import { PlusIcon } from '@heroicons/react/24/solid';
import { motion as Motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { eliminarMedico, listarMedicos } from '../../api/medicos';
import {
  buttonAdd,
  buttonDelete,
  buttonEdit,
  Icon,
  variantButton
} from '../../public/TailwindsTablas';
import MedicoModal from '../components/MedicoModal';
import ModalTabla from '../functions/ModalTabla';
import SkeletonTable from '../functions/skeletonTable';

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
    cargarMedicos(); // recarga lista al cerrar
  };

  const eliminarMedicoBoton = async (medico) => {
    const result = await Swal.fire({
      title: '¿Eliminar médico?',
      text: `Estás a punto de eliminar a ${medico.nombre}`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) {
      try {
        await eliminarMedico(medico._id);
        toast.success('Médico eliminado correctamente');
        cargarMedicos();
      } catch (error) {
        toast.error('Error al eliminar médico');
        console.error(error);
      }
    }
  };

  // ✅ Columnas de la tabla
  const columnas = useMemo(() => [
    { key: "nombre", label: "Nombre" },
    { key: "especialidad", label: "Especialidad" },
    { key: "telefono", label: "Teléfono" },
    { key: "email", label: "Email" }
  ], []);

  // ✅ Normalización de filas
  const filas = useMemo(() => medicos.map(m => ({
    _id: m._id,
    nombre: m.nombre || "",
    especialidad: m.especialidad || "",
    telefono: m.telefono || "",
    email: m.email || ""
  })), [medicos]);

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">👨‍⚕️ Médicos Registrados</h1>

      <div className="flex justify-between items-center mb-4">
        <Motion.button variants={variantButton} onClick={() => { setMedicoSeleccionado(null); setIsModalOpen(true); }} className={buttonAdd}>
          <PlusIcon className={Icon} />
        </Motion.button>
      </div>

      {/* ✅ Modal limpio */}
      <MedicoModal isOpen={isModalOpen} onClose={handleModalClose} medico={medicoSeleccionado}/>

      {loading ? (
        <SkeletonTable columnas={columnas} />  
      ) : (
        <ModalTabla columnas={columnas} datos={filas}
           acciones={[
            { label: "Editar", onClick: (fila) => { setMedicoSeleccionado(fila); setIsModalOpen(true); }, className: buttonEdit},
            { label: "Eliminar", onClick: (fila) => eliminarMedicoBoton(fila), className: buttonDelete}
          ]}
        />
      )}
    </div>
  );
}