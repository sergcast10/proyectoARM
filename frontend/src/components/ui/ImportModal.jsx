import { ArrowUpTrayIcon, DocumentArrowUpIcon, ExclamationCircleIcon } from '@heroicons/react/24/outline';
import { motion as Motion } from 'framer-motion';
import { useState } from 'react';
import { toast } from 'react-toastify';
import axiosInstance from '@/api/axiosInstance';
import { UIClasses } from '../../../src/styles/UIClasses';
import ModalGeneral from '@/functions/ModalGeneral';

export default function ImportModal({ isOpen, onClose, type = 'clientes', onImportSuccess }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);

  const handleFileChange = async (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (selectedFile.name.endsWith('.xlsx')) {
        setFile(selectedFile);
        setResult(null);
        setAnalysis(null);
        
        // Trigger automatic analysis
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
        toast.warning('El archivo tiene errores en las columnas');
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
    formData.append('type', type); // Backend supports both through type body

    try {
      const endpoint = type === 'clientes' ? '/import/clientes' : '/import/pacientes';
      const response = await axiosInstance.post(endpoint, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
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

  const getRequiredColumns = () => {
    if (type === 'clientes') {
      return ['Nombre', 'Email', 'Teléfono', 'RFC', 'Código Postal', 'Calle'];
    }
    return ['Nombre', 'Apellido', 'Género', 'Fecha Nacimiento'];
  };

  return (
    <ModalGeneral
      titulo={`📥 Importar ${type === 'clientes' ? 'Clientes' : 'Pacientes'}`}
      mostrar={isOpen}
      onClose={() => {
        setFile(null);
        setResult(null);
        setAnalysis(null);
        onClose();
      }}
    >
      <div className="space-y-6 py-2">
        {/* Instructions / Checklist */}
        {!result && (
          <div className={UIClasses.importModal.checkList}>
            <h4 className={UIClasses.text.sectionTitle + " text-slate-400 mb-4 flex items-center justify-between"}>
              <span className="flex items-center gap-2">
                <ExclamationCircleIcon className="w-4 h-4 text-amber-500" />
                Validación de Estructura
              </span>
              {analysis && (
                <span className={`px-2 py-0.5 rounded-full ${analysis.isValid ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                  {analysis.isValid ? '✓ Válido' : '⚠️ Inválido'}
                </span>
              )}
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {getRequiredColumns().map((col) => {
                const isPresent = analysis?.present?.includes(col.toLowerCase());
                const isMissing = analysis?.missing?.includes(col.toLowerCase());
                
                return (
                  <div 
                    key={col} 
                    className={`
                        ${UIClasses.importModal.checkItem}
                        ${isPresent ? UIClasses.importModal.checkItemValid : 
                          isMissing ? UIClasses.importModal.checkItemInvalid : 
                          UIClasses.importModal.checkItemNeutral}
                    `}
                  >
                    {isPresent ? <CheckCircleIcon className="w-4 h-4" /> : 
                     isMissing ? <ExclamationCircleIcon className="w-4 h-4" /> : 
                     <div className="w-4 h-4 border-2 border-slate-200 rounded-full" />}
                    <span className={UIClasses.text.monoTinyMuted + " font-bold uppercase"}>{col}</span>
                  </div>
                );
              })}
            </div>
            
            {analyzing && (
              <div className="mt-4 flex items-center gap-2 text-[10px] text-indigo-500 font-bold animate-pulse">
                <div className="w-3 h-3 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                ANALIZANDO ESTRUCTURA...
              </div>
            )}
          </div>
        )}

        {/* File Dropzone */}
        {!result && (
          <div 
            className={`
              ${UIClasses.importModal.dropzone}
              ${file ? (analysis?.isValid ? UIClasses.importModal.dropzoneValid : UIClasses.importModal.dropzoneInvalid) : UIClasses.importModal.dropzoneActive}
              flex flex-col items-center justify-center text-center
            `}
          >
            <input 
              type="file" 
              accept=".xlsx" 
              onChange={handleFileChange}
              className="absolute inset-0 opacity-0 cursor-pointer z-10"
            />
            
            <div className={`${UIClasses.importModal.iconWrapper} ${file ? (analysis?.isValid ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white') : 'bg-white text-slate-400 group-hover:text-indigo-500 group-hover:scale-110'}`}>
              <DocumentArrowUpIcon className="w-10 h-10" />
            </div>

            <div className="space-y-1">
              <p className="text-sm font-black text-slate-700 capitalize">
                {file ? file.name : "Selecciona tu archivo Excel"}
              </p>
              <p className="text-xs text-slate-400 font-medium tracking-tight">
                {file ? `${(file.size / 1024).toFixed(2)} KB` : "Arrastra o haz clic para subir"}
              </p>
            </div>
          </div>
        )}

        {/* Results View */}
        {result && (
          <Motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-4">
              <div className={`${UIClasses.importModal.resultCard} bg-emerald-50 border-emerald-100`}>
                <span className="text-emerald-500 font-black text-4xl">{result.success}</span>
                <span className={UIClasses.text.sectionTitle + " text-emerald-600"}>Cargados</span>
              </div>
              <div className={`${UIClasses.importModal.resultCard} bg-red-50 border-red-100`}>
                <span className="text-red-500 font-black text-4xl">{result.errors.length}</span>
                <span className={UIClasses.text.sectionTitle + " text-red-600"}>Errores</span>
              </div>
            </div>

            {result.errors.length > 0 && (
              <div className={UIClasses.importModal.errorList}>
                <h5 className={UIClasses.text.sectionTitle + " text-slate-400 mb-3"}>Fallos detectados</h5>
                <div className="space-y-2">
                  {result.errors.map((err, idx) => (
                    <div key={idx} className="flex gap-2 items-start text-[10px] text-slate-600 font-bold bg-white p-2.5 rounded-xl border border-slate-200/60 shadow-sm">
                      <span className="bg-red-500/10 text-red-600 px-2 py-0.5 rounded-md border border-red-100">Fila {err.row}</span>
                      <span className="flex-1 mt-0.5">{err.error}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Motion.div>
        )}

        {/* Footer Buttons */}
        <div className="flex gap-3 justify-end pt-5 border-t border-slate-50">
          <button 
            type="button" 
            onClick={() => {
              setFile(null);
              setResult(null);
              setAnalysis(null);
              onClose();
            }}
            className={UIClasses.buttons.secondary}
          >
            {result ? 'Finalizar' : 'Cancelar'}
          </button>
          
          {!result && (
            <Motion.button 
              type="button" 
              onClick={handleUpload}
              disabled={!file || uploading || analyzing || !analysis?.isValid}
              whileHover={(!file || uploading || analyzing || !analysis?.isValid) ? {} : { scale: 1.02 }}
              whileTap={(!file || uploading || analyzing || !analysis?.isValid) ? {} : { scale: 0.98 }}
              className={`
                px-8 py-3 rounded-[1.25rem] text-[10px] font-black uppercase tracking-[0.2em] shadow-lg transition-all flex items-center gap-2
                ${!file || uploading || analyzing || !analysis?.isValid ? 
                  'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none border border-slate-200' : 
                  'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-200/50'}
              `}
            >
              {uploading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Procesando...
                </>
              ) : (
                <>
                  <ArrowUpTrayIcon className={UIClasses.utils.iconSmall} />
                  Iniciar Importación
                </>
              )}
            </Motion.button>
          )}

          {result && (
            <button 
                onClick={() => { setFile(null); setResult(null); setAnalysis(null); }}
                className="bg-indigo-50 text-indigo-600 px-8 py-3 rounded-[1.25rem] text-[10px] font-black uppercase tracking-[0.2em] hover:bg-indigo-100 transition-all font-inter border border-indigo-100 shadow-sm shadow-indigo-100/50"
            >
                Nueva Carga
            </button>
          )}
        </div>
      </div>
    </ModalGeneral>
  );
}



