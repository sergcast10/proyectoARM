import { 
  PlusIcon,
  DocumentArrowDownIcon,
  EyeIcon,
  CodeBracketIcon
} from '@heroicons/react/24/outline';
import { motion as Motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { listarRecetas, descargarRecetaPDF, exportarRecetaFHIR } from '@/api/recetas';
import RecetaModal from '@/components/RecetaModal';
import RecetaViewModal from '@/components/RecetaViewModal';
import { UIClasses } from '@/styles/UIClasses';
import { UI } from '@/components/ui/UI';

export default function Recetas() {
  const [recetas, setRecetas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [selectedReceta, setSelectedReceta] = useState(null);
  const [filtro, setFiltro] = useState('');

  const fetchRecetas = async () => {
    setLoading(true);
    try {
      const res = await listarRecetas();
      setRecetas(res.data?.data || []);
    } catch (error) {
      toast.error("Error al cargar el historial de recetas");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecetas();
  }, []);

  const handlePreview = (receta) => {
    setSelectedReceta(receta);
    setIsPreviewOpen(true);
  };

  const handleExportFHIR = async (id) => {
    try {
      const res = await exportarRecetaFHIR(id);
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(res.data.data, null, 2));
      const downloadAnchorNode = document.createElement('a');
      downloadAnchorNode.setAttribute("href",     dataStr);
      downloadAnchorNode.setAttribute("download", `receta-fhir-${id}.json`);
      document.body.appendChild(downloadAnchorNode);
      downloadAnchorNode.click();
      downloadAnchorNode.remove();
      Swal.fire('Éxito', 'Recurso FHIR R4 generado correctamente', 'success');
    } catch (error) {
      Swal.fire('Error', 'No se pudo exportar a FHIR', 'error');
    }
  };

  const handleDownloadPDF = async (id) => {
    try {
      const res = await descargarRecetaPDF(id);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `receta-${id}.pdf`);
      document.body.appendChild(link);
      link.click();
      toast.success("Descargando PDF...");
    } catch (error) {
      toast.error("No se pudo descargar el PDF");
    }
  };

  const recetasFiltradas = recetas.filter(r => 
    !filtro || 
    (r.paciente?.nombre?.toLowerCase().includes(filtro.toLowerCase())) ||
    (r.paciente?.apellidoPaterno?.toLowerCase().includes(filtro.toLowerCase())) ||
    (r._id.toLowerCase().includes(filtro.toLowerCase()))
  );

  return (
    <UI.Shell
      title="Historial de Recetas"
      subtitle="Gestión y Emisión de Prescripciones"
      icon={DocumentArrowDownIcon}
      searchValue={filtro}
      onSearchChange={(e) => setFiltro(e.target.value)}
      actions={
        <Motion.button 
          whileHover={UIClasses.motion.hover}
          whileTap={UIClasses.motion.tap}
          onClick={() => setIsModalOpen(true)}
          className={UIClasses.buttons.primary}
        >
          <PlusIcon className="w-5 h-5" /> Nueva Receta
        </Motion.button>
      }
    >
      <UI.Table
        headers={["Folio / ID", "Paciente", "Médico", "Fecha", "Acciones"]}
        loading={loading}
        isEmpty={recetasFiltradas.length === 0}
        emptyIcon={DocumentArrowDownIcon}
        emptyMessage="No se encontraron recetas"
      >
        {recetasFiltradas.map((r, idx) => (
          <UI.Row key={r._id} index={idx}>
            <UI.Col>
              <span className={UIClasses.text.badge + " bg-indigo-50 text-indigo-700 border-indigo-100"}>
                #{r._id.substring(r._id.length - 6)}
              </span>
            </UI.Col>
            <UI.Col>
              <div className="flex flex-col">
                <span className={UIClasses.text.title}>
                  {r.paciente?.nombre} {r.paciente?.apellidoPaterno || r.paciente?.apellido}
                </span>
                <span className={UIClasses.text.description}>{r.diagnostico || 'Sin diagnóstico registrado'}</span>
              </div>
            </UI.Col>
            <UI.Col>
              <span className={UIClasses.text.description + " uppercase font-black"}>{r.medico?.nombre || 'Dr. Desconocido'}</span>
            </UI.Col>
            <UI.Col>
               <span className="text-[10px] font-black text-slate-400 font-mono">
                {new Date(r.fecha).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })}
              </span>
            </UI.Col>
            <UI.Col className="text-right">
              <div className="flex justify-end gap-2">
                <button 
                  onClick={() => handlePreview(r)}
                  className={UIClasses.buttons.action}
                  title="Vista Previa"
                >
                  <EyeIcon className="w-5 h-5" />
                </button>
                <button 
                  onClick={() => handleExportFHIR(r._id)}
                  className={UIClasses.buttons.action}
                  title="Exportar FHIR R4 (JSON)"
                >
                  <CodeBracketIcon className="w-5 h-5" />
                </button>
                <button 
                  onClick={() => handleDownloadPDF(r._id)}
                  className={UIClasses.buttons.action}
                  title="Descargar PDF"
                >
                  <DocumentArrowDownIcon className="w-5 h-5" />
                </button>
              </div>
            </UI.Col>
          </UI.Row>
        ))}
      </UI.Table>

      <RecetaModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSuccess={fetchRecetas}
      />

      <RecetaViewModal 
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        receta={selectedReceta}
      />
    </UI.Shell>
  );
}
