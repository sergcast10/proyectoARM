import { eliminarEstudio, listarEstudios } from '@/api/laboratorio';
import LaboratorioModal from '@/components/LaboratorioModal';
import ReportesLaboratorioTab from '@/components/ReportesLaboratorioTab';
import ReporteLaboratorioModal from '@/components/ReporteLaboratorioModal';
import DispatchMachineModal from '@/components/ui/DispatchMachineModal';
import { UI } from '@/components/ui/UI';
import { 
  BeakerIcon, 
  FolderOpenIcon, 
  ListBulletIcon, 
  PencilSquareIcon, 
  TrashIcon, 
  DocumentDuplicateIcon,
  PlusIcon
} from '@heroicons/react/24/outline';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { UIClasses } from '@/styles/UIClasses';
import PortafolioPacientes from '../components/PortafolioPacientes';
import SelectorParametrosModal from '@/components/ui/SelectorParametrosModal';

export default function Laboratorio() {
  const [activeTab, setActiveTab] = useState('catalogo');
  const [estudios, setEstudios] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDispatchModalOpen, setIsDispatchModalOpen] = useState(false);
  const [estudioSeleccionado, setEstudioSeleccionado] = useState(null);
  
  const [isReporteModalOpen, setIsReporteModalOpen] = useState(false);
  const [reporteSeleccionado, setReporteSeleccionado] = useState(null);

  const [isMachineModalOpen, setIsMachineModalOpen] = useState(false);
  const [reporteParaMaquina, setReporteParaMaquina] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const cargarEstudios = async (term = searchTerm) => {
    setLoading(true);
    try {
      const response = await listarEstudios('nombreAnalisis', term);
      setEstudios(response.data || []);
    } catch (error) {
      console.error('Error al cargar estudios:', error);
      toast.error('Error al cargar catálogo de laboratorio');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'catalogo') {
      const handler = setTimeout(() => {
        cargarEstudios();
      }, 300);
      return () => clearTimeout(handler);
    }
  }, [searchTerm, activeTab]);

  const handleModalClose = () => {
    setIsModalOpen(false);
    setEstudioSeleccionado(null);
    cargarEstudios();
  };

  const eliminarEstudioBoton = async (estudio) => {
    const result = await Swal.fire({
      title: '¿Eliminar estudio?',
      text: `Estás a punto de eliminar "${estudio.nombreAnalisis}"`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) {
      try {
        await eliminarEstudio(estudio._id);
        toast.success('Estudio eliminado con éxito');
        cargarEstudios();
      } catch (error) {
        toast.error('No se pudo eliminar el estudio');
      }
    }
  };

  const totalPages = Math.ceil(estudios.length / itemsPerPage);
  const currentFilas = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return estudios.slice(start, start + itemsPerPage);
  }, [estudios, currentPage]);

  return (
    <UI.Shell
      title="Laboratorio Clínico"
      subtitle="Gestión integral de estudios, portafolios y reportes clínicos"
      icon={BeakerIcon}
      searchValue={activeTab === 'catalogo' ? searchTerm : ""}
      onSearchChange={activeTab === 'catalogo' ? (e) => setSearchTerm(e.target.value) : undefined}
      actions={
        activeTab === 'catalogo' && (
          <div className="flex gap-4">
            <UI.Btn
              variant="secondary"
              icon={BeakerIcon}
              onClick={() => setIsDispatchModalOpen(true)}
            >
              Despachar Equipo
            </UI.Btn>
            <UI.Btn
              variant="primary"
              icon={PlusIcon}
              onClick={() => {
                setEstudioSeleccionado(null);
                setIsModalOpen(true);
              }}
            >
              Nuevo Estudio
            </UI.Btn>
          </div>
        )
      }
    >
      <UI.NavTabs 
        active={activeTab} 
        onChange={setActiveTab}
        tabs={[
          { id: 'catalogo', label: 'Catálogo', icon: ListBulletIcon },
          { id: 'portafolio', label: 'Portafolios', icon: FolderOpenIcon },
          { id: 'reportes', label: 'Reportes', icon: DocumentDuplicateIcon },
        ]}
      />

      <UI.AnimatePresence mode="wait">
        {activeTab === 'catalogo' && (
          <UI.AnimatedBox key="catalogo" animation="entrance">
            <UI.Table
              headers={["Código", "Estudio / Análisis", "Precio Base", "Acciones"]}
              loading={loading}
              isEmpty={estudios.length === 0}
              emptyIcon={BeakerIcon}
              pagination={
                <UI.Pagination 
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                />
              }
            >
              {currentFilas.map((estudio, idx) => (
                <UI.Row key={estudio._id} index={idx}>
                  <UI.TD_Badge 
                    label={estudio.codigoEstudio} 
                    variant="mono" 
                  />
                  <UI.Col>
                    <span className={UIClasses.text.title}>{estudio.nombreAnalisis}</span>
                  </UI.Col>
                  <UI.Col>
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-slate-800 font-mono">${(estudio.precio || 0).toFixed(2)}</span>
                      <span className="text-[10px] text-indigo-400 font-mono">IVA: ${(estudio.iva || 0).toFixed(2)}</span>
                    </div>
                  </UI.Col>
                  <UI.TD_Actions 
                    actions={[
                      { icon: PencilSquareIcon, onClick: () => { setEstudioSeleccionado(estudio); setIsModalOpen(true); }, title: "Editar" },
                      { icon: TrashIcon, onClick: () => eliminarEstudioBoton(estudio), variant: "actionDanger", title: "Eliminar" }
                    ]}
                  />
                </UI.Row>
              ))}
            </UI.Table>
          </UI.AnimatedBox>
        )}

        {activeTab === 'portafolio' && (
          <UI.AnimatedBox key="portafolio" animation="entrance">
            <PortafolioPacientes />
          </UI.AnimatedBox>
        )}

        {activeTab === 'reportes' && (
          <UI.AnimatedBox key="reportes" animation="entrance" className="space-y-6">
            <div className="flex justify-end">
               <UI.Btn
                  variant="primary"
                  icon={PlusIcon}
                  onClick={() => {
                    setReporteSeleccionado(null);
                    setIsReporteModalOpen(true);
                  }}
                >
                  Registrar Reporte
                </UI.Btn>
            </div>
            <ReportesLaboratorioTab 
              onEditReporte={(rep) => {
                setReporteSeleccionado(rep);
                setIsReporteModalOpen(true);
              }} 
              onConnectMachine={(rep) => {
                setReporteParaMaquina(rep);
                setIsMachineModalOpen(true);
              }}
            />
          </UI.AnimatedBox>
        )}
      </UI.AnimatePresence>

      <LaboratorioModal 
        isOpen={isModalOpen} 
        onClose={handleModalClose} 
        estudio={estudioSeleccionado} 
      />
      <DispatchMachineModal 
        isOpen={isDispatchModalOpen}
        onClose={() => setIsDispatchModalOpen(false)}
      />
      <ReporteLaboratorioModal
        isOpen={isReporteModalOpen}
        onClose={() => setIsReporteModalOpen(false)}
        reporte={reporteSeleccionado}
      />
      <SelectorParametrosModal 
        isOpen={isMachineModalOpen}
        onClose={() => setIsMachineModalOpen(false)}
        idReporte={reporteParaMaquina?._id}
        tipo="hematologia"
      />
    </UI.Shell>
  );
}
