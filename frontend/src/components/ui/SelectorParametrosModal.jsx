import React, { useState, useEffect } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { BeakerIcon, CheckIcon, ArrowsRightLeftIcon, ShareIcon } from '@heroicons/react/24/outline';
import { UIClasses } from '../../styles/UIClasses';
import { extraerDatosMaquina, importarParametrosReporte } from '../../api/maquina';
import { toast } from 'react-toastify';

export default function SelectorParametrosModal({ isOpen, onClose, idReporte, tipo = 'hematologia' }) {
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [dataExtraida, setDataExtraida] = useState(null);
  const [seleccionados, setSeleccionados] = useState([]);

  // Cargar datos de la máquina al abrir
  useEffect(() => {
    if (isOpen) {
      cargarDatos();
    } else {
      setDataExtraida(null);
      setSeleccionados([]);
    }
  }, [isOpen]);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const res = await extraerDatosMaquina(tipo);
      setDataExtraida(res.data.data);
      // Por defecto seleccionar todos los que tengan mapeo
      const todos = res.data.data.parametrosExtraidos.map(p => p.code);
      setSeleccionados(todos);
    } catch (error) {
      toast.error("Error al conectar con la máquina");
    } finally {
      setLoading(false);
    }
  };

  const toggleSeleccion = (code) => {
    if (seleccionados.includes(code)) {
      setSeleccionados(seleccionados.filter(s => s !== code));
    } else {
      setSeleccionados([...seleccionados, code]);
    }
  };

  const handleImportar = async () => {
    if (seleccionados.length === 0) return toast.warning("Selecciona al menos un parámetro");
    
    setSending(true);
    try {
      const paramsAenviar = dataExtraida.parametrosExtraidos.filter(p => seleccionados.includes(p.code));
      await importarParametrosReporte(idReporte, paramsAenviar);
      toast.success("¡Datos integrados al reporte médico!");
      onClose();
    } catch (error) {
      toast.error("Error al importar datos");
    } finally {
      setSending(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose}></div>
      
      <Motion.div 
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="relative w-full max-w-2xl bg-white rounded-[2.5rem] shadow-2xl shadow-indigo-200/50 overflow-hidden border border-slate-100 flex flex-col max-h-[85vh]"
      >
        {/* Header con gradiente sutil */}
        <div className="p-8 bg-gradient-to-br from-slate-50 to-white border-b border-slate-100 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
            <BeakerIcon className="w-24 h-24 text-indigo-600" />
          </div>
          
          <div className="flex items-center gap-4">
            <div className="bg-indigo-600 p-3 rounded-2xl text-white shadow-lg shadow-indigo-100">
              <ArrowsRightLeftIcon className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2 uppercase">
                Extracción LIS
                <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-black animate-pulse">EN LÍNEA</span>
              </h2>
              <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">Conectado a Analizador {tipo.toUpperCase()}</p>
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-4">
              <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-indigo-600 font-black text-xs uppercase animate-pulse">Solicitando trama de datos...</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">ID Máquina</span>
                  <p className="font-mono text-xs font-bold text-slate-700 mt-1">{dataExtraida?.metadata.idMaquina}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Protocolo</span>
                  <p className="font-mono text-xs font-bold text-slate-700 mt-1">{dataExtraida?.metadata.protocolo}</p>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-black text-slate-800 uppercase tracking-tight text-sm px-1">Seleccionar parámetros para extraer:</h3>
                
                <div className="grid grid-cols-1 gap-2">
                  {dataExtraida?.parametrosExtraidos.map((param) => {
                    const isSelected = seleccionados.includes(param.code);
                    return (
                      <button
                        key={param.code}
                        onClick={() => toggleSeleccion(param.code)}
                        className={`group flex items-center justify-between p-4 rounded-2xl border transition-all ${
                          isSelected 
                            ? 'bg-indigo-50 border-indigo-200 shadow-sm' 
                            : 'bg-white border-slate-100 hover:border-indigo-100'
                        }`}
                      >
                        <div className="flex items-center gap-4 flex-1">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                             isSelected ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'bg-slate-100 text-slate-400'
                          }`}>
                            {isSelected ? <CheckIcon className="w-5 h-5 shadow-sm" /> : <span className="text-[10px] font-black uppercase tracking-tighter">{param.code}</span>}
                          </div>
                          <div className="text-left flex-1">
                            <p className={`text-sm font-black transition-colors ${isSelected ? 'text-indigo-900' : 'text-slate-700'}`}>
                              {param.name}
                            </p>
                            <div className="flex items-center gap-2">
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{param.unit}</p>
                                {param.ref && <p className="text-[9px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 font-mono">Ref: {param.ref}</p>}
                            </div>
                          </div>
                        </div>
                        
                        <div className="text-right flex flex-col items-end gap-1">
                          <div className="flex items-center gap-2">
                            {param.esAnormal && (
                              <span className="text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-black animate-pulse">! FUERA DE RANGO</span>
                            )}
                            <span className={`text-lg font-black font-mono transition-colors ${isSelected ? (param.esAnormal ? 'text-red-600' : 'text-indigo-600') : 'text-slate-400'}`}>
                                {param.value}
                            </span>
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-8 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Seleccionados</span>
            <span className="text-lg font-black text-slate-800">{seleccionados.length} / {dataExtraida?.parametrosExtraidos.length}</span>
          </div>
          
          <div className="flex gap-3">
            <button 
              onClick={onClose}
              className="px-6 py-3 text-slate-500 font-bold text-sm uppercase tracking-widest hover:text-slate-700"
            >
              Cancelar
            </button>
            <Motion.button
              disabled={sending || seleccionados.length === 0}
              onClick={handleImportar}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center gap-2 bg-indigo-600 text-white px-8 py-3 rounded-2xl font-black text-sm uppercase tracking-widest shadow-lg shadow-indigo-100 hover:bg-indigo-700 disabled:opacity-50 transition-all"
            >
              {sending ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <ShareIcon className="w-5 h-5" />
                  IMPORTAR AL REPORTE
                </>
              )}
            </Motion.button>
          </div>
        </div>
      </Motion.div>
    </div>
  );
}
