import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MicrophoneIcon, StopIcon, XMarkIcon, DocumentTextIcon, BeakerIcon, CurrencyDollarIcon, EyeIcon, BanknotesIcon } from '@heroicons/react/24/solid';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '@/api/axiosInstance';

export default function JarvisAssistant() {
  const navigate = useNavigate();
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  
  // Estado para el Modal Visor de Datos
  const [viewerData, setViewerData] = useState(null); // { tipo: 'BUSCAR_RECETAS', items: [] }
  
  const recognitionRef = useRef(null);
  const transcriptRef = useRef('');
  const synthRef = useRef(window.speechSynthesis);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition && !recognitionRef.current) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'es-MX';

      recognitionRef.current.onresult = (event) => {
        let currentTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript;
        }
        setTranscript(currentTranscript);
        transcriptRef.current = currentTranscript; // Guardamos en ref para acceso síncrono
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Error de reconocimiento de voz:', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
        // Autocompletar si se apaga solo (por pausa del usuario)
        if (transcriptRef.current.trim().length > 0) {
          enviarComando(transcriptRef.current);
          transcriptRef.current = '';
        }
      };
    }
  }, []); // Dependencias vacías para instanciar solo una vez

  const toggleListening = () => {
    // Truco para desbloquear el motor de voz en navegadores estrictos (Chrome/Safari)
    if (synthRef.current) {
      synthRef.current.resume();
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      // El envío se manejará en el evento onend de arriba automáticamente
    } else {
      setTranscript('');
      transcriptRef.current = '';
      setIsProcessing(false);
      recognitionRef.current?.start();
      setIsListening(true);
      setIsOpen(true);
    }
  };

  const hablar = (texto) => {
    if (synthRef.current) {
      // Cancelar cualquier audio previo que se haya quedado atascado
      synthRef.current.cancel();

      const utterance = new SpeechSynthesisUtterance(texto);
      utterance.lang = 'es-MX';
      utterance.rate = 1.05; // Velocidad cómoda
      utterance.pitch = 1.0;
      
      // Intentar buscar la voz de Google español si existe, para que suene mejor
      const voces = synthRef.current.getVoices();
      const vozGoogle = voces.find(v => v.name.includes('Google') && v.lang.includes('es'));
      if (vozGoogle) utterance.voice = vozGoogle;

      synthRef.current.speak(utterance);
    }
  };

  const enviarComando = async (comandoDeTexto) => {
    if (!comandoDeTexto.trim()) return;
    
    // Agregar el mensaje del usuario al chat
    setMessages(prev => [...prev, { sender: 'user', text: comandoDeTexto }]);
    setTranscript('');
    setIsProcessing(true);

    try {
      // Extraemos los últimos 6 mensajes para proveer contexto
      const historialReciente = messages.slice(-6).map(m => ({ rol: m.sender, texto: m.text }));

      const response = await axiosInstance.post('/ia/comando', { 
        comando: comandoDeTexto,
        historial: historialReciente
      });
      const data = response.data;

      if (data.success && data.respuestaVoz) {
        setMessages(prev => [...prev, { sender: 'jarvis', text: data.respuestaVoz }]);
        hablar(data.respuestaVoz);
        
        // Navegación Automática
        if (data.intencion === 'NAVEGACION' && data.data && data.data.ruta) {
           navigate(data.data.ruta);
        }
        
        // Modal de Datos
        if (data.data && Array.isArray(data.data) && data.data.length > 0 && data.intencion.startsWith('BUSCAR_')) {
           setViewerData({ tipo: data.intencion, items: data.data });
        }
      } else {
        throw new Error(data.error || 'Respuesta inválida del servidor');
      }
    } catch (error) {
      console.error('Error al enviar comando a Jarvis:', error);
      const errorReal = error.response?.data?.error || error.message;
      const errorMsg = `Hubo un problema de conexión: ${errorReal}`;
      setMessages(prev => [...prev, { sender: 'jarvis', text: errorMsg }]);
      hablar('Lo siento, hubo un problema de red al comunicarme con el servidor central.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Función para abrir PDFs descargando el Blob de forma autenticada
  const abrirDocumento = async (url) => {
    try {
      const response = await axiosInstance.get(url, { responseType: 'blob' });
      const fileUrl = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      window.open(fileUrl, '_blank');
    } catch (error) {
      console.error('Error al abrir documento:', error);
      hablar('Lo siento, ocurrió un error al intentar abrir el documento de forma segura.');
    }
  };

  // Helper para renderizar los items del modal dependiendo de lo que buscó
  const renderItemCard = (item, tipo) => {
    switch (tipo) {
      case 'BUSCAR_RECETAS':
        return (
          <div key={item._id} className="bg-white/5 border border-white/10 p-4 rounded-2xl flex justify-between items-center hover:bg-white/10 transition-colors">
            <div className="flex items-center gap-4">
              <div className="bg-emerald-500/20 text-emerald-400 p-3 rounded-xl"><DocumentTextIcon className="w-6 h-6" /></div>
              <div>
                <p className="text-white font-bold text-sm">Receta: {item.paciente?.nombre} {item.paciente?.apellidoPaterno}</p>
                <p className="text-slate-400 text-xs">{new Date(item.fecha || item.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
            <button onClick={() => abrirDocumento(`/recetas/${item._id}/pdf`)} className="bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500 hover:text-white px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2">
              <EyeIcon className="w-4 h-4"/> Ver PDF
            </button>
          </div>
        );
      case 'BUSCAR_COTIZACIONES':
        return (
          <div key={item._id} className="bg-white/5 border border-white/10 p-4 rounded-2xl flex justify-between items-center hover:bg-white/10 transition-colors">
            <div className="flex items-center gap-4">
              <div className="bg-amber-500/20 text-amber-400 p-3 rounded-xl"><CurrencyDollarIcon className="w-6 h-6" /></div>
              <div>
                <p className="text-white font-bold text-sm">Cotización: {item.folio || item._id.slice(-6).toUpperCase()}</p>
                <p className="text-slate-400 text-xs">{item.cliente || 'Cliente General'} - ${item.total || 0}</p>
              </div>
            </div>
            <button onClick={() => abrirDocumento(`/cotizaciones/vistaprevia/${item._id}`)} className="bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500 hover:text-white px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2">
              <EyeIcon className="w-4 h-4"/> Ver PDF
            </button>
          </div>
        );
      case 'BUSCAR_LABORATORIO':
        return (
          <div key={item._id} className="bg-white/5 border border-white/10 p-4 rounded-2xl flex justify-between items-center hover:bg-white/10 transition-colors">
            <div className="flex items-center gap-4">
              <div className="bg-rose-500/20 text-rose-400 p-3 rounded-xl"><BeakerIcon className="w-6 h-6" /></div>
              <div>
                <p className="text-white font-bold text-sm">Laboratorio: {item.paciente || 'N/A'}</p>
                <p className="text-slate-400 text-xs">Orden: {item.folioOrden} | Estado: {item.estado}</p>
              </div>
            </div>
            <button onClick={() => abrirDocumento(`/resultados/vistaprevia/${item._id}`)} className="bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500 hover:text-white px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2">
              <EyeIcon className="w-4 h-4"/> Ver PDF
            </button>
          </div>
        );
      case 'BUSCAR_FACTURAS':
        return (
          <div key={item._id} className="bg-white/5 border border-white/10 p-4 rounded-2xl flex justify-between items-center hover:bg-white/10 transition-colors">
            <div className="flex items-center gap-4">
              <div className="bg-blue-500/20 text-blue-400 p-3 rounded-xl"><BanknotesIcon className="w-6 h-6" /></div>
              <div>
                <p className="text-white font-bold text-sm">Factura: {item.serie}-{item.folio}</p>
                <p className="text-slate-400 text-xs">{item.Nombre} - ${item.totalFactura || 0}</p>
              </div>
            </div>
            <button onClick={() => abrirDocumento(`/facturas/vistaprevia/${item._id}?tipo=pdf`)} className="bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500 hover:text-white px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2">
              <EyeIcon className="w-4 h-4"/> Ver PDF
            </button>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <>
    {/* Visor de Datos Modal (Glassmorphism) */}
    <AnimatePresence>
      {viewerData && (
        <motion.div 
          initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
          animate={{ opacity: 1, backdropFilter: "blur(10px)" }}
          exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
          className="fixed inset-0 z-[110] bg-slate-900/60 flex items-center justify-center p-4"
        >
          <motion.div 
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 20 }}
            className="bg-slate-900/90 border border-white/10 shadow-2xl rounded-3xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden"
          >
            <div className="p-6 border-b border-white/10 flex justify-between items-center bg-gradient-to-r from-cyan-900/20 to-transparent">
              <div>
                <h2 className="text-xl font-black text-white uppercase tracking-wider flex items-center gap-3">
                  <div className="w-3 h-3 bg-cyan-400 rounded-full animate-pulse shadow-[0_0_10px_rgba(34,211,238,0.8)]"></div>
                  Resultados de Búsqueda
                </h2>
                <p className="text-cyan-400 text-xs mt-1">{viewerData.items.length} documentos encontrados</p>
              </div>
              <button onClick={() => setViewerData(null)} className="p-2 bg-white/5 hover:bg-red-500 hover:text-white text-slate-400 rounded-full transition-all">
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-4 custom-scrollbar">
              {viewerData.items.map(item => renderItemCard(item, viewerData.tipo))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>

    <div className="fixed bottom-6 right-6 z-[100] flex flex-col items-end">
      
      {/* Ventana de Chat Flotante */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="bg-slate-900 w-80 h-96 rounded-3xl shadow-2xl mb-4 border border-slate-700 overflow-hidden flex flex-col"
          >
            {/* Header del Chat */}
            <div className="bg-slate-800 p-4 flex justify-between items-center border-b border-slate-700">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 bg-cyan-400 rounded-full animate-pulse shadow-[0_0_10px_rgba(34,211,238,0.8)]"></div>
                <h3 className="text-white font-black uppercase tracking-widest text-xs">J.A.R.V.I.S. Core</h3>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-white transition-colors">
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Mensajes */}
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 custom-scrollbar">
              {messages.length === 0 && !isListening && (
                <div className="text-center text-slate-500 text-xs mt-10">
                  Presiona el micrófono y di un comando.<br/>
                  Ej: "Registra al paciente Hugo"
                </div>
              )}
              
              {messages.map((msg, idx) => (
                <div key={idx} className={`max-w-[85%] rounded-2xl p-3 text-sm ${
                  msg.sender === 'user' 
                    ? 'bg-indigo-600 text-white self-end rounded-br-none' 
                    : 'bg-slate-800 text-cyan-50 self-start rounded-bl-none border border-slate-700'
                }`}>
                  {msg.text}
                </div>
              ))}
              
              {/* Indicador de escucha o procesamiento en vivo */}
              {(isListening || isProcessing) && (
                <div className="text-slate-400 text-xs self-start bg-slate-800 p-3 rounded-2xl rounded-bl-none border border-slate-700">
                  {isProcessing ? 'Procesando datos...' : 
                    <span className="italic">{transcript || 'Escuchando...'}</span>
                  }
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Botón Flotante (Orbe) */}
      <button
        onClick={toggleListening}
        className={`w-16 h-16 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 ${
          isListening 
            ? 'bg-red-500 shadow-red-500/50 scale-110' 
            : 'bg-slate-900 shadow-cyan-500/30 hover:scale-105 border-2 border-cyan-500/50'
        }`}
      >
        {isListening ? (
          <StopIcon className="w-8 h-8 text-white animate-pulse" />
        ) : (
          <MicrophoneIcon className="w-8 h-8 text-cyan-400" />
        )}
      </button>
    </div>
    </>
  );
}
