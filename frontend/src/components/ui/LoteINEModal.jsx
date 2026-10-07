import React, { useState, useRef, useEffect } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { 
  XMarkIcon, 
  SparklesIcon, 
  ArrowUpTrayIcon, 
  CheckCircleIcon, 
  ExclamationCircleIcon,
  TrashIcon,
  IdentificationIcon,
  BuildingOfficeIcon,
  UserGroupIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import { UI } from '@/components/ui/UI';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { listaClientes } from '@/api/clientes';
import { extraerDatosINE, consultarCurpOficial, crearPacientesLote } from '@/api/paciente';
import { parsearTextoQRLocal, desglosarCURP } from '@/utils/curpHelper';

export default function LoteINEModal({ isOpen, onClose, onImportSuccess }) {
  const [clientes, setClientes] = useState([]);
  const [clienteSeleccionado, setClienteSeleccionado] = useState('');
  const [archivos, setArchivos] = useState([]);
  const [pacientesDetectados, setPacientesDetectados] = useState([]);
  const [procesandoLote, setProcesandoLote] = useState(false);
  const [progresoActual, setProgresoActual] = useState(0);
  const [totalArchivos, setTotalArchivos] = useState(0);
  const [guardando, setGuardando] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      cargarClientes();
      setPacientesDetectados([]);
      setArchivos([]);
      setProgresoActual(0);
    }
  }, [isOpen]);

  const cargarClientes = async () => {
    try {
      const res = await listaClientes();
      setClientes(res.data || []);
    } catch (e) {
      console.warn('Aviso al cargar clientes:', e.message);
    }
  };

  const handleSeleccionarArchivos = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setArchivos(files);
    procesarLoteArchivos(files);
    e.target.value = '';
  };

  const fileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = (error) => reject(error);
    });
  };

  const procesarLoteArchivos = async (listaArchivos) => {
    setProcesandoLote(true);
    setTotalArchivos(listaArchivos.length);
    setProgresoActual(0);

    const pacientesTemp = [];
    const html5Qr = new Html5Qrcode('qr-batch-temp-region', false);

    for (let i = 0; i < listaArchivos.length; i++) {
      const file = listaArchivos[i];
      setProgresoActual(i + 1);

      try {
        let datosExtraidos = null;

        // ⚡ 1. Intentar decodificar como Código QR primero (0 ms - Reverso de la credencial)
        try {
          const decodedText = await html5Qr.scanFile(file, true);
          if (decodedText) {
            datosExtraidos = parsearTextoQRLocal(decodedText);
          }
        } catch (qrErr) {
          // No es QR, es foto visual frontal
        }

        // 🤖 2. Si no es QR, procesar con IA frontal
        if (!datosExtraidos || !datosExtraidos.curp) {
          const base64 = await fileToBase64(file);
          const resIA = await extraerDatosINE(base64, file.type || 'image/jpeg');
          if (resIA.data?.success && resIA.data?.data) {
            datosExtraidos = resIA.data.data;
          }
        }

        // 🏛️ 3. Si se obtuvo el CURP pero faltan nombres, consultar RENAPO oficial
        if (datosExtraidos && datosExtraidos.curp) {
          const curp = datosExtraidos.curp.trim().toUpperCase();
          if (curp.length === 18 && (!datosExtraidos.nombre || !datosExtraidos.apellidoPaterno)) {
            try {
              const resRenapo = await consultarCurpOficial(curp);
              if (resRenapo.data?.success && resRenapo.data?.data) {
                datosExtraidos = { ...datosExtraidos, ...resRenapo.data.data };
              }
            } catch (renapoErr) {}
          }
        }

        if (datosExtraidos) {
          const curpKey = (datosExtraidos.curp || '').trim().toUpperCase();
          const nombreKey = `${datosExtraidos.nombre || ''} ${datosExtraidos.apellidoPaterno || ''}`.trim().toUpperCase();

          // Verificar si ya existe en el lote actual (ej. foto de frente y foto de reverso de la misma persona)
          const indexExistente = pacientesTemp.findIndex((p) => {
            if (curpKey && p.curp && p.curp.toUpperCase() === curpKey) return true;
            if (nombreKey && p.nombreKey && p.nombreKey === nombreKey) return true;
            return false;
          });

          const nuevoRegistro = {
            idTemp: Math.random().toString(36).substring(2, 9),
            nombre: datosExtraidos.nombre || '',
            apellidoPaterno: datosExtraidos.apellidoPaterno || '',
            apellidoMaterno: datosExtraidos.apellidoMaterno || '',
            curp: curpKey || '',
            fechaNacimiento: datosExtraidos.fechaNacimiento ? String(datosExtraidos.fechaNacimiento).split('T')[0] : '',
            genero: datosExtraidos.genero || 'Otro',
            direccion: datosExtraidos.direccion || '',
            entidadFederativa: datosExtraidos.entidadFederativa || '',
            municipio: datosExtraidos.municipio || '',
            telefono: datosExtraidos.telefono || '',
            email: datosExtraidos.email || '',
            archivoOrigen: file.name,
            nombreKey
          };

          if (indexExistente !== -1) {
            // Fusionar datos
            pacientesTemp[indexExistente] = {
              ...pacientesTemp[indexExistente],
              ...nuevoRegistro,
              nombre: pacientesTemp[indexExistente].nombre || nuevoRegistro.nombre,
              apellidoPaterno: pacientesTemp[indexExistente].apellidoPaterno || nuevoRegistro.apellidoPaterno,
              apellidoMaterno: pacientesTemp[indexExistente].apellidoMaterno || nuevoRegistro.apellidoMaterno,
              direccion: pacientesTemp[indexExistente].direccion || nuevoRegistro.direccion,
              archivoOrigen: `${pacientesTemp[indexExistente].archivoOrigen}, ${file.name}`
            };
          } else {
            pacientesTemp.push(nuevoRegistro);
          }
        }
      } catch (err) {
        console.warn(`Error al procesar archivo ${file.name}:`, err.message);
      }
    }

    setPacientesDetectados(pacientesTemp);
    setProcesandoLote(false);

    if (pacientesTemp.length > 0) {
      toast.success(`🎉 Se extrajeron ${pacientesTemp.length} expedientes de pacientes/empleados listos para revisar.`);
    } else {
      toast.error('No se logró extraer información legible de las fotos subidas.');
    }
  };

  const handleEditarCampo = (idTemp, campo, valor) => {
    setPacientesDetectados((prev) =>
      prev.map((p) => {
        if (p.idTemp === idTemp) {
          const actualizado = { ...p, [campo]: valor };
          // Si edita el CURP y tiene 18 caracteres, autodesglosar fecha y sexo
          if (campo === 'curp' && valor.trim().length === 18) {
            const extra = desglosarCURP(valor.trim().toUpperCase());
            if (extra) {
              if (!actualizado.fechaNacimiento) actualizado.fechaNacimiento = extra.fechaNacimiento;
              if (actualizado.genero === 'Otro') actualizado.genero = extra.genero;
              if (!actualizado.entidadFederativa) actualizado.entidadFederativa = extra.entidadFederativa;
            }
          }
          return actualizado;
        }
        return p;
      })
    );
  };

  const handleEliminarFila = (idTemp) => {
    setPacientesDetectados((prev) => prev.filter((p) => p.idTemp !== idTemp));
  };

  const handleGuardarTodos = async () => {
    if (pacientesDetectados.length === 0) {
      return toast.warning('No hay pacientes en la lista para registrar.');
    }

    const invalidos = pacientesDetectados.filter((p) => !p.nombre || !p.apellidoPaterno);
    if (invalidos.length > 0) {
      return Swal.fire({
        icon: 'warning',
        title: 'Datos Incompletos',
        text: `Hay ${invalidos.length} registro(s) sin Nombre o Apellido Paterno. Por favor corrígelos o elimínalos antes de continuar.`
      });
    }

    setGuardando(true);
    const toastId = toast.loading(`💾 Registrando ${pacientesDetectados.length} pacientes en la base de datos...`);

    try {
      const payload = pacientesDetectados.map((p) => ({
        ...p,
        clienteId: clienteSeleccionado || undefined
      }));

      const res = await crearPacientesLote(payload, clienteSeleccionado || undefined);
      toast.dismiss(toastId);

      if (res.data?.success) {
        Swal.fire({
          icon: 'success',
          title: '¡Registro Masivo Exitoso!',
          text: `Se han registrado exitosamente ${res.data.data?.totalGuardados || pacientesDetectados.length} pacientes/empleados en el sistema.`
        });
        if (onImportSuccess) onImportSuccess();
        onClose();
      }
    } catch (err) {
      toast.dismiss(toastId);
      toast.error(err.response?.data?.error || 'Error al guardar los registros en lote');
    } finally {
      setGuardando(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div id="qr-batch-temp-region" className="hidden" />

      <div className="relative w-full max-w-6xl bg-slate-900 border border-indigo-500/30 rounded-3xl p-5 sm:p-7 shadow-2xl shadow-indigo-500/10 text-white flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/40 shadow-inner">
              <UserGroupIcon className="w-7 h-7" />
            </div>
            <div>
              <h3 className="font-extrabold text-lg sm:text-xl text-slate-100 flex items-center gap-2">
                Registro Masivo por Lote de Fotos de INE
                <span className="text-[10px] uppercase font-black tracking-widest px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  Batch Multi-INE
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Sube 10, 20 o más fotos de credenciales (frente y reverso). El sistema fusionará y autocompletará todos los datos.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        {/* Barra de Empresa Asociada y Subida de Archivos */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 my-4 shrink-0">
          <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-3 flex flex-col justify-center">
            <label className="text-[11px] font-extrabold text-indigo-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <BuildingOfficeIcon className="w-4 h-4" />
              Asociar a Empresa / Cliente:
            </label>
            <select
              value={clienteSeleccionado}
              onChange={(e) => setClienteSeleccionado(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 text-xs rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="">-- Sin Empresa Asignada (Público General) --</option>
              {clientes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.nombre} {c.razonSocial ? `(${c.razonSocial})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 bg-gradient-to-r from-indigo-950/60 to-slate-800/60 border-2 border-dashed border-indigo-500/40 rounded-2xl p-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-500/20 text-indigo-400">
                <ArrowUpTrayIcon className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-xs font-black text-slate-200">Arrastra o selecciona las fotos de las credenciales</h4>
                <p className="text-[11px] text-slate-400">Formatos JPG, PNG, WEBP. Puedes seleccionar 20+ fotos a la vez.</p>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={handleSeleccionarArchivos}
            />
            <button
              type="button"
              disabled={procesandoLote}
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2.5 rounded-xl text-xs font-extrabold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30 active:scale-95 transition-all shrink-0"
            >
              {procesandoLote ? 'Procesando...' : '📁 Seleccionar Fotos'}
            </button>
          </div>
        </div>

        {/* Barra de Progreso durante la extracción */}
        {procesandoLote && (
          <div className="mb-4 bg-slate-800 border border-slate-700 rounded-2xl p-4 shrink-0 animate-fadeIn">
            <div className="flex justify-between items-center text-xs font-bold mb-2">
              <span className="text-indigo-300 flex items-center gap-2">
                <ArrowPathIcon className="w-4 h-4 animate-spin text-indigo-400" />
                Extrayendo datos de credenciales con IA y RENAPO ({progresoActual} de {totalArchivos})...
              </span>
              <span className="text-indigo-400 font-mono font-black">
                {Math.round((progresoActual / (totalArchivos || 1)) * 100)}%
              </span>
            </div>
            <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-700">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 transition-all duration-300"
                style={{ width: `${(progresoActual / (totalArchivos || 1)) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Tabla Editable de Resultados */}
        <div className="flex-1 overflow-y-auto custom-scrollbar border border-slate-800 rounded-2xl bg-slate-950/80">
          {pacientesDetectados.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-500 text-center px-4">
              <IdentificationIcon className="w-16 h-16 text-slate-700 mb-3" />
              <p className="text-sm font-bold text-slate-300">No hay credenciales cargadas todavía</p>
              <p className="text-xs text-slate-500 max-w-md mt-1">
                Haz clic en <strong>"Seleccionar Fotos"</strong> para procesar un paquete de identificaciones de empleados o pacientes simultáneamente.
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-xs text-slate-200 border-collapse">
              <thead className="bg-slate-900/90 sticky top-0 z-10 text-[10px] font-black uppercase text-slate-400 tracking-wider border-b border-slate-800">
                <tr>
                  <th className="p-3 w-8">#</th>
                  <th className="p-3">Nombre(s) *</th>
                  <th className="p-3">Apellido Paterno *</th>
                  <th className="p-3">Apellido Materno</th>
                  <th className="p-3">CURP</th>
                  <th className="p-3">Fecha Nac.</th>
                  <th className="p-3">Género</th>
                  <th className="p-3">Estado / Municipio</th>
                  <th className="p-3 text-center">Estado</th>
                  <th className="p-3 text-center w-10">Quitar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 font-medium">
                {pacientesDetectados.map((p, idx) => {
                  const esValido = p.nombre && p.apellidoPaterno;
                  return (
                    <tr key={p.idTemp} className="hover:bg-slate-900/60 transition-colors">
                      <td className="p-3 text-slate-500 font-mono text-center">{idx + 1}</td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={p.nombre}
                          onChange={(e) => handleEditarCampo(p.idTemp, 'nombre', e.target.value)}
                          placeholder="Nombre..."
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-100 font-bold focus:outline-none focus:border-indigo-500"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={p.apellidoPaterno}
                          onChange={(e) => handleEditarCampo(p.idTemp, 'apellidoPaterno', e.target.value)}
                          placeholder="Paterno..."
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-100 font-bold focus:outline-none focus:border-indigo-500"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={p.apellidoMaterno}
                          onChange={(e) => handleEditarCampo(p.idTemp, 'apellidoMaterno', e.target.value)}
                          placeholder="Materno..."
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={p.curp}
                          onChange={(e) => handleEditarCampo(p.idTemp, 'curp', e.target.value.toUpperCase())}
                          placeholder="CURP (18 car.)..."
                          className="w-36 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-indigo-300 font-mono font-bold focus:outline-none focus:border-indigo-500"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="date"
                          value={p.fechaNacimiento}
                          onChange={(e) => handleEditarCampo(p.idTemp, 'fechaNacimiento', e.target.value)}
                          className="w-32 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
                        />
                      </td>
                      <td className="p-2">
                        <select
                          value={p.genero}
                          onChange={(e) => handleEditarCampo(p.idTemp, 'genero', e.target.value)}
                          className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
                        >
                          <option value="Masculino">Masculino</option>
                          <option value="Femenino">Femenino</option>
                          <option value="Otro">Otro</option>
                        </select>
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={p.entidadFederativa || p.municipio}
                          onChange={(e) => handleEditarCampo(p.idTemp, 'entidadFederativa', e.target.value)}
                          placeholder="Estado/Municipio..."
                          className="w-32 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
                        />
                      </td>
                      <td className="p-2 text-center">
                        {esValido ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
                            <CheckCircleIcon className="w-3.5 h-3.5" /> Listo
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/30">
                            <ExclamationCircleIcon className="w-3.5 h-3.5" /> Faltan datos
                          </span>
                        )}
                      </td>
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleEliminarFila(p.idTemp)}
                          className="p-1 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                          title="Eliminar de la lista"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer con Acciones */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-800 shrink-0 mt-3">
          <div className="text-xs text-slate-400">
            {pacientesDetectados.length > 0 && (
              <span>
                Total de pacientes listos: <strong className="text-white font-mono">{pacientesDetectados.length}</strong>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <UI.Btn variant="secondary" onClick={onClose}>
              Cancelar
            </UI.Btn>

            <button
              type="button"
              onClick={handleGuardarTodos}
              disabled={guardando || pacientesDetectados.length === 0}
              className="px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 hover:brightness-110 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <CheckCircleIcon className="w-4 h-4 text-slate-950 stroke-2" />
              {guardando
                ? 'Guardando en Base de Datos...'
                : `💾 Guardar los ${pacientesDetectados.length} Pacientes`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
