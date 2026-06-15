import { eliminarPaciente, listaPacientes } from '@/api/paciente';
import PacienteModal from "@/components/PacienteModal";
import ExpedientePacienteModal from "@/components/ExpedientePacienteModal";
import { UI } from '@/components/ui/UI';
import { 
  PencilSquareIcon, 
  TrashIcon, 
  UserGroupIcon,
  PlusIcon,
  ArrowUpTrayIcon,
  FolderOpenIcon
} from '@heroicons/react/24/outline';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { useSortableData } from '@/hooks/useSortableData';
import { UIClasses } from '@/styles/UIClasses';

/**
 * Página de Pacientes (Refactorizada) - Unificada bajo Arquitectura Master UI
 * Implementa el modelo de "Carcasa / Clase Única" para limpieza de código.
 */
export default function PacientesPage() {
  const [pacientes, setPacientes] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isExpedienteOpen, setIsExpedienteOpen] = useState(false);
  const [pacienteSeleccionado, setPacienteSeleccionado] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const cargarPacientes = async (term = searchTerm) => {
    setLoading(true);
    try {
      const res = await listaPacientes('nombre', term);
      setPacientes(res.data || []);
    } catch (error) {
      toast.error("Error al conectar con el servidor");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => cargarPacientes(), 300);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const handleModalClose = () => {
    setIsModalOpen(false);
    setPacienteSeleccionado(null);
    cargarPacientes();
  };

  const mostrarPacienteModalSeleccionado = (paciente) => {
    setPacienteSeleccionado(paciente);
    setIsModalOpen(true);
  };

  const mostrarExpediente = (paciente) => {
    setPacienteSeleccionado(paciente);
    setIsExpedienteOpen(true);
  };

  const eliminarPacienteBoton = async (paciente) => {
    const result = await Swal.fire({
      title: '¿Eliminar paciente?',
      text: `Estás a punto de eliminar a ${paciente.nombre} ${paciente.apellido || ''}`,
      icon: 'warning',
      showCancelButton: true,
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
      }
    }
  };

  const { items: sortedFilas } = useSortableData(pacientes);
  const totalPages = Math.ceil(sortedFilas.length / itemsPerPage);

  const currentFilas = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedFilas.slice(start, start + itemsPerPage);
  }, [sortedFilas, currentPage]);

  return (
    <UI.Shell
      title="Pacientes"
      subtitle="Gestión del expediente clínico y control de pacientes"
      icon={UserGroupIcon}
      searchValue={searchTerm}
      onSearchChange={(e) => setSearchTerm(e.target.value)}
      actions={
        <div className="flex gap-4">
          <UI.Btn variant="success" icon={ArrowUpTrayIcon} onClick={() => setIsImportModalOpen(true)}>Importar</UI.Btn>
          <UI.Btn variant="primary" icon={PlusIcon} onClick={() => { setPacienteSeleccionado(null); setIsModalOpen(true); }}>Nuevo Paciente</UI.Btn>
        </div>
      }
    >
      <UI.Table
        headers={["Paciente / Género", "Cliente Asignado", "Contacto", "Fecha Nac.", "Acciones"]}
        loading={loading}
        isEmpty={sortedFilas.length === 0}
        emptyIcon={UserGroupIcon}
        pagination={
          <UI.Pagination 
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        }
      >
        {currentFilas.map((fila, idx) => (
          <UI.Row key={fila._id} index={idx}>
            <UI.TD_TitleDesc 
              title={`${fila.nombre} ${fila.apellido}`} 
              desc={fila.genero || 'Género no definido'} 
            />
            <UI.TD_Badge label={fila.cliente?.nombre || 'Particular'} variant="gray" />
            <UI.Col>
              <div className="flex flex-col">
                <span className={UIClasses.text.label + " mb-0"}>{fila.email || 'Sin correo'}</span>
                <span className={UIClasses.text.monoTinyMuted || "text-[10px] text-zinc-400 font-mono mt-0.5"}>{fila.telefono}</span>
              </div>
            </UI.Col>
            <UI.Col>
              <span className={UIClasses.text.monoTinyMuted + " text-sm"}>
                {fila.fechaNacimiento ? new Date(fila.fechaNacimiento).toLocaleDateString() : '---'}
              </span>
            </UI.Col>
            <UI.TD_Actions 
              actions={[
                { icon: FolderOpenIcon, onClick: () => mostrarExpediente(fila), title: "Portafolio Clínico" },
                { icon: PencilSquareIcon, onClick: () => mostrarPacienteModalSeleccionado(fila), title: "Editar" },
                { icon: TrashIcon, onClick: () => eliminarPacienteBoton(fila), variant: "actionDanger", title: "Eliminar" }
              ]}
            />
          </UI.Row>
        ))}
      </UI.Table>

      <PacienteModal isOpen={isModalOpen} onClose={handleModalClose} paciente={pacienteSeleccionado} />
      <ExpedientePacienteModal isOpen={isExpedienteOpen} onClose={() => setIsExpedienteOpen(false)} pacienteId={pacienteSeleccionado?._id} />
      <UI.Import isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} type="pacientes" onImportSuccess={cargarPacientes} />
    </UI.Shell>
  );
}
