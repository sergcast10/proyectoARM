import { eliminarMedico, listarMedicos } from '@/api/medicos';
import MedicoModal from '@/components/MedicoModal';



import { 
  AcademicCapIcon, 
  PencilSquareIcon, 
  TrashIcon,
  PlusIcon
} from '@heroicons/react/24/outline';
import { motion as Motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { useSortableData } from '@/hooks/useSortableData';
import { UIClasses } from '@/styles/UIClasses';import { UI } from '@/components/ui/UI';


export default function Medicos() {
  const [medicos, setMedicos] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [medicoSeleccionado, setMedicoSeleccionado] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const cargarMedicos = async (term = searchTerm) => {
    setLoading(true);
    try {
      const res = await listarMedicos('nombre', term);
      setMedicos(res.data || []);
    } catch (err) {
      console.error('Error al cargar médicos:', err);
      toast.error("Error al conectar con el servidor");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      cargarMedicos();
    }, 300);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const handleModalClose = () => {
    setIsModalOpen(false);
    setMedicoSeleccionado(null);
    cargarMedicos(); 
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
      }
    }
  };

  const { items: sortedFilas } = useSortableData(medicos);
  const totalPages = Math.ceil(sortedFilas.length / itemsPerPage);

  const currentFilas = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedFilas.slice(start, start + itemsPerPage);
  }, [sortedFilas, currentPage]);

  return (
    <UI.Shell
      title="Directorio Médico"
      subtitle="Administración del equipo de especialistas y médicos registrados"
      icon={AcademicCapIcon}
      searchValue={searchTerm}
      onSearchChange={(e) => setSearchTerm(e.target.value)}
      actions={
        <Motion.button 
          whileHover={UIClasses.motion.hover}
          whileTap={UIClasses.motion.tap}
          onClick={() => { setMedicoSeleccionado(null); setIsModalOpen(true); }} 
          className={UIClasses.buttons.primary}
        >
          <PlusIcon className="w-5 h-5" /> Nuevo Médico
        </Motion.button>
      }
    >
      <UI.Table
        headers={["Médico / Especialidad", "Email / Teléfono", "Acciones"]}
        loading={loading}
        isEmpty={sortedFilas.length === 0}
        emptyIcon={AcademicCapIcon}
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
            <UI.Col>
              <div className="flex flex-col">
                <span className={UIClasses.text.title}>
                  {fila.nombre}
                </span>
                <span className={UIClasses.text.description}>
                  {fila.especialidad || 'Médico General'}
                </span>
              </div>
            </UI.Col>
            <UI.Col>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-slate-600">{fila.email || 'Sin correo'}</span>
                <span className="text-[10px] text-zinc-400 font-mono mt-0.5">{fila.telefono || 'Sin teléfono'}</span>
              </div>
            </UI.Col>
            <UI.Col className="text-right">
              <div className="flex justify-end gap-2">
                <button 
                  onClick={() => { setMedicoSeleccionado(fila); setIsModalOpen(true); }}
                  className={UIClasses.buttons.action}
                  title="Editar"
                >
                  <PencilSquareIcon className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => eliminarMedicoBoton(fila)}
                  className={UIClasses.buttons.actionDanger}
                  title="Eliminar"
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              </div>
            </UI.Col>
          </UI.Row>
        ))}
      </UI.Table>

      <MedicoModal 
        isOpen={isModalOpen} 
        onClose={handleModalClose} 
        medico={medicoSeleccionado}
      />
    </UI.Shell>
  );
}



