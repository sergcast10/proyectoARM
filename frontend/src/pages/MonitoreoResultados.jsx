import { 
  ArrowPathIcon, 
  ArrowsUpDownIcon, 
  ChartBarIcon, 
  CheckCircleIcon, 
  ChevronDownIcon, 
  ChevronUpIcon, 
  ClockIcon, 
  ExclamationTriangleIcon, 
  FolderIcon, 
  SparklesIcon,
  BeakerIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { useEffect, useState, useMemo } from 'react';
import { toast } from 'react-toastify';
import { io } from 'socket.io-client';
import axiosInstance from '@/api/axiosInstance';
import { importarHL7, listarResultados, validarResultado, vistaPreviaPDF } from '@/api/resultados';
import VistaPreviaModal from '@/components/VistaPreviaModal';
import ExtractionModal from '@/components/ui/ExtractionModal';
import HL7RawViewerModal from '@/components/ui/HL7RawViewerModal';
import HistorialPacienteModal from '@/components/ui/HistorialPacienteModal';
import MachineMonitorModal from '@/components/ui/MachineMonitorModal';

import { useSortableData } from '@/hooks/useSortableData';


import { UIClasses } from '@/styles/UIClasses';import { UI } from '@/components/ui/UI';


export default function MonitoreoResultados() {
  const [resultados, setResultados] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [isExtractionModalOpen, setIsExtractionModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isMachineMonitorOpen, setIsMachineMonitorOpen] = useState(false);
  const [selectedPaciente, setSelectedPaciente] = useState('');
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [pdfUrl, setPdfUrl] = useState('');
  const [reportTitle, setReportTitle] = useState('');
  const [selectedResultado, setSelectedResultado] = useState(null);
  const [isRawModalOpen, setIsRawModalOpen] = useState(false);
  const itemsPerPage = 8;

  const { items: sortedResultados, requestSort, sortConfig } = useSortableData(resultados);

  const filteredResultados = useMemo(() => {
    return sortedResultados.filter(r => 
      r.paciente?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.folioOrden?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.idMaquina?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [sortedResultados, searchTerm]);

  const totalPages = Math.ceil(filteredResultados.length / itemsPerPage);
  const currentFilas = filteredResultados.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const cargarResultados = async () => {
    setLoading(true);
    try {
      const response = await listarResultados();
      setResultados(response.data);
    } catch (error) {
      console.error('Error al cargar resultados:', error);
      toast.error('Error al conectar con el servidor de resultados');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarResultados();

    const socket = io((import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/api$/, ''), {
      auth: { token: localStorage.getItem('token') },
      transports: ['websocket', 'polling'],
      withCredentials: true
    });

    socket.on('laboratorio:nuevo_resultado', (data) => {
      const typeStr = data.isSimulated ? '📦 [SIMULACIÓN]' : '📡 [EQUIPO]';
      toast.info(`${typeStr} Resultados de ${data.paciente || data.folioOrden} recibidos`, {
        position: "top-right",
        autoClose: 3000
      });
      
      if (data.resultado) {
        setResultados(prev => [data.resultado, ...prev]);
      } else {
        cargarResultados();
      }
    });

    return () => {
      if (socket.connected) {
         socket.disconnect();
      }
    };
  }, []);

  const handleValidar = async (id) => {
    try {
      await validarResultado(id);
      toast.success('Resultado validado correctamente');
      cargarResultados();
    } catch (error) {
      toast.error('No se pudo validar el resultado');
    }
  };

  const handleExtractionComplete = async (extractedResults) => {
    try {
      await axiosInstance.post('/resultados/maquina', {
        folioOrden: "MANUAL-" + Date.now().toString().slice(-4),
        idMaquina: "EXTRACCION_MANUAL",
        resultados: extractedResults,
        pacienteNombre: "Ingreso Manual",
        rawOutput: "Extracción desde texto manual"
      }, {
        headers: {
          'x-api-key': 'DEV_SECRET_TOKEN'
        }
      });
      
      toast.success('Resultados extraídos y guardados como pendientes');
      cargarResultados();
    } catch (error) {
      console.error('Error saving extracted results:', error);
      toast.error('Error al guardar los resultados extraídos');
    }
  };

  const openHistory = (paciente) => {
    setSelectedPaciente(paciente);
    setIsHistoryModalOpen(true);
  };

  const handleVerPDF = async (resultado) => {
    try {
      const response = await vistaPreviaPDF(resultado._id);
      const url = URL.createObjectURL(response.data);
      setPdfUrl(url);
      setReportTitle(`Resultado ${resultado.folioOrden} - ${resultado.paciente}`);
      setIsPreviewModalOpen(true);
    } catch (error) {
      console.error('Error al cargar PDF:', error);
      toast.error('No se pudo generar la vista previa del PDF');
    }
  };

  const handleVerRaw = (resultado) => {
    setSelectedResultado(resultado);
    setIsRawModalOpen(true);
  };

  const handleSimulateHL7 = async () => {
    const testData = [
      { code: 'GLU', name: 'Glucosa', unit: 'mg/dL', low: 70, high: 100 },
      { code: 'COL', name: 'Colesterol', unit: 'mg/dL', low: 120, high: 200 },
      { code: 'HB', name: 'Hemoglobina', unit: 'g/dL', low: 12, high: 16 },
      { code: 'PLT', name: 'Plaquetas', unit: '/µL', low: 150, high: 450 },
      { code: 'CREA', name: 'Creatinina', unit: 'mg/dL', low: 0.7, high: 1.3 },
      { code: 'UREA', name: 'Urea', unit: 'mg/dL', low: 10, high: 50 },
      { code: 'TGP', name: 'TGP (ALT)', unit: 'U/L', low: 10, high: 40 },
      { code: 'TGO', name: 'TGO (AST)', unit: 'U/L', low: 10, high: 40 },
      { code: 'TRIG', name: 'Triglicéridos', unit: 'mg/dL', low: 50, high: 150 },
      { code: 'NA', name: 'Sodio', unit: 'mEq/L', low: 135, high: 145 },
      { code: 'K', name: 'Potasio', unit: 'mEq/L', low: 3.5, high: 5.1 }
    ];
    
    const randomTest = testData[Math.floor(Math.random() * testData.length)];
    if (!randomTest) return;
    const randomVal = (Math.random() * (randomTest.high * 1.5 - randomTest.low * 0.8) + randomTest.low * 0.8).toFixed(1);
    const flag = randomVal > randomTest.high ? 'H' : randomVal < randomTest.low ? 'L' : 'N';
    const folio = "MANUAL-" + Date.now().toString().slice(-4);

    const mockXML = `
      <ClinicalDocument xmlns="urn:hl7-org:v3">
        <recordTarget>
          <patientRole>
            <id extension="${folio}" root="2.16.840.1.113883.19.5"/>
            <patient>
              <name>
                <given>Simulación</given>
                <family>Manual</family>
              </name>
            </patient>
          </patientRole>
        </recordTarget>
        <component>
          <structuredBody>
            <section>
              <entry>
                <observation>
                  <code code="${randomTest.code}" displayName="${randomTest.name}"/>
                  <value value="${randomVal}" unit="${randomTest.unit}"/>
                  <interpretationCode code="${flag}"/>
                  <referenceRange>
                    <observationRange>
                      <value>
                        <low value="${randomTest.low}"/>
                        <high value="${randomTest.high}"/>
                      </value>
                    </observationRange>
                  </referenceRange>
                </observation>
              </entry>
            </section>
          </structuredBody>
        </component>
      </ClinicalDocument>
    `;

    try {
      toast.promise(
        importarHL7(mockXML),
        {
          pending: 'Enviando HL7...',
          success: 'HL7 procesado exitosamente 👌',
          error: 'Error al enviar HL7 🤯'
        }
      );
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <UI.Shell
      title="Monitoreo de Equipos"
      subtitle="Supervisión en tiempo real de instrumentación clínica y resultados HL7"
      icon={ChartBarIcon}
      searchValue={searchTerm}
      onSearchChange={(e) => setSearchTerm(e.target.value)}
      actions={
        <div className="flex gap-4">
          <Motion.button 
            whileHover={UIClasses.motion.hover}
            whileTap={UIClasses.motion.tap}
            onClick={() => setIsMachineMonitorOpen(true)} 
            className={UIClasses.buttons.secondary}
          >
            <BeakerIcon className="h-5 w-5 mr-2" />
            Estatus Equipos
          </Motion.button>
          <Motion.button 
            whileHover={UIClasses.motion.hover}
            whileTap={UIClasses.motion.tap}
            onClick={handleSimulateHL7} 
            className={UIClasses.buttons.success}
          >
            <SparklesIcon className="h-5 w-5 mr-2" />
            Simular HL7
          </Motion.button>
          <Motion.button 
            whileHover={UIClasses.motion.hover}
            whileTap={UIClasses.motion.tap}
            onClick={() => setIsExtractionModalOpen(true)} 
            className={UIClasses.buttons.primary}
          >
            <FolderIcon className="h-5 w-5 mr-2" />
            Extracción Manual
          </Motion.button>
        </div>
      }
    >
      <UI.Table
        headers={["Folio / Máquina", "Paciente", "Parámetros Clínicos", "Estado", "Acciones"]}
        loading={loading}
        isEmpty={filteredResultados.length === 0}
        emptyIcon={ChartBarIcon}
        emptyMessage="No se han recibido resultados de instrumentación recientemente"
        pagination={
          <UI.Pagination 
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        }
      >
        {currentFilas.map((res, idx) => (
          <UI.Row key={res._id} index={idx}>
            <UI.Col>
              <div className="flex flex-col">
                <span className="font-black text-indigo-600 font-mono text-xs uppercase tracking-widest">#{res.folioOrden}</span>
                <span className="text-[9px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-lg border border-slate-200 mt-1.5 w-fit font-black uppercase">
                  {res.idMaquina}
                </span>
              </div>
            </UI.Col>
            <UI.Col>
              <div className="flex flex-col">
                <span className="font-black text-slate-700 uppercase text-xs tracking-tight">{res.paciente || 'Paciente Anónimo'}</span>
                <span className="text-[10px] text-slate-400 font-bold mt-0.5">ID: {res._id.slice(-6).toUpperCase()}</span>
              </div>
            </UI.Col>
            <UI.Col>
              <div className="flex flex-wrap gap-2 max-w-md">
                {res.resultados.slice(0, 4).map((p, i) => {
                  const isHigh = p.flag === 'H';
                  const isLow = p.flag === 'L';
                  return (
                    <div key={i} className={`
                      px-2.5 py-1.5 rounded-xl border flex items-center gap-2 transition-all 
                      ${isHigh ? 'bg-red-50 text-red-600 border-red-100' : isLow ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-slate-50 text-slate-600 border-slate-100'}
                    `}>
                      <span className="font-black text-[9px] uppercase tracking-tighter opacity-60">{p.codigoPrueba}</span>
                      <span className="font-black text-[11px]">{p.valor}</span>
                      {p.flag && p.flag !== 'N' && (
                        <span className="font-black text-xs animate-pulse">{isHigh ? '↑' : '↓'}</span>
                      )}
                    </div>
                  );
                })}
                {res.resultados.length > 4 && (
                  <span className="text-[9px] font-black text-slate-400 bg-slate-50 px-2 py-1.5 rounded-xl border border-slate-100">
                    +{res.resultados.length - 4} MÁS
                  </span>
                )}
              </div>
            </UI.Col>
            <UI.Col>
              <span className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border ${
                res.estado === 'VALIDADO' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-amber-50 text-amber-600 border-amber-100'
              }`}>
                {res.estado === 'PENDIENTE_VALIDACION' ? 'Pendiente' : 'Validado'}
              </span>
            </UI.Col>
            <UI.Col className="text-right">
              <div className="flex justify-end gap-2">
                {res.estado === 'PENDIENTE_VALIDACION' && (
                  <button 
                    onClick={() => handleValidar(res._id)}
                    className={UIClasses.buttons.actionSuccess}
                    title="Validar Resultado"
                  >
                    <CheckCircleIcon className="w-4 h-4" />
                  </button>
                )}
                <button 
                  onClick={() => openHistory(res.paciente)}
                  className={UIClasses.buttons.action}
                  title="Ver Historial"
                >
                  <FolderIcon className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => handleVerRaw(res)}
                  className={UIClasses.buttons.action}
                  title="Detalles HL7"
                >
                  <ExclamationTriangleIcon className="w-4 h-4" />
                </button>
              </div>
            </UI.Col>
          </UI.Row>
        ))}
      </UI.Table>

      <ExtractionModal 
        isOpen={isExtractionModalOpen} 
        onClose={() => setIsExtractionModalOpen(false)}
        onExtractionComplete={handleExtractionComplete}
      />

      <HistorialPacienteModal 
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        pacienteNombre={selectedPaciente}
        onVerPDF={handleVerPDF}
      />

      <VistaPreviaModal visible={isPreviewModalOpen} onClose={() => setIsPreviewModalOpen(false)} previewUrl={pdfUrl} titulo={reportTitle}/>

      <MachineMonitorModal isOpen={isMachineMonitorOpen} onClose={() => setIsMachineMonitorOpen(false)}/>

      <HL7RawViewerModal isOpen={isRawModalOpen} onClose={() => setIsRawModalOpen(false)} resultado={selectedResultado}/>
    </UI.Shell>
  );
}



