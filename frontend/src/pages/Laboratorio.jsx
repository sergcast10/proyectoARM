import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { useHotkeys } from 'react-hotkeys-hook';
import {
  BeakerIcon,
  DocumentDuplicateIcon,
  FolderOpenIcon,
  ListBulletIcon,
  PencilSquareIcon,
  PlusIcon,
  QuestionMarkCircleIcon,
  TrashIcon,
  SparklesIcon,
  TagIcon,
  CurrencyDollarIcon,
  ChartBarIcon,
  ArrowPathIcon,
  CheckBadgeIcon,
  PaperAirplaneIcon
} from '@heroicons/react/24/outline';
import { useNavigate } from 'react-router-dom';
import { eliminarEstudio, listarEstudios, sembrarCatalogoEstudios } from '@/api/laboratorio';
import LaboratorioModal from '@/components/LaboratorioModal';
import ReporteLaboratorioModal from '@/components/ReporteLaboratorioModal';
import ReportesLaboratorioTab from '@/components/ReportesLaboratorioTab';
import DispatchMachineModal from '@/components/ui/DispatchMachineModal';
import SelectorParametrosModal from '@/components/ui/SelectorParametrosModal';
import VistaPreviaModal from '@/components/VistaPreviaModal';
import PortafolioPacientes from '@/components/PortafolioPacientes';
import { UI } from '@/components/ui/UI';
import { UIClasses } from '@/styles/UIClasses';
import { iniciarTourLaboratorio } from '@/utils/labTour';

// Categorías / Áreas y tipos de analizadores para filtrado rápido del laboratorista
const FILTROS_AREAS_LIS = [
  { id: 'todas', label: 'Todos los Análisis', icon: '🌟', color: 'slate' },
  { id: 'Hematología', label: 'Hematología (Contador / Tubo Lila)', icon: '🩸', color: 'rose' },
  { id: 'Química Clínica', label: 'Química Clínica (Bioquímica / Suero)', icon: '🧪', color: 'indigo' },
  { id: 'Urianálisis', label: 'Urianálisis (Orina / Tiras)', icon: '🟡', color: 'amber' },
  { id: 'Enzimología', label: 'Perfil Hepático / Enzimas', icon: '🧬', color: 'emerald' },
  { id: 'Coagulación', label: 'Coagulación (Coagulómetro / Citrato)', icon: '⏱️', color: 'purple' },
  { id: 'Endocrinología', label: 'Endocrinología (Hormonas / Tiroides)', icon: '🦋', color: 'cyan' },
  { id: 'Electrolitos', label: 'Electrolitos Séricos (ISE)', icon: '⚡', color: 'yellow' },
  { id: 'Inmunología y Serología', label: 'Inmunología & Pruebas Rápidas', icon: '👶', color: 'pink' }
];

