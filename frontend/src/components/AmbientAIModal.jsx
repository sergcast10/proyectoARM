import React, { useEffect, useState, useRef } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { MicrophoneIcon, SpeakerWaveIcon, CheckCircleIcon, XMarkIcon, SparklesIcon } from '@heroicons/react/24/outline';
import { procesarAudioAmbientalIA } from '../api/recetas';
import { toast } from 'react-toastify';
import { ModalShell } from './ui/ModalShell';

export default function AmbientAIModal({ isOpen, onClose, onConfirm, paciente }) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState(null);
  
  const synthRef = useRef(window.speechSynthesis);
  const recognitionRef = useRef(null);
  const transcriptRef = useRef('');
  const isListeningRef = useRef(false);

  // Limpiar estado al cerrar o abrir
  useEffect(() => {
    if (!isOpen) {
      setTranscript('');
      transcriptRef.current = '';
      setAiResponse(null);
      setIsListening(false);
      isListeningRef.current = false;
      try { recognitionRef.current?.stop(); } catch(e){}
      synthRef.current?.cancel(); // Cortar voz si se cierra
    }
  }, [isOpen]);

  // Inicializar Speech Recognition
  useEffect(() => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRec) {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'es-MX';

      rec.onresult = (event) => {
        let current = '';
        for (let i = 0; i < event.results.length; i++) {
          current += event.results[i][0].transcript;
        }
        transcriptRef.current = current;
        setTranscript(current);
      };

      rec.onerror = (event) => {
        console.warn("Speech recognition error:", event.error);
        if (event.error === 'no-speech' || event.error === 'network') {
           try { recognitionRef.current.stop(); } catch(e){}
        }
      };

      rec.onend = () => {
         // Si el navegador cortó la escucha de repente (por silencio o error)
         if (isListeningRef.current) {
            isListeningRef.current = false;
            setIsListening(false);
            
            // Auto-enviar si se grabó algo antes del corte
            const capturedText = transcriptRef.current;
            if (capturedText.length > 5) {
               toast.info("Grabación auto-pausada. Analizando texto capturado...", { autoClose: 2000 });
               enviarTextoALaIA(capturedText);
            } else {
               toast.warning("El micrófono se cortó por falta de sonido.");
            }
         }
      };

      recognitionRef.current = rec;
    }
  }, []);

  const handleToggleListening = () => {
    if (!recognitionRef.current) return toast.error("Tu navegador no soporta dictado de voz interactivo.");

    if (isListeningRef.current) {
      // Parada manual
      isListeningRef.current = false;
      setIsListening(false);
      recognitionRef.current.stop(); // Esto disparará onend de todas formas, pero isListeningRef ya es false
      
      const finalTranscript = transcriptRef.current;
      if (finalTranscript.length > 5) {
        enviarTextoALaIA(finalTranscript);
      }
    } else {
      // Iniciar grabación
      setTranscript('');
      transcriptRef.current = '';
      setAiResponse(null);
      isListeningRef.current = true;
      setIsListening(true);
      
      try {
        recognitionRef.current.start();
        toast.info("🎙️ Escuchando tu consulta médica...");
      } catch (err) {
        console.error(err);
      }
    }
  };

  const enviarTextoALaIA = async (texto) => {
    setLoading(true);
    try {
      const res = await procesarAudioAmbientalIA(texto, paciente?._id);
      const data = res.data?.data;
      const fallbackFlag = res.data?.isFallback;
      
      if (data) {
        setAiResponse({ ...data, isFallback: fallbackFlag });
        reproducirVozIA(data.respuestaVoz);
        if (fallbackFlag) {
          toast.warning("Modo de contingencia activo");
        }
      }
    } catch (error) {
      toast.error("Error al conectarse con el Asistente IA.");
    } finally {
      setLoading(false);
    }
  };

  const reproducirVozIA = (texto) => {
    if (!texto) return;
    synthRef.current.cancel(); // detener cualquier voz anterior
    
    const utterance = new SpeechSynthesisUtterance(texto);
    utterance.lang = 'es-MX'; // Priorizar latino
    utterance.pitch = 1.05;
    utterance.rate = 1.0;

    // Buscar una voz nativa de google si es posible en Chrome
    const voices = synthRef.current.getVoices();
    const googleVoice = voices.find(v => v.name.includes('Google español') || v.name.includes('Google US Spanish') || v.lang.includes('es-MX'));
    if (googleVoice) {
      utterance.voice = googleVoice;
    }

    synthRef.current.speak(utterance);
  };

  const confirmarSeleccion = (seleccionados, diagnosticoElegido) => {
    synthRef.current?.cancel();
    onConfirm(seleccionados, diagnosticoElegido);
    onClose();
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={() => { synthRef.current?.cancel(); onClose(); }}
      title="Asistente de Voz IA"
      subtitle="Co-Piloto Clínico interactivo Gemini"
      icon={() => <SparklesIcon className="w-6 h-6 text-indigo-500" />}
      maxWidth="max-w-5xl"
    >
      <div className="flex flex-col space-y-8 p-4">
        
        {/* Banner de Seguridad - Historial del Paciente */}
        {paciente && (paciente.alergias || paciente.avisosMedicos) && (
          <Motion.div 
             initial={{ opacity: 0, y: -20 }}
             animate={{ opacity: 1, y: 0 }}
             className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center gap-4 text-red-700 shadow-sm"
          >
             <div className="bg-red-100 p-2 rounded-full hidden sm:block">
               <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                 <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
               </svg>
             </div>
             <div>
               <h4 className="font-black text-[11px] uppercase tracking-widest mb-1">Escudo Clínico Activo - Expediente de {paciente.nombre}</h4>
               {paciente.alergias && <p className="text-xs font-medium"><span className="font-bold">Alergias Registradas:</span> {paciente.alergias}</p>}
               {paciente.avisosMedicos && <p className="text-xs font-medium"><span className="font-bold">Avisos Médicos:</span> {paciente.avisosMedicos}</p>}
               <p className="text-[10px] mt-2 opacity-80 italic">La IA de Gemini contrastará tu dictado contra estos riesgos letales.</p>
             </div>
          </Motion.div>
        )}

        {/* Zona del Micrófono */}
        {!aiResponse && (
          <div className="flex flex-col items-center justify-center p-12 bg-slate-50 rounded-[3rem] border border-slate-100 min-h-[300px]">
            <Motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleToggleListening}
              disabled={loading}
              className={`w-32 h-32 rounded-full flex items-center justify-center shadow-2xl transition-colors ${
                isListening ? 'bg-red-500 text-white shadow-red-500/40 animate-pulse' : 
                loading ? 'bg-indigo-500 text-white shadow-indigo-500/40 opacity-70' :
                'bg-white text-slate-800 border-4 border-slate-100 hover:border-indigo-100 hover:shadow-indigo-500/20'
              }`}
            >
              {loading ? (
                <div className="w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75v3m0 0a2.25 2.25 0 0 0 2.25-2.25V5.25a2.25 2.25 0 0 0-4.5 0v11.25M7.5 14.25v2.25A4.5 4.5 0 0 0 12 21a4.5 4.5 0 0 0 4.5-4.5v-2.25" />
                </svg>
              )}
            </Motion.button>
            <p className="mt-8 font-black uppercase tracking-widest text-sm text-slate-500">
              {loading ? 'Analizando Audio...' : 
               isListening ? 'Escuchando tu diagnóstico...' : 
               'Presiona para hablar con IA'}
            </p>

            {(transcript || isListening) && (
              <div className="mt-6 w-full max-w-2xl bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center italic text-slate-600 font-medium">
                "{transcript || '...'}"
              </div>
            )}
          </div>
        )}

        {/* Zona de Resultados y Comparativa */}
        {aiResponse && (
          <div className="flex flex-col space-y-6">
            
            {/* Banner de Advertencia: Modo de Contingencia (Solo si es fallback) */}
            {aiResponse.isFallback && (
              <Motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="bg-amber-50 border-2 border-amber-200 rounded-3xl p-5 flex items-center gap-5 shadow-lg shadow-amber-100/50"
              >
                <div className="bg-amber-500 text-white p-2 rounded-2xl shrink-0 shadow-lg shadow-amber-200">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h4 className="text-amber-900 font-black uppercase tracking-widest text-[11px] mb-1">Modo de Contingencia Activa</h4>
                  <p className="text-amber-800 text-xs font-medium leading-relaxed">
                    La IA de Google ha excedido su cuota o no está disponible en este momento. Hemos generado una respuesta segura basada en algoritmos de respaldo locales.
                  </p>
                </div>
              </Motion.div>
            )}

            {/* Reproducción de la voz de IA */}
            <div className="flex items-center gap-4 bg-indigo-600 p-6 rounded-3xl text-white shadow-xl shadow-indigo-200">
              <div className="shrink-0 bg-white/20 p-3 rounded-full animate-bounce">
                <SpeakerWaveIcon className="w-8 h-8" />
              </div>
              <div>
                <span className="block text-[10px] font-black uppercase tracking-widest opacity-70 mb-1">Respuesta de Co-Piloto:</span>
                <p className="font-medium">"{aiResponse.respuestaVoz}"</p>
              </div>
            </div>

            {/* Comparación y Optimización */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              
              {/* Opción A: Original */}
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 flex flex-col h-full">
                <h3 className="font-black text-slate-800 uppercase tracking-widest text-xs mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                  Lo que tú dictaste
                </h3>
                <div className="flex-1 space-y-4">
                  <div className="bg-white p-4 rounded-xl text-xs font-medium text-slate-600 border border-slate-100">
                    <span className="block text-[9px] font-black uppercase text-slate-400 mb-1">Historial Captado</span>
                    {aiResponse.datosExtraidos?.historialClinico}
                  </div>
                  <div className="space-y-2">
                     <span className="block text-[9px] font-black uppercase text-slate-400">Prescripciones</span>
                     {aiResponse.datosExtraidos?.prescripciones?.length > 0 ? (
                       aiResponse.datosExtraidos.prescripciones.map((p, i) => (
                         <div key={i} className="bg-white p-3 rounded-lg border border-slate-100 text-xs flex justify-between">
                           <span className="font-bold text-slate-700">{p.nombre}</span>
                           <span className="text-slate-500">{p.dosis} / {p.frecuencia}</span>
                         </div>
                       ))
                     ) : (
                       <div className="bg-slate-100/50 p-4 rounded-xl border border-dashed border-slate-200 text-[10px] text-slate-400 text-center font-bold">
                         No se detectaron medicamentos específicos en esta versión.
                       </div>
                     )}
                  </div>
                </div>
                <button 
                  onClick={() => confirmarSeleccion(aiResponse.datosExtraidos?.prescripciones, aiResponse.datosExtraidos?.historialClinico)}
                  className="mt-6 w-full py-4 bg-slate-200 text-slate-700 font-black text-[11px] uppercase tracking-widest rounded-xl hover:bg-slate-300 transition-colors"
                >
                  Usar Versión Literal
                </button>
              </div>

              {/* Opción B: Mejorada IA + Optimizaciones */}
              <div className="space-y-6 h-full flex flex-col">
                <div className="bg-gradient-to-b from-indigo-50 to-white border-2 border-indigo-200 rounded-3xl p-6 flex-1 flex flex-col relative overflow-hidden shadow-xl shadow-indigo-100">
                  <div className="absolute top-0 right-0 bg-indigo-500 text-white text-[9px] font-black uppercase tracking-widest px-4 py-1 rounded-bl-xl">Recomendado</div>
                  <h3 className="font-black text-indigo-900 uppercase tracking-widest text-xs mb-4 flex items-center gap-2">
                    <SparklesIcon className="w-5 h-5 text-indigo-500" />
                    Sugerencia IA
                  </h3>
                  <div className="flex-1 space-y-4">
                    <div className="bg-white/80 p-4 rounded-xl text-xs font-medium text-indigo-900 border border-indigo-100 shadow-sm">
                      <span className="block text-[9px] font-black uppercase text-indigo-400 mb-1">Diagnóstico Mejorado</span>
                      {aiResponse.datosMejorados?.historialClinico}
                    </div>
                    <div className="space-y-2">
                      <span className="block text-[9px] font-black uppercase text-indigo-400">Pauta Sugerida</span>
                      {aiResponse.datosMejorados?.prescripciones?.length > 0 ? (
                        aiResponse.datosMejorados.prescripciones.map((p, i) => (
                          <div key={i} className="bg-white p-3 rounded-lg border border-indigo-100 text-xs flex justify-between shadow-sm">
                            <span className="font-bold text-indigo-700">{p.nombre}</span>
                            <span className="text-indigo-500">{p.dosis} / {p.frecuencia}</span>
                          </div>
                        ))
                      ) : (
                        <div className="bg-indigo-50/50 p-4 rounded-xl border border-dashed border-indigo-100 text-[10px] text-indigo-400 text-center font-bold">
                          No se identificaron fármacos sugeridos. Revisar dictado manual.
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {/* Bloque de Optimización Farmacológica */}
                  {aiResponse.optimizacionFarmacologica?.length > 0 && (
                    <div className="mt-6 pt-6 border-t border-indigo-100 space-y-3">
                       <span className="block text-[10px] font-black uppercase text-indigo-500 tracking-tighter">Consejos de Optimización</span>
                       {aiResponse.optimizacionFarmacologica.map((opt, i) => (
                         <Motion.div 
                            key={i} 
                            initial={{ x: 20, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            transition={{ delay: i * 0.1 }}
                            className="bg-white p-3 rounded-xl border-l-4 border-l-amber-400 border border-slate-100 shadow-sm flex flex-col gap-1"
                         >
                            <div className="flex justify-between items-start">
                               <div className="flex flex-col">
                                 <span className="text-[10px] font-black text-amber-600 uppercase italic">{opt.tipo === 'clinica' ? '✨ Mejor Opción' : '💰 Ahorro Sugerido'}</span>
                                 <p className="text-[11px] font-semibold text-slate-800">
                                   Cambiar <span className="line-through opacity-50">{opt.original}</span> por <span className="text-indigo-600 underline">{opt.sugerida}</span>
                                 </p>
                               </div>
                               <button 
                                 onClick={() => {
                                   const nuevasPrescripciones = aiResponse.datosMejorados.prescripciones.map(p => {
                                      if (p.nombre.toLowerCase().includes(opt.original.toLowerCase())) {
                                        return { ...p, nombre: opt.sugerida };
                                      }
                                      return p;
                                   });
                                   setAiResponse({
                                      ...aiResponse,
                                      datosMejorados: { ...aiResponse.datosMejorados, prescripciones: nuevasPrescripciones },
                                      optimizacionFarmacologica: aiResponse.optimizacionFarmacologica.filter((_, idx) => idx !== i)
                                   });
                                   toast.success(`Medicamento actualizado a ${opt.sugerida}`);
                                 }}
                                 className="p-1 px-3 bg-indigo-50 text-indigo-600 rounded-lg font-black text-[9px] uppercase hover:bg-indigo-600 hover:text-white transition-all"
                               >
                                 Aplicar
                               </button>
                            </div>
                            <p className="text-[10px] text-slate-500 italic">"{opt.razon}"</p>
                         </Motion.div>
                       ))}
                    </div>
                  )}

                  <button 
                    onClick={() => confirmarSeleccion(aiResponse.datosMejorados?.prescripciones, aiResponse.datosMejorados?.historialClinico)}
                    className="mt-6 w-full py-4 bg-indigo-600 text-white font-black text-[11px] uppercase tracking-widest rounded-xl hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all flex items-center justify-center gap-2"
                  >
                    <CheckCircleIcon className="w-5 h-5" />
                    Aceptar Sugerencia IA
                  </button>
                </div>
              </div>
            </div>

            <button 
              onClick={() => { setAiResponse(null); setTranscript(''); }}
              className="mx-auto text-xs font-bold text-slate-400 hover:text-slate-600 underline underline-offset-4"
            >
              Cerrar y grabar nuevo audio
            </button>
          </div>
        )}

      </div>
    </ModalShell>
  );
}
