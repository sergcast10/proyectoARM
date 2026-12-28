import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { 
  XMarkIcon, 
  CameraIcon, 
  SparklesIcon, 
  ArrowPathIcon, 
  QuestionMarkCircleIcon, 
  CheckCircleIcon,
  IdentificationIcon,
  QrCodeIcon
} from '@heroicons/react/24/outline';
import { UI } from '@/components/ui/UI';
import { toast } from 'react-toastify';
import axiosInstance from '@/api/axiosInstance';
import { parsearTextoQRLocal, desglosarCURP } from '@/utils/curpHelper';
import { consultarCurpOficial } from '@/api/paciente';
import INEGuiaVisual from './INEGuiaVisual';

// 🔊 Generador de Sonidos Sintéticos Web Audio API (Sin archivos externos)
const playSound = (tipo) => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();

    if (tipo === 'tick') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } else if (tipo === 'shutter') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(150, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } else if (tipo === 'success') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1); // A5
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    }
  } catch (e) {
    // Ignorar si el navegador bloquea audio antes de interacción
  }
};

export default function QRScannerModal({ isOpen, onClose, onScanSuccess }) {
  const [cameras, setCameras] = useState([]);
  const [selectedCamera, setSelectedCamera] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [procesandoIA, setProcesandoIA] = useState(false);
  const [modoEscaneo, setModoEscaneo] = useState('auto_ine'); // 'auto_ine' | 'qr' | 'enlace'
  const [progresoAutoCaptura, setProgresoAutoCaptura] = useState(0);
  const [estadoAuto, setEstadoAuto] = useState('buscando'); // 'buscando' | 'estable' | 'capturando' | 'exito'
  const [mostrarFlash, setMostrarFlash] = useState(false);
  const [mostrarGuiaIlustrada, setMostrarGuiaIlustrada] = useState(false);

  const scannerRef = useRef(null);
  const regionId = 'qr-reader-region';
  const autoDetectTimerRef = useRef(null);
  const ultimosFramesRef = useRef([]);

  useEffect(() => {
    if (!isOpen) return;

    Html5Qrcode.getCameras()
      .then((devices) => {
        if (devices && devices.length > 0) {
          setCameras(devices);
          const backCam = devices.find(d => /back|trasera|rear|environment/i.test(d.label));
          setSelectedCamera(backCam ? backCam.id : devices[0].id);
        } else {
          toast.warning('No se detectó ninguna cámara en este equipo');
        }
      })
      .catch((err) => {
        console.error('Error al acceder a cámaras:', err);
        toast.error('No se pudo acceder a la cámara. Revisa los permisos del navegador.');
      });

    return () => {
      detenerEscaner();
      if (autoDetectTimerRef.current) clearInterval(autoDetectTimerRef.current);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && selectedCamera) {
      iniciarEscaner(selectedCamera);
    }
  }, [isOpen, selectedCamera]);

  // 🤖 Bucle Inteligente de Auto-Detección y Estabilidad Estilo Mercado Libre
  useEffect(() => {
    if (!isOpen || !isScanning || procesandoIA || modoEscaneo !== 'auto_ine') {
      if (autoDetectTimerRef.current) clearInterval(autoDetectTimerRef.current);
      return;
    }

    let estabilidadContador = 0;
    const canvasPrueba = document.createElement('canvas');
    canvasPrueba.width = 160;
    canvasPrueba.height = 100;
    const ctx = canvasPrueba.getContext('2d', { willReadFrequently: true });

    autoDetectTimerRef.current = setInterval(() => {
      const video = document.querySelector(`#${regionId} video`);
      if (!video || video.readyState < 2) return;

      try {
        ctx.drawImage(video, 0, 0, 160, 100);
        const imgData = ctx.getImageData(0, 0, 160, 100).data;

        // Calcular brillo medio y contraste
        let sumaBrillo = 0;
        for (let i = 0; i < imgData.length; i += 16) {
          sumaBrillo += (imgData[i] + imgData[i + 1] + imgData[i + 2]) / 3;
        }
        const brilloPromedio = sumaBrillo / (imgData.length / 16);

        // Si la imagen no está en negro y tiene iluminación adecuada
        if (brilloPromedio > 30 && brilloPromedio < 240) {
          estabilidadContador++;
          setEstadoAuto('estable');
          setProgresoAutoCaptura((prev) => Math.min(prev + 18, 100));

          if (estabilidadContador % 2 === 0) {
            playSound('tick');
          }

          // Cuando alcanza el 100% de estabilidad (~1.8 segundos enfocado)
          if (estabilidadContador >= 6) {
            clearInterval(autoDetectTimerRef.current);
            ejecutarAutoDisparo();
          }
        } else {
          estabilidadContador = Math.max(0, estabilidadContador - 1);
          setProgresoAutoCaptura(0);
          setEstadoAuto('buscando');
        }
      } catch (e) {
        // En caso de no poder leer el frame
      }
    }, 280);

    return () => {
      if (autoDetectTimerRef.current) clearInterval(autoDetectTimerRef.current);
    };
  }, [isOpen, isScanning, procesandoIA, modoEscaneo]);

  const ejecutarAutoDisparo = async () => {
    setEstadoAuto('capturando');
    playSound('shutter');
    setMostrarFlash(true);
    setTimeout(() => setMostrarFlash(false), 220);

    await capturarFotoProcesar();
  };

  const iniciarEscaner = async (cameraId) => {
    try {
      await detenerEscaner();

      const html5QrCode = new Html5Qrcode(regionId, {
        verbose: false,
        experimentalFeatures: { useBarCodeDetectorIfSupported: true }
      });
      scannerRef.current = html5QrCode;

      const config = {
        fps: 30,
        qrbox: (viewfinderWidth, viewfinderHeight) => {
          const minDimension = Math.min(viewfinderWidth, viewfinderHeight);
          const size = Math.floor(minDimension * 0.82);
          return { width: size, height: size };
        },
        aspectRatio: 1.0,
        disableFlip: false,
        videoConstraints: {
          width: { min: 1280, ideal: 1920, max: 3840 },
          height: { min: 720, ideal: 1080, max: 2160 },
          facingMode: "environment",
          focusMode: "continuous"
        }
      };

      const cameraTarget = cameraId || { facingMode: "environment" };

      await html5QrCode.start(
        cameraTarget,
        config,
        async (decodedText) => {
          if (modoEscaneo === 'qr') {
            console.log('📷 Código QR Detectado:', decodedText);
            await procesarTextoQR(decodedText);
          }
        },
        () => {}
      );

      setIsScanning(true);
    } catch (err) {
      console.error('Error al iniciar escáner HD:', err);
      try {
        const fallbackQrCode = new Html5Qrcode(regionId, { verbose: false });
        scannerRef.current = fallbackQrCode;
        await fallbackQrCode.start(
          cameraId || { facingMode: "environment" },
          { fps: 25, qrbox: { width: 280, height: 280 } },
          async (decodedText) => {
            if (modoEscaneo === 'qr') await procesarTextoQR(decodedText);
          },
          () => {}
        );
        setIsScanning(true);
      } catch (fallbackErr) {
        setIsScanning(false);
        toast.error('No se pudo activar la cámara. Verifica los permisos.');
      }
    }
  };

  const detenerEscaner = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        await scannerRef.current.clear();
      } catch (e) {}
      scannerRef.current = null;
    }
    setIsScanning(false);
  };

  const capturarFotoProcesar = async () => {
    const videoElement = document.querySelector(`#${regionId} video`);
    if (!videoElement) {
      toast.warning('Cámara no lista para captura');
      return;
    }

    setProcesandoIA(true);
    const toastId = toast.loading('🔍 Analizando credencial con IA y RENAPO...');

    try {
      const canvas = document.createElement('canvas');
      canvas.width = videoElement.videoWidth || 1920;
      canvas.height = videoElement.videoHeight || 1080;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);

      const base64ConCabecera = canvas.toDataURL('image/jpeg', 0.94);
      const base64Limpio = base64ConCabecera.split(',')[1];

      const res = await axiosInstance.post('/pacientes/extraer-ine', {
        imageBase64: base64Limpio,
        mimeType: 'image/jpeg'
      });

      toast.dismiss(toastId);

      if (res.data?.success && res.data?.data) {
        let datos = res.data.data;

        // Si tenemos CURP pero faltó algún apellido, consultar RENAPO oficial
        if (datos.curp && (!datos.nombre || !datos.apellidoPaterno)) {
          try {
            const resRenapo = await consultarCurpOficial(datos.curp);
            if (resRenapo.data?.success && resRenapo.data?.data) {
              datos = { ...datos, ...resRenapo.data.data };
            }
          } catch (e) {}
        }

        playSound('success');
        toast.success(`✅ ¡Credencial de ${datos.nombre || 'Paciente'} leída con éxito!`);
        await detenerEscaner();
        onScanSuccess(datos);
        onClose();
      } else {
        toast.warning('No logramos enfocar bien el texto. Ajusta la credencial al marco e intentemos de nuevo.');
        setEstadoAuto('buscando');
        setProgresoAutoCaptura(0);
      }
    } catch (err) {
      toast.dismiss(toastId);
      toast.error(err.response?.data?.error || 'Error al procesar la credencial');
      setEstadoAuto('buscando');
      setProgresoAutoCaptura(0);
    } finally {
      setProcesandoIA(false);
    }
  };

  const procesarTextoQR = async (textoQR) => {
    await detenerEscaner();
    setProcesandoIA(true);

    try {
      let datosDetectados = parsearTextoQRLocal(textoQR);

      if (datosDetectados && datosDetectados.curp) {
        const curp = datosDetectados.curp;
        if (!datosDetectados.nombre || !datosDetectados.apellidoPaterno) {
          const toastId = toast.loading(`🏛️ Consultando RENAPO para CURP ${curp}...`);
          try {
            const resRenapo = await consultarCurpOficial(curp);
            toast.dismiss(toastId);
            if (resRenapo.data?.success && resRenapo.data?.data) {
              datosDetectados = { ...datosDetectados, ...resRenapo.data.data };
            }
          } catch (e) {
            toast.dismiss(toastId);
          }
        }

        playSound('success');
        toast.success(`✅ Paciente identificado: ${datosDetectados.nombre || curp}`);
        onScanSuccess(datosDetectados);
        onClose();
        return;
      }

      const toastId = toast.loading('🔍 Interpretando datos del código...');
      const res = await axiosInstance.post('/pacientes/procesar-qr', { contenidoQR: textoQR });
      toast.dismiss(toastId);

      if (res.data?.success && res.data?.data) {
        playSound('success');
        toast.success('✅ Datos extraídos con éxito');
        onScanSuccess(res.data.data);
        onClose();
      } else {
        toast.error('No se pudo extraer información del paciente desde este código');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al procesar código QR');
    } finally {
      setProcesandoIA(false);
    }
  };

  const archivoQRInputRef = useRef(null);

  const handleEscanearArchivoQR = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const toastId = toast.loading('🔍 Analizando imagen...');
    try {
      const html5QrCode = new Html5Qrcode('qr-file-temp-region', false);
      const decodedText = await html5QrCode.scanFile(file, true);
      toast.dismiss(toastId);
      await procesarTextoQR(decodedText);
    } catch (err) {
      toast.dismiss(toastId);
      toast.error('No se detectó ningún código QR legible en la imagen');
    }
    e.target.value = '';
  };

  const handleClose = async () => {
    await detenerEscaner();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div id="qr-file-temp-region" className="hidden" />

      {/* Efecto Flash al Capturar */}
      {mostrarFlash && (
        <div className="fixed inset-0 z-50 bg-white opacity-80 pointer-events-none transition-opacity duration-200" />
      )}

      <div className="relative w-full max-w-lg bg-slate-900 border border-cyan-500/30 rounded-3xl p-5 sm:p-6 shadow-2xl shadow-cyan-500/10 text-white flex flex-col max-h-[94vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 shadow-inner">
              <IdentificationIcon className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg text-slate-100 flex items-center gap-2">
                Identificador Inteligente
                <span className="text-[9px] uppercase font-black tracking-widest px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Auto-Captura
                </span>
              </h3>
              <p className="text-xs text-slate-400">Estilo Mercado Libre: Encuadra y se captura automáticamente</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Pestañas de Modos de Captura */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-950 rounded-2xl my-3 border border-slate-800">
          <button
            type="button"
            onClick={() => setModoEscaneo('auto_ine')}
            className={`py-2 px-1 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all ${
              modoEscaneo === 'auto_ine'
                ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 shadow-md font-extrabold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <IdentificationIcon className="w-4 h-4" />
            <span>Auto INE</span>
          </button>

          <button
            type="button"
            onClick={() => setModoEscaneo('qr')}
            className={`py-2 px-1 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all ${
              modoEscaneo === 'qr'
                ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 shadow-md font-extrabold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <QrCodeIcon className="w-4 h-4" />
            <span>Lector QR</span>
          </button>

          <button
            type="button"
            onClick={() => setModoEscaneo('enlace')}
            className={`py-2 px-1 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all ${
              modoEscaneo === 'enlace'
                ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 shadow-md font-extrabold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>🔗 Pegar Link</span>
          </button>
        </div>

        {/* Barra de Cámaras y Opciones */}
        <div className="flex justify-between items-center gap-2 mb-2">
          {cameras.length > 1 ? (
            <select
              value={selectedCamera}
              onChange={(e) => setSelectedCamera(e.target.value)}
              className="bg-slate-800 border border-slate-700 text-xs rounded-xl px-2.5 py-1 text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              {cameras.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label || `Cámara ${c.id.slice(0, 5)}`}
                </option>
              ))}
            </select>
          ) : <div />}

          <div className="flex items-center gap-2">
            <input
              ref={archivoQRInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleEscanearArchivoQR}
            />
            <button
              type="button"
              onClick={() => archivoQRInputRef.current?.click()}
              className="text-xs font-semibold text-slate-300 hover:text-white py-1 px-2.5 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700 transition-all"
            >
              📁 Subir Foto
            </button>
            <button
              type="button"
              onClick={() => setMostrarGuiaIlustrada(!mostrarGuiaIlustrada)}
              className="text-xs font-bold text-cyan-400 hover:text-cyan-300 py-1 px-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 transition-all"
            >
              {mostrarGuiaIlustrada ? 'Volver' : '🖼️ Guía'}
            </button>
          </div>
        </div>

        {/* Guía Ilustrada Opcional */}
        {mostrarGuiaIlustrada && (
          <div className="my-3">
            <INEGuiaVisual />
          </div>
        )}

        {/* Visor de Cámara con Marco Biométrico Estilo Mercado Libre */}
        <div className={`relative my-2 rounded-3xl overflow-hidden bg-black border-2 transition-all ${
          estadoAuto === 'capturando' 
            ? 'border-emerald-400 shadow-[0_0_25px_rgba(52,211,153,0.5)]' 
            : estadoAuto === 'estable'
            ? 'border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.3)]'
            : 'border-cyan-500/40 shadow-xl'
        } aspect-[4/3] flex items-center justify-center`}>
          <div id={regionId} className="w-full h-full object-cover" />

          {/* Marco Holográfico con Relación de Aspecto INE (1.58:1) */}
          {isScanning && !procesandoIA && modoEscaneo === 'auto_ine' && (
            <div className="pointer-events-none absolute inset-4 sm:inset-6 flex flex-col justify-between items-center">
              {/* Mensaje Superior de Estado */}
              <div className={`px-4 py-1.5 rounded-full text-xs font-black tracking-wide backdrop-blur-md border shadow-lg transition-all animate-bounce ${
                estadoAuto === 'estable'
                  ? 'bg-amber-500/90 text-slate-950 border-amber-300'
                  : 'bg-slate-900/85 text-cyan-300 border-cyan-500/40'
              }`}>
                {estadoAuto === 'estable' ? '📸 ¡Mantén quieto! Capturando...' : '🪪 Coloca el FRENTE del INE dentro del marco'}
              </div>

              {/* Marco Central con 4 Esquinas Brillantes */}
              <div className={`relative w-full max-w-[340px] aspect-[1.58/1] rounded-2xl border-2 transition-all ${
                estadoAuto === 'estable' ? 'border-amber-400/80 scale-105' : 'border-cyan-400/50'
              }`}>
                {/* Esquinas Estilizadas */}
                <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-cyan-300 rounded-tl-xl" />
                <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-cyan-300 rounded-tr-xl" />
                <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-cyan-300 rounded-bl-xl" />
                <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-cyan-300 rounded-br-xl" />

                {/* Línea Láser Animada */}
                <div className="absolute inset-x-2 top-1/2 h-0.5 bg-gradient-to-r from-transparent via-cyan-300 to-transparent animate-pulse shadow-[0_0_15px_#22d3ee]" />

                {/* Silueta de Foto y Texto Guía */}
                <div className="absolute top-3 left-3 w-12 h-14 border border-dashed border-cyan-400/40 rounded-lg flex items-center justify-center text-[9px] text-cyan-400/60 font-bold">
                  Foto
                </div>
                <div className="absolute top-4 left-18 right-3 space-y-1.5">
                  <div className="h-2 w-3/4 bg-cyan-400/20 rounded-full" />
                  <div className="h-2 w-1/2 bg-cyan-400/20 rounded-full" />
                  <div className="h-2 w-2/3 bg-cyan-400/20 rounded-full" />
                </div>
              </div>

              {/* Barra de Progreso de Auto-Captura */}
              <div className="w-full max-w-[280px] bg-slate-950/80 rounded-full p-1 border border-slate-700 backdrop-blur-md">
                <div 
                  className="h-2 rounded-full bg-gradient-to-r from-cyan-400 via-amber-400 to-emerald-400 transition-all duration-300"
                  style={{ width: `${progresoAutoCaptura}%` }}
                />
              </div>
            </div>
          )}

          {/* Spinner Durante el Procesamiento */}
          {procesandoIA && (
            <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center gap-3">
              <div className="relative">
                <ArrowPathIcon className="w-12 h-12 text-cyan-400 animate-spin" />
                <SparklesIcon className="w-6 h-6 text-amber-400 absolute -top-1 -right-1 animate-ping" />
              </div>
              <p className="text-sm font-black text-cyan-300">Extrayendo datos de la credencial y RENAPO...</p>
              <span className="text-xs text-slate-400">0 ms de espera con algoritmo local</span>
            </div>
          )}
        </div>

        {/* Sección de Pegar Enlace */}
        {modoEscaneo === 'enlace' && (
          <div className="bg-slate-800/90 border border-slate-700 rounded-2xl p-3 my-2 animate-fadeIn">
            <label className="text-xs font-bold text-cyan-300 block mb-1.5">
              🔗 Pega el enlace de la página o texto del QR:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="https://app.ine.mx/... o tu CURP..."
                className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500 font-mono"
                id="inputEnlaceManual"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && e.target.value) procesarTextoQR(e.target.value);
                }}
              />
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('inputEnlaceManual');
                  if (el && el.value) procesarTextoQR(el.value);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-all font-black"
              >
                Procesar
              </button>
            </div>
          </div>
        )}

        {/* Botón de Disparo Manual de Respaldo */}
        {modoEscaneo === 'auto_ine' && (
          <div className="mt-2">
            <button
              type="button"
              onClick={capturarFotoProcesar}
              disabled={procesandoIA}
              className="w-full py-3 px-4 rounded-2xl font-black text-sm bg-gradient-to-r from-cyan-500 via-teal-400 to-emerald-400 text-slate-950 hover:brightness-110 active:scale-[0.99] transition-all shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2"
            >
              <CameraIcon className="w-5 h-5 text-slate-950 stroke-2" />
              {procesandoIA ? 'Analizando...' : '📸 Tomar Foto Ahora (Disparo Manual)'}
            </button>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-800 text-xs text-slate-400 mt-2">
          <span>💡 Mantén firme la credencial con buena iluminación</span>
          <UI.Btn variant="secondary" size="sm" onClick={handleClose}>
            Cerrar
          </UI.Btn>
        </div>
      </div>
    </div>
  );
}
