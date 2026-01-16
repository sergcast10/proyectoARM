// pages/PacientesPage.jsx
import { PlusIcon } from '@heroicons/react/24/solid';
import { motion as Motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { eliminarPaciente, listaPacientes } from '../../api/paciente';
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
import PacienteModal from "../components/PacienteModal"; // 👈 nombre consistente
import ModalTabla from "../functions/ModalTabla";

export default function PacientesPage() {
  const [pacientes, setPacientes] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pacienteSeleccionado, setPacienteSeleccionado] = useState(null);

  // 🔄 Cargar pacientes
  const cargarPacientes = async () => {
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
    cargarPacientes();
  }, []);

  // 🔄 Cerrar modal
  const handleModalClose = () => {
    setIsModalOpen(false);
    setPacienteSeleccionado(null);
    cargarPacientes();   // recargar lista después de guardar/editar
  };

  // ✏️ Abrir modal para editar
  const mostrarPacienteModalSeleccionado = (paciente) => {
    setPacienteSeleccionado(paciente);
    setIsModalOpen(true);
  };

  // 🗑️ Eliminar paciente
  const eliminarPacienteBoton = async (paciente) => {
    const result = await Swal.fire({
      title: '¿Eliminar paciente?',
      text: `Estás a punto de eliminar a ${paciente.nombre} ${paciente.apellido}`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) {
      try {
        await eliminarPaciente(paciente._id);
        toast.success('Paciente eliminado correctamente');
        cargarPacientes();
      } catch (error) {
        toast.error('Error al eliminar paciente');
        console.error(error);
      }
    }
  };

  // ✅ Columnas con formateadores seguros
  const columnas = useMemo(() => [
    { key: "nombre", label: "Nombre" },
    { key: "apellido", label: "Apellido" },
    { key: "cliente", label: "Cliente" },
    { key: "email", label: "Email" },
    { key: "telefono", label: "Teléfono" },
    { key: "genero", label: "Género" },
    { key: "fechaNacimiento", label: "Fecha Nac.", formatter: v => v ? new Date(v).toLocaleDateString() : "Sin dato" },
    { key: "padreTutor", label: "Padre/Tutor" },
    { key: "ofertas", label: "Ofertas", formatter: v => (v ? "Sí" : "No") }
  ], []);

  // ✅ Normalización de filas
  const filas = useMemo(() => pacientes.map(p => ({
    _id: p._id,
    nombre: p.nombre || "",
    apellido: p.apellido || "",
    cliente: p.cliente?.nombre || "Cliente eliminado",
    email: p.email || "",
    telefono: p.telefono || "",
    genero: p.genero || "",
    fechaNacimiento: p.fechaNacimiento || null,
    padreTutor: p.padreTutor || "",
    ofertas: p.ofertas ?? false
  })), [pacientes]);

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
      <h1 className="text-2xl font-bold mb-4">👩‍⚕️ Pacientes</h1>

      <div className="flex justify-between items-center mb-4">
        <Motion.button
          variants={variantButton}
          onClick={() => {
            setPacienteSeleccionado(null); // nuevo paciente
            setIsModalOpen(true);
          }}
          className={buttonAdd}
        >
          <PlusIcon className={Icon} />
        </Motion.button>
      </div>

      {/* Modal de paciente */}
      <PacienteModal
        isOpen={isModalOpen}
        onClose={handleModalClose}   // 👈 cierre consistente
        paciente={pacienteSeleccionado}
      />

      {loading ? (
        <SkeletonTable />
      ) : (
        <ModalTabla
          columnas={columnas}
          datos={filas}
          acciones={[
            {
              label: "Editar",
              onClick: (fila) => mostrarPacienteModalSeleccionado(fila),
              className: buttonEdit
            },
            {
              label: "Eliminar",
              onClick: (fila) => eliminarPacienteBoton(fila),
              className: buttonDelete
            }
          ]}
        />
      )}
    </div>
  );
}