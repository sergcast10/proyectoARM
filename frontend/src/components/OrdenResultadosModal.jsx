import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import {
  BeakerIcon,
  CheckCircleIcon,
  DocumentArrowDownIcon,
  EyeIcon,
  SparklesIcon,
  XMarkIcon,
  ArrowPathIcon,
  PlusIcon,
  TrashIcon,
  ExclamationTriangleIcon,
  ChatBubbleLeftRightIcon
} from '@heroicons/react/24/outline';
import { UI } from '@/components/ui/UI';
import { obtenerResultadosOrden, guardarResultadosOrden } from '@/api/ordenes';
import VistaPreviaModal from '@/components/VistaPreviaModal';

export default function OrdenResultadosModal({
  mostrar,
  onClose,
  orden,
  onOrdenActualizada
}) {
  const [loading, setLoading] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [parametros, setParametros] = useState([]);
  const [estadoOrden, setEstadoOrden] = useState('pendiente');

  // Vista previa PDF
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewTitle, setPreviewTitle] = useState('');

  // Cargar resultados de la orden
  const cargarResultados = async () => {
    if (!orden?._id) return;
    setLoading(true);
    try {
      const res = await obtenerResultadosOrden(orden._id);
      const data = res.data || {};
      setEstadoOrden(data.orden?.estado || orden.estado || 'pendiente');
      setResultado(data.resultado);

      if (data.resultado && Array.isArray(data.resultado.resultados) && data.resultado.resultados.length > 0) {
        setParametros(data.resultado.resultados);
      } else {
        // Inicializar parámetros sugeridos a partir del catálogo o estudios solicitados
        const estudios = orden.grupoServicio || [];
        const iniciales = [];
        estudios.forEach((est) => {
          const nom = est.servicio || est.estudio || '';
          if (nom.toLowerCase().includes('glucosa')) {
            iniciales.push({ codigoPrueba: 'GLU', nombrePrueba: 'Glucosa en Suero', valor: '', unidades: 'mg/dL', rangoReferencia: '70 - 100', flag: 'Normal' });
          } else if (nom.toLowerCase().includes('biometría') || nom.toLowerCase().includes('biometria')) {
            iniciales.push(
              { codigoPrueba: 'LEUC', nombrePrueba: 'Leucocitos Totales', valor: '', unidades: '10^3/µL', rangoReferencia: '4.5 - 11.0', flag: 'Normal' },
              { codigoPrueba: 'HB', nombrePrueba: 'Hemoglobina', valor: '', unidades: 'g/dL', rangoReferencia: '12.0 - 16.0', flag: 'Normal' },
              { codigoPrueba: 'PLA', nombrePrueba: 'Plaquetas', valor: '', unidades: '10^3/µL', rangoReferencia: '150 - 450', flag: 'Normal' }
            );
          } else if (nom.toLowerCase().includes('colesterol') || nom.toLowerCase().includes('lípidos')) {
            iniciales.push({ codigoPrueba: 'COL', nombrePrueba: 'Colesterol Total', valor: '', unidades: 'mg/dL', rangoReferencia: '< 200', flag: 'Normal' });
          }
        });

        if (iniciales.length > 0) {
          setParametros(iniciales);
        } else {
          setParametros([
            { codigoPrueba: 'PAR-1', nombrePrueba: orden.servicio || 'Parámetro 1', valor: '', unidades: 'mg/dL', rangoReferencia: 'Normal', flag: 'Normal' }
          ]);
        }
      }
    } catch (error) {
      console.error('Error al cargar resultados de la orden:', error);
      toast.error('No se pudieron consultar los resultados de la orden');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (mostrar && orden?._id) {
      cargarResultados();
    }
  }, [mostrar, orden?._id]);

  // Manejar cambio en un analito
  const handleParamChange = (index, field, value) => {
    setParametros((prev) => {
      const copia = [...prev];
      copia[index] = { ...copia[index], [field]: value };

      // Auto flag para números comunes si hay rango tipo "70 - 100"
      if (field === 'valor') {
        const valNum = parseFloat(value);
        const ref = copia[index].rangoReferencia || '';
        const match = ref.match(/([0-9.]+)\s*-\s*([0-9.]+)/);
        if (!isNaN(valNum) && match) {
          const min = parseFloat(match[1]);
          const max = parseFloat(match[2]);
          if (valNum < min) copia[index].flag = 'Bajo';
          else if (valNum > max) copia[index].flag = 'Alto';
          else copia[index].flag = 'Normal';
        }
      }

      return copia;
    });
  };

  const agregarParametro = () => {
    setParametros((prev) => [
      ...prev,
      { codigoPrueba: `PAR-${prev.length + 1}`, nombrePrueba: '', valor: '', unidades: '', rangoReferencia: '', flag: 'Normal' }
    ]);
  };

  const eliminarParametro = (index) => {
    setParametros((prev) => prev.filter((_, i) => i !== index));
  };

  // Guardar resultados
  const guardar = async (estadoParaGuardar = 'PENDIENTE_VALIDACION') => {
    if (parametros.length === 0) {
      return toast.warning('Agrega al menos un parámetro o analito');
    }

    setGuardando(true);
    try {
      const res = await guardarResultadosOrden(orden._id, {
        resultados: parametros,
        estado: estadoParaGuardar
      });
      toast.success(
        estadoParaGuardar === 'VALIDADO'
          ? '¡Resultados validados con éxito y orden completada!'
          : 'Resultados guardados exitosamente'
      );
      setResultado(res.data?.resultado);
      setEstadoOrden(estadoParaGuardar === 'VALIDADO' ? 'validada' : 'resultados_listos');
      if (onOrdenActualizada) onOrdenActualizada();
    } catch (error) {
      console.error('Error al guardar resultados:', error);
      toast.error('Error al procesar los resultados');
    } finally {
      setGuardando(false);
    }
  };

  const handleValidar = async () => {
    const confirm = await Swal.fire({
      title: '¿Aprobar y Validar Resultados?',
      text: 'Se registrará tu firma de Químico Responsable y la orden quedará lista para entrega oficial.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, Validar Oficialmente',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#10b981'
    });

    if (confirm.isConfirmed) {
      await guardar('VALIDADO');
    }
  };

  const handleVerPDF = () => {
    const resId = resultado?._id || orden?.resultadoId;
    if (!resId) {
      return toast.warning('Primero guarda o valida los resultados para generar el PDF');
    }
    const token = localStorage.getItem('token');
    const apiUrl = typeof window !== 'undefined' ? '' : (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/api$/, '');
    const url = `${apiUrl}/api/resultados/${resId}/pdf?token=${token}`;
    setPreviewUrl(url);
    setPreviewTitle(`Reporte de Laboratorio - Folio ${orden.folio || 'S/F'}`);
    setPreviewOpen(true);
  };

  if (!mostrar) return null;

  const pacienteNombre = orden.paciente?.nombre || orden.cliente || 'Paciente Particular';
  const pacienteTel = orden.paciente?.telefono || 'No registrado';
  const esValidada = estadoOrden === 'validada' || resultado?.estado === 'VALIDADO';

  return (
    <>
      <UI.ModalGeneral
        titulo={`Ficha de Laboratorio Clínico — Folio ${orden.folio || 'LAB-ORD'}`}
        mostrar={mostrar}
        onClose={onClose}
        tamano="6xl"
        footer={
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={cargarResultados}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
              >
                <ArrowPathIcon className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Recargar de Analizador
              </button>

              {(resultado?._id || orden?.resultadoId) && (
                <button
                  type="button"
                  onClick={handleVerPDF}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl border border-indigo-200 transition shadow-xs"
                >
                  <EyeIcon className="w-4 h-4" />
                  Ver Reporte PDF
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <UI.Btn variant="secondary" onClick={onClose}>
                Cerrar
              </UI.Btn>

              <UI.Btn
                variant="primary"
                onClick={() => guardar('PENDIENTE_VALIDACION')}
                disabled={guardando || loading}
              >
                Guardar Borrador
              </UI.Btn>

              <button
                type="button"
                onClick={handleValidar}
                disabled={guardando || loading || esValidada}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-black uppercase tracking-wider rounded-xl shadow-md transition ${
                  esValidada
                    ? 'bg-emerald-600 text-white opacity-80 cursor-default'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-200'
                }`}
              >
                <CheckCircleIcon className="w-4 h-4" />
                {esValidada ? 'Orden Validada' : 'Aprobar y Validar'}
              </button>
            </div>
          </div>
        }
      >
        <div className="space-y-6">
          {/* Tarjeta de Resumen Clínico */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-gradient-to-br from-slate-50 to-indigo-50/30 p-4 rounded-2xl border border-slate-200">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Folio Clínico</span>
              <span className="text-base font-black text-indigo-700 font-mono flex items-center gap-1">
                <BeakerIcon className="w-4 h-4" />
                {orden.folio || 'Pendiente'}
              </span>
            </div>

            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Paciente</span>
              <span className="text-sm font-bold text-slate-800 truncate block">
                {pacienteNombre}
              </span>
              <span className="text-[11px] text-slate-500 font-mono">📱 {pacienteTel}</span>
            </div>

            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Estudio Solicitado</span>
              <span className="text-sm font-bold text-slate-800 truncate block">
                {orden.servicio || 'Análisis Clínico'}
              </span>
              <span className="text-[11px] text-slate-500">
                {(orden.grupoServicio || []).length} concepto(s)
              </span>
            </div>

            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Estado de la Orden</span>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black mt-0.5 ${
                esValidada
                  ? 'bg-emerald-100 text-emerald-800'
                  : estadoOrden === 'resultados_listos'
                  ? 'bg-blue-100 text-blue-800 animate-pulse'
                  : 'bg-amber-100 text-amber-800'
              }`}>
                {esValidada ? '🟢 Validada (Lista)' : estadoOrden === 'resultados_listos' ? '🔵 Resultados en Máquina' : '🟡 Muestra Pendiente'}
              </span>
            </div>
          </div>

          {/* Banner de Origen de Datos */}
          {resultado?.idMaquina && (
            <div className="flex items-center justify-between p-3 bg-blue-50/80 border border-blue-200 rounded-xl text-xs text-blue-900">
              <div className="flex items-center gap-2">
                <SparklesIcon className="w-5 h-5 text-blue-600 flex-shrink-0" />
                <span>
                  Resultados transmitidos automáticamente desde el analizador <strong>{resultado.idMaquina}</strong>
                  {resultado.createdAt && ` el ${new Date(resultado.createdAt).toLocaleString()}`}.
                </span>
              </div>
              {resultado.rawOutput && (
                <span className="text-[10px] font-mono bg-blue-200/60 px-2 py-0.5 rounded text-blue-800">
                  HL7 / ASTM Conectado
                </span>
              )}
            </div>
          )}

          {/* Tabla Dinámica de Analitos / Parámetros */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <BeakerIcon className="w-4 h-4 text-indigo-600" />
                Parámetros Analíticos y Valores de Referencia
              </h4>
              <button
                type="button"
                onClick={agregarParametro}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-100 transition"
              >
                <PlusIcon className="w-3.5 h-3.5" />
                Añadir Analito
              </button>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="p-3">Código</th>
                    <th className="p-3">Nombre del Analito</th>
                    <th className="p-3 w-28">Resultado</th>
                    <th className="p-3 w-24">Unidades</th>
                    <th className="p-3 w-36">Valores Ref.</th>
                    <th className="p-3 w-28">Flag</th>
                    <th className="p-3 w-12 text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {parametros.map((p, idx) => {
                    const esAlto = p.flag === 'Alto' || p.flag === 'H';
                    const esBajo = p.flag === 'Bajo' || p.flag === 'L';
                    const esPanico = p.flag === 'PANIC' || p.flag === 'Crítico';

                    return (
                      <tr key={idx} className="hover:bg-slate-50/60 transition">
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={p.codigoPrueba || ''}
                            onChange={(e) => handleParamChange(idx, 'codigoPrueba', e.target.value)}
                            placeholder="CÓD"
                            className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg font-mono font-bold text-slate-700 text-xs focus:ring-1 focus:ring-indigo-500"
                          />
                        </td>
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={p.nombrePrueba || ''}
                            onChange={(e) => handleParamChange(idx, 'nombrePrueba', e.target.value)}
                            placeholder="Ej. Glucosa en Suero"
                            className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-slate-800 text-xs font-semibold focus:ring-1 focus:ring-indigo-500"
                          />
                        </td>
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={p.valor || ''}
                            onChange={(e) => handleParamChange(idx, 'valor', e.target.value)}
                            placeholder="0.00"
                            className={`w-full px-2.5 py-1 rounded-lg font-mono font-black text-xs border transition ${
                              esPanico
                                ? 'bg-red-50 text-red-700 border-red-300 ring-2 ring-red-200'
                                : esAlto
                                ? 'bg-amber-50 text-amber-800 border-amber-300'
                                : esBajo
                                ? 'bg-blue-50 text-blue-800 border-blue-300'
                                : 'bg-white text-slate-800 border-slate-200'
                            }`}
                          />
                        </td>
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={p.unidades || ''}
                            onChange={(e) => handleParamChange(idx, 'unidades', e.target.value)}
                            placeholder="mg/dL"
                            className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-slate-600 text-xs font-mono"
                          />
                        </td>
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={p.rangoReferencia || ''}
                            onChange={(e) => handleParamChange(idx, 'rangoReferencia', e.target.value)}
                            placeholder="70 - 100"
                            className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-slate-600 text-xs font-mono"
                          />
                        </td>
                        <td className="p-2.5">
                          <select
                            value={p.flag || 'Normal'}
                            onChange={(e) => handleParamChange(idx, 'flag', e.target.value)}
                            className={`w-full px-2 py-1 rounded-lg text-[11px] font-bold border ${
                              esPanico
                                ? 'bg-red-100 text-red-800 border-red-300'
                                : esAlto
                                ? 'bg-amber-100 text-amber-800 border-amber-300'
                                : esBajo
                                ? 'bg-blue-100 text-blue-800 border-blue-300'
                                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            }`}
                          >
                            <option value="Normal">Normal</option>
                            <option value="Alto">Alto (H)</option>
                            <option value="Bajo">Bajo (L)</option>
                            <option value="PANIC">Pánico ⚠️</option>
                          </select>
                        </td>
                        <td className="p-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => eliminarParametro(idx)}
                            className="text-slate-400 hover:text-red-500 transition p-1"
                            title="Eliminar parámetro"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </UI.ModalGeneral>

      {/* Visor de PDF integrado */}
      <VistaPreviaModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        pdfUrl={previewUrl}
        titulo={previewTitle}
      />
    </>
  );
}
