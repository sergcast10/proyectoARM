import React, { useState } from 'react';
import { toast } from 'react-toastify';
import {
  ArrowUpTrayIcon,
  DocumentArrowUpIcon,
  ExclamationCircleIcon,
  CheckCircleIcon,
  ArrowPathIcon,
  ArrowDownTrayIcon,
  TableCellsIcon
} from '@heroicons/react/24/outline';
import axiosInstance from '@/api/axiosInstance';
import { UIClasses } from '@/styles/UIClasses';
import { UI } from '@/components/ui/UI';

export default function ImportModal({ isOpen, onClose, type = 'clientes', onImportSuccess }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);

  const handleFileChange = async (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (selectedFile.name.endsWith('.xlsx')) {
        setFile(selectedFile);
        setResult(null);
        setAnalysis(null);
        await analyzeFile(selectedFile);
      } else {
        toast.error('Por favor, selecciona un archivo Excel (.xlsx)');
      }
    }
  };

  const analyzeFile = async (currentFile) => {
    setAnalyzing(true);
    const formData = new FormData();
    formData.append('file', currentFile);
    formData.append('type', type);

    try {
      const response = await axiosInstance.post('/import/validar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setAnalysis(response.data);
      if (!response.data.isValid) {
        toast.warning('El archivo tiene diferencias en las columnas requeridas');
      }
    } catch (error) {
      console.error('Error analyzing:', error);
      toast.error('No se pudo analizar el archivo');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleUpload = async () => {
    if (!file || !analysis?.isValid) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);

    try {
      const response = await axiosInstance.post('/import/ejecutar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(response.data.results);
      toast.success(response.data.message);
      if (onImportSuccess) onImportSuccess();
    } catch (error) {
      console.error('Error importing:', error);
      toast.error(error.response?.data?.error || 'Error al importar los datos');
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadTemplate = async () => {
    setDownloadingTemplate(true);
    try {
      let endpoint = '/clientes/template/excel';
      let defaultFileName = 'plantilla_clientes_oficial.xlsx';

      if (type === 'ordenes') {
        endpoint = '/ordenes/template/excel';
        defaultFileName = 'plantilla_ordenes_oficial.xlsx';
      } else if (type === 'medicos') {
        endpoint = '/medicos/template/excel';
        defaultFileName = 'plantilla_medicos_oficial.xlsx';
      }

      const response = await axiosInstance.get(endpoint, {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', defaultFileName);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success('Plantilla oficial descargada con éxito');
    } catch (error) {
      console.error('Error al descargar plantilla:', error);
      toast.error('Error al descargar la plantilla oficial');
    } finally {
      setDownloadingTemplate(false);
    }
  };

  const getRequiredColumns = () => {
    if (type === 'clientes') {
      return ['Nombre', 'Email', 'Teléfono', 'RFC', 'Código Postal', 'Calle'];
    } else if (type === 'ordenes') {
      return ['Estudio / Servicio', 'Nombre del Paciente', 'Médico Solicitante', 'Precio'];
    } else if (type === 'medicos') {
      return ['Nombre', 'Apellido Paterno', 'Especialidad'];
    }
    return ['Nombre', 'Apellido', 'Género', 'Fecha Nacimiento'];
  };

  const getEntityTitle = () => {
    if (type === 'clientes') return 'Clientes';
    if (type === 'ordenes') return 'Órdenes y Servicios Médicos';
    if (type === 'medicos') return 'Médicos y Especialistas';
    return 'Pacientes';
  };

  const resetAndClose = () => {
    setFile(null);
    setResult(null);
    setAnalysis(null);
    onClose();
  };

  const modalFooter = (
    <UI.Flex justify="between" items="center" className="w-full">
      {/* Botón Descargar Plantilla Oficial */}
      <UI.Btn
        type="button"
        onClick={handleDownloadTemplate}
        variant="secondary"
        icon={ArrowDownTrayIcon}
        disabled={downloadingTemplate}
        className="!text-indigo-600 hover:!text-indigo-700 !bg-indigo-50 hover:!bg-indigo-100 !border-indigo-200"
      >
        {downloadingTemplate ? 'Descargando...' : 'Descargar Plantilla Oficial'}
      </UI.Btn>

      <UI.Flex gap={3}>
        <UI.Btn 
          type="button" 
          onClick={resetAndClose}
          variant="secondary"
        >
          {result ? 'Finalizar' : 'Cancelar'}
        </UI.Btn>
        
        {!result && (
          <UI.Btn 
            type="button" 
            onClick={handleUpload}
            disabled={!file || uploading || analyzing || !analysis?.isValid}
            variant="primary"
            icon={ArrowUpTrayIcon}
          >
            {uploading ? 'Procesando...' : 'Iniciar Importación'}
          </UI.Btn>
        )}

        {result && (
          <UI.Btn 
            type="button"
            onClick={() => { setFile(null); setResult(null); setAnalysis(null); }}
            variant="primary"
            icon={ArrowPathIcon}
          >
            Nueva Carga
          </UI.Btn>
        )}
      </UI.Flex>
    </UI.Flex>
  );

  return (
    <UI.ModalGeneral
      titulo={`📥 Importar ${getEntityTitle()}`}
      mostrar={isOpen}
      onClose={resetAndClose}
      tamano="3xl"
      footer={modalFooter}
    >
      <UI.Stack gap={6}>
        {/* Banner de Ayuda y Descarga de Plantilla */}
        <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100 flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h4 className="text-xs font-black text-indigo-950 uppercase tracking-wider">
              ¿No tienes el archivo formateado?
            </h4>
            <p className="text-xs text-indigo-700">
              Descarga la plantilla con ejemplos válidos y las columnas reconocidas por el sistema.
            </p>
          </div>
          <UI.Btn
            type="button"
            size="sm"
            onClick={handleDownloadTemplate}
            variant="primary"
            icon={ArrowDownTrayIcon}
            disabled={downloadingTemplate}
          >
            Descargar .xlsx
          </UI.Btn>
        </div>

        {/* Instructions / Checklist */}
        {!result && (
          <UI.Box variant="bordered" className="!p-4 bg-slate-50/70">
            <UI.Flex justify="between" items="center" className="mb-3">
              <UI.Flex items="center" gap={2}>
                <ExclamationCircleIcon className="w-5 h-5 text-amber-500" />
                <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">
                  Estructura y Columnas Obligatorias
                </h4>
              </UI.Flex>
              {analysis && (
                <UI.Badge 
                  variant={analysis.isValid ? 'success' : 'danger'}
                  text={analysis.isValid ? '✓ Estructura Válida' : '⚠️ Columnas Faltantes'}
                />
              )}
            </UI.Flex>
            
            <UI.Grid cols={1} md={2} gap={2}>
              {getRequiredColumns().map((col) => {
                const normCol = col.toLowerCase().split('/')[0].trim().replace('código', 'codigo').replace('teléfono', 'telefono');
                const isPresent = analysis?.present?.some(p => p.toLowerCase().includes(normCol));
                const isMissing = analysis?.missing?.some(m => m.toLowerCase().includes(normCol));
                
                return (
                  <UI.Flex 
                    key={col} 
                    items="center"
                    gap={2}
                    className={`p-2.5 rounded-xl border text-xs font-bold ${
                      isPresent ? 'bg-emerald-50/80 border-emerald-200 text-emerald-800' :
                      isMissing ? 'bg-red-50/80 border-red-200 text-red-800' :
                      'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    {isPresent ? <CheckCircleIcon className="w-4 h-4 text-emerald-600 shrink-0" /> : 
                     isMissing ? <ExclamationCircleIcon className="w-4 h-4 text-red-600 shrink-0" /> : 
                     <div className="w-4 h-4 border-2 border-slate-300 rounded-full shrink-0" />}
                    <span className="font-mono uppercase">{col}</span>
                  </UI.Flex>
                );
              })}
            </UI.Grid>
            
            {analyzing && (
              <div className="mt-3">
                <UI.LoadingState text="Analizando estructura del archivo Excel..." />
              </div>
            )}
          </UI.Box>
        )}

        {/* File Dropzone */}
        {!result && (
          <UI.Box 
            variant="dashed"
            className={`
              relative p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all
              ${file ? (analysis?.isValid ? 'border-emerald-400 bg-emerald-50/30' : 'border-red-400 bg-red-50/30') : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50/50'}
            `}
          >
            <input 
              type="file" 
              accept=".xlsx" 
              onChange={handleFileChange}
              className="absolute inset-0 opacity-0 cursor-pointer z-10"
            />
            
            <div className={`w-16 h-16 rounded-3xl flex items-center justify-center mb-3 transition-transform ${
              file ? (analysis?.isValid ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white') : 'bg-indigo-50 text-indigo-600'
            }`}>
              <DocumentArrowUpIcon className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight">
                {file ? file.name : "Selecciona o arrastra tu archivo Excel"}
              </h4>
              <p className="text-xs text-slate-400 font-medium">
                {file ? `${(file.size / 1024).toFixed(2)} KB` : "Formato requerido: .xlsx"}
              </p>
            </div>
          </UI.Box>
        )}

        {/* 👁️ Previsualización de Datos Leídos */}
        {!result && analysis?.preview && analysis.preview.length > 0 && (
          <UI.AnimatedBox animation="slide">
            <UI.Box variant="bordered" className="!p-4 bg-white border-indigo-100 shadow-sm space-y-3">
              <UI.Flex justify="between" items="center">
                <UI.Flex items="center" gap={2}>
                  <TableCellsIcon className="w-5 h-5 text-indigo-600" />
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                    Vista Previa del Archivo
                  </h4>
                </UI.Flex>
                <UI.Badge 
                  variant="info" 
                  text={`📊 ${analysis.totalRows || analysis.preview.length} fila(s) detectadas`} 
                />
              </UI.Flex>

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
                    <tr>
                      <th className="p-2.5">
                        {type === 'ordenes' ? 'Servicio / Estudio' : type === 'clientes' ? 'Cliente' : type === 'medicos' ? 'Médico' : 'Paciente'}
                      </th>
                      <th className="p-2.5">
                        {type === 'ordenes' ? 'Paciente / Contacto' : type === 'clientes' ? 'RFC' : type === 'medicos' ? 'Especialidad' : 'Género'}
                      </th>
                      <th className="p-2.5">
                        {type === 'ordenes' ? 'Cliente / Tarifa' : type === 'clientes' ? 'Email' : type === 'medicos' ? 'Cédula' : 'F. Nacimiento'}
                      </th>
                      <th className="p-2.5">
                        {type === 'ordenes' ? 'Médico' : type === 'clientes' ? 'Teléfono' : 'Teléfono'}
                      </th>
                      <th className="p-2.5 text-right">
                        {type === 'ordenes' ? 'Precio & IVA' : type === 'clientes' ? 'Dirección' : 'Email'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {analysis.preview.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-2.5 font-bold text-slate-800">{row.col1}</td>
                        <td className="p-2.5">{row.col2}</td>
                        <td className="p-2.5">{row.col3}</td>
                        <td className="p-2.5">{row.col4}</td>
                        <td className="p-2.5 text-right font-mono font-bold text-indigo-700">{row.col5}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <UI.Flex justify="between" items="center" className="text-[11px] text-slate-500">
                <span>* Mostrando las primeras {analysis.preview.length} filas como muestra.</span>
                <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                  Listo para importar
                </span>
              </UI.Flex>
            </UI.Box>
          </UI.AnimatedBox>
        )}

        {/* Results View */}
        {result && (
          <UI.AnimatedBox animation="slide" className="space-y-4">
            <UI.Grid cols={2} gap={4}>
              <UI.Box variant="bordered" className="!p-5 bg-emerald-50 border-emerald-100 flex flex-col justify-between">
                <span className="text-xs font-black text-emerald-700 uppercase tracking-wider">Cargados con éxito</span>
                <span className="text-3xl font-black text-emerald-600 font-mono mt-1">{result.success}</span>
              </UI.Box>
              <UI.Box variant="bordered" className="!p-5 bg-red-50 border-red-100 flex flex-col justify-between">
                <span className="text-xs font-black text-red-700 uppercase tracking-wider">Errores / Rechazados</span>
                <span className="text-3xl font-black text-red-600 font-mono mt-1">{result.errors?.length || 0}</span>
              </UI.Box>
            </UI.Grid>

            {result.errors && result.errors.length > 0 && (
              <UI.Box variant="bordered" className="!p-4 bg-slate-50 space-y-3">
                <h5 className="text-xs font-black text-slate-700 uppercase tracking-wider">Detalle de Errores por Fila</h5>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {result.errors.map((err, idx) => (
                    <UI.Flex key={idx} items="center" gap={2} className="bg-white p-2.5 rounded-xl border border-slate-200 text-xs font-medium">
                      <UI.Badge variant="danger" text={`Fila ${err.row}`} />
                      <span className="text-slate-700">{err.error}</span>
                    </UI.Flex>
                  ))}
                </div>
              </UI.Box>
            )}
          </UI.AnimatedBox>
        )}
      </UI.Stack>
    </UI.ModalGeneral>
  );
}