export default function Laboratorio() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('catalogo');
  const [filtroArea, setFiltroArea] = useState('todas');

  const [estudios, setEstudios] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [sembrando, setSembrando] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDispatchModalOpen, setIsDispatchModalOpen] = useState(false);
  const [estudioSeleccionado, setEstudioSeleccionado] = useState(null);
  const [estudioParaDespachar, setEstudioParaDespachar] = useState(null);
  
  const handleDespacharEstudio = (estudio) => {
    setEstudioParaDespachar(estudio);
    setIsDispatchModalOpen(true);
  };
  
  const [isReporteModalOpen, setIsReporteModalOpen] = useState(false);
  const [reporteSeleccionado, setReporteSeleccionado] = useState(null);

  const [isMachineModalOpen, setIsMachineModalOpen] = useState(false);
  const [reporteParaMaquina, setReporteParaMaquina] = useState(null);

  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewTitle, setPreviewTitle] = useState('');

  const handlePreviewPDF = (rep) => {
    if (!rep) return;
    const targetId = rep.resultadoId || rep._id || rep.folioOrden;
    const token = localStorage.getItem('token');
    const defaultApiHost = `${window.location.protocol}//${window.location.hostname}:3000`;
    const apiUrl = (import.meta.env.VITE_API_URL || defaultApiHost).replace(/\/api$/, '');
    const url = `${apiUrl}/api/resultados/${targetId}/pdf?token=${token}`;
    setPreviewUrl(url);
    setPreviewTitle(`Reporte Oficial de Laboratorio - ${rep.paciente?.nombre || rep.folioOrden || 'Paciente'}`);
    setPreviewModalOpen(true);
  };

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

  // Sembrar catálogo maestro LIS
  const handleSembrarCatalogo = async () => {
    const confirm = await Swal.fire({
      title: '¿Cargar Catálogo Maestro LIS?',
      text: 'Se precargarán todas las plantillas estándar (Hematología, Bioquímica, Orina, Hepático, Coagulación, Tiroides, etc.) con sus analitos y rangos normales.',
      icon: 'info',
      showCancelButton: true,
      confirmButtonText: 'Sí, Cargar Catálogo Maestro',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#4f46e5'
    });

    if (!confirm.isConfirmed) return;

    setSembrando(true);
    try {
      await sembrarCatalogoEstudios();
      toast.success('¡Catálogo maestro LIS precargado exitosamente!');
      await cargarEstudios();
    } catch (err) {
      console.error('Error al sembrar catálogo:', err);
      toast.error('No se pudo precargar el catálogo');
    } finally {
      setSembrando(false);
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

  // Filtrar estudios por área seleccionada
  const estudiosFiltrados = useMemo(() => {
    if (filtroArea === 'todas') return estudios;
    return estudios.filter(e => {
      const area = (e.area || '').toLowerCase();
      const target = filtroArea.toLowerCase();
      return area.includes(target) || (target.includes('hepático') && area.includes('enzim'));
    });
  }, [estudios, filtroArea]);

  const totalPages = Math.max(1, Math.ceil(estudiosFiltrados.length / itemsPerPage));
  
  useEffect(() => {
    setCurrentPage(1);
  }, [filtroArea]);

  const currentFilas = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return estudiosFiltrados.slice(start, start + itemsPerPage);
  }, [estudiosFiltrados, currentPage]);

  // Atajo de teclado (Alt + H o Ctrl + Shift + H) para iniciar el Tour interactivo
  useHotkeys('alt+h', () => iniciarTourLaboratorio(), []);

  return (
    <UI.Shell
      title="Laboratorio Clínico y Diagnóstico"
      subtitle="Catálogo de análisis, procesamiento LIS, emisión de reportes y portafolios de pacientes"
      icon={BeakerIcon}
      searchValue={activeTab === 'catalogo' ? searchTerm : ""}
      onSearchChange={activeTab === 'catalogo' ? (e) => setSearchTerm(e.target.value) : undefined}
      actions={
        <div className="flex gap-3 flex-wrap">
          <UI.Btn 
            variant="secondary" 
            icon={ChartBarIcon} 
            onClick={() => navigate('/monitoreo-resultados')} 
            title="Supervisar analizadores clínicos y resultados HL7 en tiempo real"
            className="!bg-indigo-50 !text-indigo-700 !border-indigo-200 hover:!bg-indigo-100"
          >
            📡 Analizadores LIS en Vivo
          </UI.Btn>
          
          <UI.Btn variant="secondary" icon={QuestionMarkCircleIcon} onClick={() => iniciarTourLaboratorio()} title="Iniciar Tour Interactivo (Alt + H)">
            Guía de Uso
          </UI.Btn>

          {activeTab === 'catalogo' && (
            <>
              <UI.Btn
                variant="secondary"
                icon={ArrowPathIcon}
                onClick={handleSembrarCatalogo}
                disabled={sembrando}
                title="Cargar o restablecer todas las plantillas estándar LIS (Hematología, Bioquímica, etc.)"
                className="!bg-emerald-50 !text-emerald-800 !border-emerald-200 hover:!bg-emerald-100"
              >
                {sembrando ? 'Cargando...' : '📦 Precargar Catálogo Maestro LIS'}
              </UI.Btn>

              <div id="tour-btn-despachar">
                <UI.Btn variant="secondary" icon={BeakerIcon} onClick={() => setIsDispatchModalOpen(true)}>
                  Despachar LIS
                </UI.Btn>
              </div>

              <UI.Btn
                variant="primary"
                icon={PlusIcon}
                onClick={() => {
                  setEstudioSeleccionado(null);
                  setIsModalOpen(true);
                }}
              >
                Nuevo Análisis
              </UI.Btn>
            </>
          )}
        </div>
      }
    >
      <div className={UIClasses.laboratorio.tabWrapper}>
        <UI.NavTabs 
          active={activeTab} 
          onChange={setActiveTab}
          tabs={[
            { id: 'catalogo', label: 'Catálogo de Análisis', icon: ListBulletIcon },
            { id: 'portafolio', label: 'Portafolios de Pacientes', icon: FolderOpenIcon },
            { id: 'reportes', label: 'Reportes y Resultados', icon: DocumentDuplicateIcon },
          ]}
        />
      </div>

      <UI.AnimatePresence mode="wait">
        {activeTab === 'catalogo' && (
          <UI.AnimatedBox key="catalogo" animation="entrance" className="space-y-4">
            
            {/* 🔬 Barra de Botones por Tipo de Analizador / Área de Muestra */}
            <div className="p-3 bg-gradient-to-r from-slate-50 via-indigo-50/40 to-slate-50 border border-slate-200 rounded-2xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5 uppercase tracking-wider">
                  <BeakerIcon className="w-4 h-4 text-indigo-600" />
                  <span>Áreas de Laboratorio y Analizadores LIS:</span>
                </span>
                <span className="text-[11px] text-slate-500 font-medium">
                  {estudiosFiltrados.length} de {estudios.length} estudios registrados
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {FILTROS_AREAS_LIS.map((filtro) => {
                  const esActivo = filtroArea === filtro.id;
                  const conteo = filtro.id === 'todas'
                    ? estudios.length
                    : estudios.filter(e => (e.area || '').toLowerCase().includes(filtro.id.toLowerCase())).length;

                  return (
                    <button
                      key={filtro.id}
                      type="button"
                      onClick={() => setFiltroArea(filtro.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs ${
                        esActivo
                          ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200 scale-102 ring-2 ring-indigo-300'
                          : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200/80 hover:border-indigo-300'
                      }`}
                    >
                      <span>{filtro.icon}</span>
                      <span>{filtro.label}</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-black ${
                        esActivo ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {conteo}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 📊 Tabla de Fichas Técnicas LIS */}
            <UI.Table
              tableId="tabla-catalogo-analisis"
              tableTitle={`Catálogo de Fichas Técnicas LIS ${filtroArea !== 'todas' ? `— ${filtroArea}` : ''}`}
              headers={["Código LIS", "Estudio Clínico", "Área de Laboratorio", "Tipo de Muestra", "Paciente / WhatsApp", "Parámetros", "Acciones"]}
              loading={loading}
              isEmpty={estudiosFiltrados.length === 0}
              emptyIcon={BeakerIcon}
              emptyMessage={filtroArea === 'todas' ? "No se encontraron análisis en el catálogo técnico" : `No hay estudios registrados en el área de ${filtroArea}`}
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
                  <UI.TD_Badge label={estudio.codigoEstudio || `LAB-${idx+1}`} variant="mono" />
                  <UI.TD_TitleDesc 
                    icon={BeakerIcon}
                    title={estudio.nombreAnalisis}
                    desc={estudio.descripcion || 'Ficha técnica activa para analizador'}
                  />
                  <UI.Col>
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                      {estudio.area || 'Química Clínica'}
                    </span>
                  </UI.Col>
                  <UI.Col>
                    <span className="text-xs text-slate-600 font-medium truncate max-w-[180px] block">
                      {estudio.tipoMuestra || 'Sangre Total (EDTA)'}
                    </span>
                  </UI.Col>
                  <UI.Col>
                    {estudio.pacienteNombre ? (
                      <div>
                        <span className="text-xs font-bold text-slate-800 block truncate max-w-[150px]">
                          {estudio.pacienteNombre}
                        </span>
                        {estudio.pacienteTelefono && (
                          <span className="text-[11px] text-emerald-600 font-mono font-semibold flex items-center gap-1">
                            <span>💬</span> {estudio.pacienteTelefono}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-[11px] text-slate-400 italic">
                        Plantilla General
                      </span>
                    )}
                  </UI.Col>
                  <UI.Col>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-slate-100 text-slate-700">
                      <SparklesIcon className="w-3 h-3 text-indigo-500" />
                      {estudio.parametros?.length || 0} analito{estudio.parametros?.length === 1 ? '' : 's'}
                    </span>
                  </UI.Col>
                  <UI.TD_Actions 
                    actions={[
                      { 
                        icon: PaperAirplaneIcon, 
                        onClick: () => handleDespacharEstudio(estudio), 
                        title: "Despachar a Analizador LIS (Enviar Muestra)",
                        className: "!text-indigo-600 hover:!bg-indigo-50 !border-indigo-200"
                      },
                      { 
                        icon: PencilSquareIcon, 
                        onClick: () => { setEstudioSeleccionado(estudio); setIsModalOpen(true); }, 
                        title: "Editar Ficha Técnica" 
                      },
                      { 
                        icon: TrashIcon, 
                        onClick: () => eliminarEstudioBoton(estudio), 
                        variant: "actionDanger", 
                        title: "Eliminar" 
                      }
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
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
              <div>
                <h3 className="text-sm font-black text-slate-800 tracking-wide flex items-center gap-2">
                  Órdenes y Reportes de Laboratorio Clínico
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    Sincronización LIS
                  </span>
                </h3>
                <p className="text-xs text-slate-500">
                  Trazabilidad automática: desde la orden médica hasta la captura de resultados de analizadores y PDF
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <UI.Btn
                  variant="primary"
                  icon={PlusIcon}
                  onClick={() => navigate('/ordenes')}
                  title="Registrar una nueva orden clínica con paciente y estudios"
                >
                  + Nueva Orden de Laboratorio
                </UI.Btn>

                <UI.Btn
                  variant="secondary"
                  icon={BeakerIcon}
                  onClick={() => setIsDispatchModalOpen(true)}
                  title="Enviar analitos o pruebas a la cola de trabajo del analizador"
                >
                  Despachar LIS
                </UI.Btn>

                <UI.Btn
                  variant="secondary"
                  icon={ChartBarIcon}
                  onClick={() => navigate('/monitoreo-resultados')}
                  title="Supervisar analizadores físicos y tramas HL7 en tiempo real"
                  className="!bg-indigo-50 !text-indigo-700 !border-indigo-200 hover:!bg-indigo-100"
                >
                  📡 Analizadores LIS
                </UI.Btn>
              </div>
            </div>

            <ReportesLaboratorioTab 
              onEditReporte={(rep) => {
                navigate('/monitoreo-resultados');
              }} 
              onConnectMachine={(rep) => {
                setIsDispatchModalOpen(true);
              }}
              onPreviewPDF={handlePreviewPDF}
            />
          </UI.AnimatedBox>
        )}
      </UI.AnimatePresence>

      {/* Modal de Estudio Clínico */}
      <LaboratorioModal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        estudio={estudioSeleccionado}
        onSaveAndDispatch={(estudioGuardado) => {
          handleModalClose();
          setEstudioParaDespachar(estudioGuardado);
          setIsDispatchModalOpen(true);
        }}
      />

      {/* Modal de Reporte */}
      <ReporteLaboratorioModal
        isOpen={isReporteModalOpen}
        onClose={() => setIsReporteModalOpen(false)}
        reporte={reporteSeleccionado}
        onSave={() => {
          setIsReporteModalOpen(false);
          cargarEstudios();
        }}
      />

      {/* Modal de Despacho LIS */}
      <DispatchMachineModal
        isOpen={isDispatchModalOpen}
        onClose={() => {
          setIsDispatchModalOpen(false);
          setEstudioParaDespachar(null);
        }}
        initialData={estudioParaDespachar}
        estudios={estudios}
        onDispatchSuccess={() => {
          setIsDispatchModalOpen(false);
          setEstudioParaDespachar(null);
          toast.success('Pruebas despachadas al analizador LIS con éxito');
        }}
      />

      {/* Modal de Vista Previa de Reporte PDF */}
      <VistaPreviaModal
        isOpen={previewModalOpen}
        onClose={() => setPreviewModalOpen(false)}
        url={previewUrl}
        titulo={previewTitle}
      />
    </UI.Shell>
  );
}
