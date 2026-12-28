import React, { useState, useEffect, useRef } from 'react';
import { MicrophoneIcon, StopIcon, XMarkIcon, DocumentTextIcon, BeakerIcon, CurrencyDollarIcon, EyeIcon, BanknotesIcon, PhotoIcon } from '@heroicons/react/24/solid';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '@/api/axiosInstance';
import { UIClasses } from '@/styles/UIClasses';
import { UI } from '@/components/ui/UI';
import { hablarTextoNatural } from '@/utils/speechHelper';

export default function JarvisAssistant() {
  // 🤖 Consumo de Tokens centralizados del Sistema de Diseño (UIClasses.ts - Bloque 25: jarvis)
  const styles = UIClasses.jarvis;

  const navigate = useNavigate();
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  
  // Estado para el Modal Visor de Datos
  const [viewerData, setViewerData] = useState(null);
  
  const recognitionRef = useRef(null);
  const transcriptRef = useRef('');
  const synthRef = useRef(window.speechSynthesis);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const mediaStreamRef = useRef(null);
  const isListeningRef = useRef(false);
  const silenceTimerRef = useRef(null);

  const detenerYProcesar = () => {
    if (!isListeningRef.current) return;
    isListeningRef.current = false;
    setIsListening(false);
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);

    try { recognitionRef.current?.stop(); } catch(e){}

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try { mediaRecorderRef.current.stop(); } catch(e){}
    }
  };

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition && !recognitionRef.current) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'es-MX';

      rec.onresult = (event) => {
        let currentTranscript = '';
        for (let i = 0; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript;
        }
        setTranscript(currentTranscript);
        transcriptRef.current = currentTranscript;

        // Auto-detener después de 3 segundos de silencio tras terminar de hablar
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = setTimeout(() => {
          if (isListeningRef.current && transcriptRef.current.trim().length > 0) {
            detenerYProcesar();
          }
        }, 3000);
      };

      rec.onerror = (event) => {
        console.warn('SpeechRecognition aviso:', event.error);
        if (event.error === 'not-allowed') {
          isListeningRef.current = false;
          setIsListening(false);
        }
      };

      rec.onend = () => {
        // Si el navegador cortó la escucha por pausa pero el usuario aún no habla o sigue activo
        if (isListeningRef.current) {
          if (transcriptRef.current.trim().length > 0) {
            detenerYProcesar();
          } else {
            try { rec.start(); } catch(e){}
          }
        }
      };

      recognitionRef.current = rec;
    }
  }, []);

  const toggleListening = async () => {
    if (synthRef.current) {
      synthRef.current.resume();
    }

    if (isListeningRef.current) {
      detenerYProcesar();
    } else {
      setTranscript('');
      transcriptRef.current = '';
      setIsProcessing(false);
      audioChunksRef.current = [];
      isListeningRef.current = true;
      setIsListening(true);
      setIsOpen(true);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;

        let mimeType = 'audio/webm';
        if (!MediaRecorder.isTypeSupported('audio/webm')) {
          if (MediaRecorder.isTypeSupported('audio/mp4')) mimeType = 'audio/mp4';
          else if (MediaRecorder.isTypeSupported('audio/ogg')) mimeType = 'audio/ogg';
        }

        const mediaRecorder = new MediaRecorder(stream, { mimeType });
        mediaRecorderRef.current = mediaRecorder;

        mediaRecorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) {
            audioChunksRef.current.push(e.data);
          }
        };

        mediaRecorder.onstop = async () => {
          const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
          if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach(t => t.stop());
            mediaStreamRef.current = null;
          }

          const textoCaptado = transcriptRef.current;
          transcriptRef.current = '';

          if (textoCaptado.trim().length > 0) {
            enviarAudioOComando(textoCaptado, null, mimeType);
          } else if (audioBlob.size > 1000) {
            // Convertir audio a Base64 y enviar a Gemini
            const reader = new FileReader();
            reader.onloadend = () => {
              const base64Data = reader.result.split(',')[1];
              enviarAudioOComando(null, base64Data, mimeType);
            };
            reader.readAsDataURL(audioBlob);
          } else {
            console.warn("Audio demasiado corto");
          }
        };

        mediaRecorder.start(250);

        try {
          recognitionRef.current?.start();
        } catch(e){}
      } catch (err) {
        console.error("Error accediendo al micrófono:", err);
        isListeningRef.current = false;
        setIsListening(false);
      }
    }
  };

  const hablar = (texto) => {
    hablarTextoNatural(texto, { rate: 0.98, pitch: 1.0 });
  };

  const fileInputRef = useRef(null);

  const enviarAudioOComando = async (comandoDeTexto, audioBase64 = null, mimeType = 'audio/webm', imageBase64 = null, imageMimeType = 'image/jpeg') => {
    if (!comandoDeTexto && !audioBase64 && !imageBase64) return;
    
    if (imageBase64) {
      setMessages(prev => [...prev, { sender: 'user', text: '📸 Identificación / Documento enviado para auto-registro...' }]);
    } else if (comandoDeTexto) {
      setMessages(prev => [...prev, { sender: 'user', text: comandoDeTexto }]);
    } else {
      setMessages(prev => [...prev, { sender: 'user', text: '🎙️ Mensaje de voz enviado...' }]);
    }
    
    setTranscript('');
    setIsProcessing(true);

    try {
      const historialReciente = messages.slice(-6).map(m => ({ rol: m.sender, texto: m.text }));

      const response = await axiosInstance.post('/ia/comando', { 
        comando: comandoDeTexto || '',
        audioBase64: audioBase64 || null,
        mimeType: mimeType || 'audio/webm',
        imageBase64: imageBase64 || null,
        imageMimeType: imageMimeType || 'image/jpeg',
        historial: historialReciente
      });
      const data = response.data;

      // Si se envió audio y el backend lo transcribió, actualizar el mensaje del usuario con el texto real
      if (audioBase64 && data.comandoRecibido) {
        setMessages(prev => {
          const copia = [...prev];
          if (copia.length > 0 && copia[copia.length - 1].text.includes('🎙️')) {
            copia[copia.length - 1].text = data.comandoRecibido;
          }
          return copia;
        });
      }

      if (data.success && data.respuestaVoz) {
        setMessages(prev => [...prev, { 
          sender: 'jarvis', 
          text: data.respuestaVoz,
          acciones: data.intencion === 'MULTITAREA' && data.data?.acciones ? data.data.acciones : null
        }]);
        hablar(data.respuestaVoz);
        
        if (data.intencion === 'NAVEGACION' && data.data?.ruta) {
           navigate(data.data.ruta);
        } else if (data.intencion === 'MULTITAREA' && data.data?.ruta) {
           navigate(data.data.ruta);
        }
        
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
      hablar('Lo siento, hubo un problema al comunicarme con el servidor central.');
    } finally {
      setIsProcessing(false);
    }
  };

  const enviarComando = (comandoDeTexto) => {
    enviarAudioOComando(comandoDeTexto);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64ConPrefijo = event.target.result;
      const base64 = base64ConPrefijo.split(',')[1];
      enviarAudioOComando(null, null, null, base64, file.type || 'image/jpeg');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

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

  const renderItemCard = (item, tipo) => {
    switch (tipo) {
      case 'BUSCAR_RECETAS':
        return (
          <div key={item._id} className={styles.viewerCard}>
            <div className="flex items-center gap-4">
              <div className={styles.iconWrapperRecetas}><DocumentTextIcon className="w-6 h-6" /></div>
              <div>
                <p className={styles.viewerItemTitle}>Receta: {item.paciente?.nombre} {item.paciente?.apellidoPaterno}</p>
                <p className={styles.viewerItemMeta}>{new Date(item.fecha || item.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
            <UI.Btn onClick={() => abrirDocumento(`/recetas/${item._id}/pdf`)} variant="info" size="sm" icon={EyeIcon}>
              Ver PDF
            </UI.Btn>
          </div>
        );
      case 'BUSCAR_COTIZACIONES':
        return (
          <div key={item._id} className={styles.viewerCard}>
            <div className="flex items-center gap-4">
              <div className={styles.iconWrapperCotizaciones}><CurrencyDollarIcon className="w-6 h-6" /></div>
              <div>
                <p className={styles.viewerItemTitle}>Cotización: {item.folio || item._id.slice(-6).toUpperCase()}</p>
                <p className={styles.viewerItemMeta}>{item.cliente || 'Cliente General'} - ${item.total || 0}</p>
              </div>
            </div>
            <UI.Btn onClick={() => abrirDocumento(`/cotizaciones/vistaprevia/${item._id}`)} variant="info" size="sm" icon={EyeIcon}>
              Ver PDF
            </UI.Btn>
          </div>
        );
      case 'BUSCAR_LABORATORIO':
        return (
          <div key={item._id} className={styles.viewerCard}>
            <div className="flex items-center gap-4">
              <div className={styles.iconWrapperLaboratorio}><BeakerIcon className="w-6 h-6" /></div>
              <div>
                <p className={styles.viewerItemTitle}>Laboratorio: {item.paciente || 'N/A'}</p>
                <p className={styles.viewerItemMeta}>Orden: {item.folioOrden} | Estado: {item.estado}</p>
              </div>
            </div>
            <UI.Btn onClick={() => abrirDocumento(`/resultados/vistaprevia/${item._id}`)} variant="info" size="sm" icon={EyeIcon}>
              Ver PDF
            </UI.Btn>
          </div>
        );
      case 'BUSCAR_FACTURAS':
        return (
          <div key={item._id} className={styles.viewerCard}>
            <div className="flex items-center gap-4">
              <div className={styles.iconWrapperFacturas}><BanknotesIcon className="w-6 h-6" /></div>
              <div>
                <p className={styles.viewerItemTitle}>Factura: {item.serie}-{item.folio}</p>
                <p className={styles.viewerItemMeta}>{item.Nombre} - ${item.totalFactura || 0}</p>
              </div>
            </div>
            <UI.Btn onClick={() => abrirDocumento(`/facturas/vistaprevia/${item._id}?tipo=pdf`)} variant="info" size="sm" icon={EyeIcon}>
              Ver PDF
            </UI.Btn>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <>
    {/* Visor de Datos Modal (Glassmorphism) */}
    <UI.AnimatePresence>
      {viewerData && (
        <UI.AnimatedBox 
          animation="entrance"
          className={styles.viewerOverlay}
        >
          <UI.AnimatedBox 
            animation="modal"
            className={styles.viewerContainer}
          >
            <div className={styles.viewerHeader}>
              <div>
                <h2 className={styles.viewerTitle}>
                  <div className={styles.pulseDotCyan}></div>
                  Resultados de Búsqueda
                </h2>
                <p className={styles.viewerSubtitle}>{viewerData.items.length} documentos encontrados</p>
              </div>
              <UI.Btn onClick={() => setViewerData(null)} variant="secondary" size="sm" icon={XMarkIcon} />
            </div>
            
            <div className={styles.viewerContent}>
              {viewerData.items.map(item => renderItemCard(item, viewerData.tipo))}
            </div>
          </UI.AnimatedBox>
        </UI.AnimatedBox>
      )}
    </UI.AnimatePresence>

    <div className={styles.floatingContainer}>
      {/* Ventana de Chat Flotante */}
      <UI.AnimatePresence>
        {isOpen && (
          <UI.AnimatedBox
            animation="modal"
            className={styles.container + " w-80 h-96 mb-4"}
          >
            {/* Header del Chat */}
            <div className={styles.header}>
              <div className={styles.logoGroup}>
                <div className={styles.pulseDotCyan}></div>
                <h3 className={styles.title}>J.A.R.V.I.S. Core</h3>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-white transition-colors">
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Mensajes */}
            <div className={styles.chatBody}>
              {messages.length === 0 && !isListening && (
                <div className={styles.emptyStateChat}>
                  Presiona el micrófono y di un comando.<br/>
                  Ej: "Registra al paciente Hugo"
                </div>
              )}
              
              {messages.map((msg, idx) => (
                <div key={idx} className={msg.sender === 'user' ? styles.messageUser : styles.messageJarvis}>
                  <p>{msg.text}</p>
                  {msg.acciones && msg.acciones.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-cyan-500/20 space-y-1.5">
                      <p className="text-[10px] uppercase font-black tracking-widest text-cyan-400">Acciones Agénticas:</p>
                      {msg.acciones.map((acc, aIdx) => (
                        <div key={aIdx} className="bg-slate-900/60 p-1.5 rounded-lg border border-cyan-500/30 text-[11px] text-slate-200">
                          <span className="font-bold text-cyan-300">✓ {acc.herramienta}:</span>{' '}
                          <span className="text-slate-300">
                            {acc.resultado?.mensaje || acc.resultado?.error || (acc.resultado?.disponible ? 'Disponible en farmacia' : acc.resultado?.exito ? 'Cita confirmada' : acc.resultado?.enviado ? 'WhatsApp enviado' : 'Completado')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              
              {/* Indicador de escucha o procesamiento en vivo */}
              {(isListening || isProcessing) && (
                <div className={styles.messageJarvis + " border-cyan-500/30 bg-slate-900/90 shadow-md"}>
                  {isProcessing ? (
                    <div className="flex items-center gap-2 text-cyan-400">
                      <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                      <span className="font-bold">Procesando comando con IA...</span>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-[10px] uppercase font-black tracking-widest text-cyan-400">
                        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                        <span>Escuchando en vivo:</span>
                      </div>
                      <p className="italic text-slate-100 text-xs font-medium">
                        {transcript ? `"${transcript}"` : 'Habla ahora, el sistema te está escuchando...'}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Campo de Entrada por Texto (Fallback por si falla el reconocimiento por voz) */}
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                if (inputText.trim()) {
                  enviarComando(inputText);
                  setInputText('');
                }
              }}
              className={styles.inputForm}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2 mr-2 rounded-xl border bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20 transition-all cursor-pointer"
                title="Subir foto de INE / Credencial para Auto-Registro"
              >
                <PhotoIcon className="w-5 h-5" />
              </button>
              <input
                type="text"
                placeholder={isListening ? "Escuchando tu voz..." : "Escribe un comando..."}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className={styles.inputField}
              />
              <button
                type="button"
                onClick={toggleListening}
                className={`p-2 rounded-xl border transition-all cursor-pointer ${isListening ? 'bg-red-500/20 text-red-400 border-red-500 animate-pulse' : 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30 hover:bg-cyan-500/20'}`}
                title={isListening ? "Detener y enviar" : "Hablar con Jarvis"}
              >
                {isListening ? (
                  <StopIcon className="w-5 h-5" />
                ) : (
                  <MicrophoneIcon className="w-5 h-5" />
                )}
              </button>
              <UI.Btn
                type="submit"
                variant="primary"
                size="sm"
              >
                Enviar
              </UI.Btn>
            </form>
          </UI.AnimatedBox>
        )}
      </UI.AnimatePresence>

      {/* Subtítulo / Badge Flotante en Tiempo Real al presionar el orbe si la ventana está cerrada */}
      {isListening && !isOpen && (
        <div className="fixed bottom-28 right-8 z-[100] max-w-sm bg-slate-950/95 text-cyan-300 text-xs px-4 py-3 rounded-2xl border border-cyan-500/40 shadow-2xl backdrop-blur-md flex flex-col gap-1 animate-pulse">
          <div className="flex items-center gap-2 text-[10px] uppercase font-black text-cyan-400 tracking-wider">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
            <span>Escuchando tu voz:</span>
          </div>
          <p className="italic text-white font-medium break-words">
            {transcript ? `"${transcript}"` : 'Habla ahora...'}
          </p>
        </div>
      )}

      {/* Botón Flotante (Orbe) */}
      <button
        id="tour-jarvis-btn"
        onClick={toggleListening}
        className={styles.floatingButton}
      >
        {isListening ? (
          <StopIcon className="w-6 h-6 text-white animate-pulse" />
        ) : (
          <MicrophoneIcon className="w-6 h-6 text-cyan-400" />
        )}
        <span className={styles.floatingText}>{isListening ? 'Escuchando' : 'Jarvis IA'}</span>
      </button>
    </div>
    </>
  );
}
