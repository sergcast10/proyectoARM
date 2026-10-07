import React, { useState } from 'react';
import { 
  SparklesIcon, 
  ShieldCheckIcon, 
  ArrowPathIcon, 
  ChartBarIcon, 
  GlobeAltIcon, 
  CurrencyDollarIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  DocumentArrowDownIcon
} from '@heroicons/react/24/outline';
import { toast } from 'react-toastify';
import { syncFarmacosGlobalesIA } from '@/api/farmacos';
import { UI } from '@/components/ui/UI';

export default function SyncIAModal({ isOpen, onClose, onSuccess }) {
  const [ejecutandoAccion, setEjecutandoAccion] = useState(null); // 'enriquecer' | 'reabastecimiento' | 'nuevos'
  const [progreso, setProgreso] = useState(0);
  const [mensajeEstado, setMensajeEstado] = useState('');
  const [reporteReabastecimiento, setReporteReabastecimiento] = useState(null);

  if (!isOpen) return null;

  const ejecutarAccionIA = async (tipo) => {
    try {
      setEjecutandoAccion(tipo);
      setProgreso(15);
      setReporteReabastecimiento(null);

      if (tipo === 'enriquecer') {
        setMensajeEstado('Auditan do medicamentos locales sin ficha técnica...');
      } else if (tipo === 'reabastecimiento') {
        setMensajeEstado('Analizando medicamentos agotados y rotación histórica...');
      } else {
        setMensajeEstado('Conectando con repositorios farmacéuticos globales...');
      }

      const p1 = setTimeout(() => {
        setProgreso(45);
        setMensajeEstado(
          tipo === 'enriquecer' ? 'Analizando contraindicaciones y fracciones COFEPRIS con Gemini...' :
          tipo === 'reabastecimiento' ? 'Calculando costos mayoristas y margen ético de venta en México...' :
          'Extrayendo posología y presentación de nuevas moléculas...'
        );
      }, 1500);

      const p2 = setTimeout(() => {
        setProgreso(80);
        setMensajeEstado('Validando compatibilidad con el catálogo clínico...');
      }, 3500);

      const res = await syncFarmacosGlobalesIA(tipo);

      clearTimeout(p1);
      clearTimeout(p2);
      setProgreso(100);
      setMensajeEstado('¡Operación completada exitosamente!');

      setTimeout(() => {
        setEjecutandoAccion(null);

        if (tipo === 'enriquecer') {
          toast.success(res.data?.message || 'Auditoría completada exitosamente.');
          onSuccess?.();
        } else if (tipo === 'reabastecimiento') {
          setReporteReabastecimiento(res.data?.reporte);
          toast.success('Plan de reabastecimiento generado.');
        } else {
          toast.success(`Se sincronizaron ${res.data?.results || 5} nuevos fármacos globales.`);
          onSuccess?.();
        }
      }, 800);

    } catch (err) {
      console.error("Error en sincronización IA:", err);
      setEjecutandoAccion(null);
      toast.error(err.response?.data?.message || "Error al procesar con Gemini IA.");
    }
  };

  return (
    <UI.ModalGeneral
      mostrar={isOpen}
      onClose={onClose}
      titulo="Centro de Inteligencia Farmacéutica & Sync IA Global"
      tamano="4xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <span className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
            <SparklesIcon className="w-4 h-4 text-purple-600" />
            Impulsado por Google Gemini Flash (Catálogo Clínico & COFEPRIS)
          </span>
          <UI.Btn variant="secondary" onClick={onClose} type="button">
            Cerrar
          </UI.Btn>
        </div>
      }
    >
      <div className="space-y-6">

        {/* Cabecera explicativa */}
        <div className="p-5 rounded-3xl bg-gradient-to-r from-purple-900 to-indigo-950 text-white shadow-xl flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/10 text-amber-300 flex items-center justify-center font-black text-xl shadow-inner shrink-0">
              ✨
            </div>
            <div>
              <h3 className="text-base font-black uppercase tracking-tight text-white">
                Inteligencia Artificial para Farmacia & Vademécum
              </h3>
              <p className="text-xs text-purple-200 mt-0.5">
                Optimiza tus fichas técnicas, predice compras a distribuidores o incorpora moléculas globales
              </p>
            </div>
          </div>

          <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase bg-purple-500/30 text-purple-200 border border-purple-400/30">
            3 Módulos de IA Disponibles
          </span>
        </div>

        {/* Barra de progreso interactiva si hay una acción en curso */}
        {ejecutandoAccion && (
          <div className="p-6 rounded-3xl bg-white border border-purple-200 shadow-md space-y-3 animate-pulse">
            <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-purple-950">
              <span className="flex items-center gap-2">
                <ArrowPathIcon className="w-4 h-4 animate-spin text-purple-600" />
                {mensajeEstado}
              </span>
              <span className="text-purple-600">{progreso}%</span>
            </div>
            <div className="w-full h-3 bg-purple-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-purple-600 to-indigo-600 transition-all duration-300 rounded-full"
                style={{ width: `${progreso}%` }}
              />
            </div>
          </div>
        )}

        {/* 3 ACCIONES DE INTELIGENCIA CLÍNICA */}
        {!ejecutandoAccion && !reporteReabastecimiento && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Opción 1: Auditoría y Enriquecimiento */}
            <div className="p-5 rounded-3xl bg-white border border-slate-200 hover:border-purple-300 hover:shadow-lg transition-all flex flex-col justify-between space-y-4 group">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <ShieldCheckIcon className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight group-hover:text-indigo-600 transition-colors">
                  Auditoría & Enriquecimiento Clínico
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Escanea medicamentos locales que no tengan descripción o contraindicaciones, y completa automáticamente sus fichas técnicas, dosificaciones estándar y clasificación legal COFEPRIS.
                </p>
              </div>

              <button
                type="button"
                onClick={() => ejecutarAccionIA('enriquecer')}
                className="w-full py-2.5 px-4 rounded-xl bg-indigo-50 hover:bg-indigo-600 hover:text-white text-indigo-700 text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
              >
                <SparklesIcon className="w-4 h-4 text-amber-500" />
                <span>Iniciar Auditoría IA</span>
              </button>
            </div>

            {/* Opción 2: Predicción de Reabastecimiento */}
            <div className="p-5 rounded-3xl bg-white border border-slate-200 hover:border-amber-300 hover:shadow-lg transition-all flex flex-col justify-between space-y-4 group">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                  <ChartBarIcon className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight group-hover:text-amber-600 transition-colors">
                  Predicción & Precios de Mercado
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Identifica los medicamentos en nivel crítico o agotados y calcula la lista de compra sugerida a distribuidores con precios mayoristas estimados ($MXN) y margen sugerido de venta.
                </p>
              </div>

              <button
                type="button"
                onClick={() => ejecutarAccionIA('reabastecimiento')}
                className="w-full py-2.5 px-4 rounded-xl bg-amber-50 hover:bg-amber-600 hover:text-white text-amber-800 text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
              >
                <CurrencyDollarIcon className="w-4 h-4" />
                <span>Generar Plan de Compra</span>
              </button>
            </div>

            {/* Opción 3: Nuevas Moléculas Globales */}
            <div className="p-5 rounded-3xl bg-white border border-slate-200 hover:border-purple-300 hover:shadow-lg transition-all flex flex-col justify-between space-y-4 group">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
                  <GlobeAltIcon className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight group-hover:text-purple-600 transition-colors">
                  Importación de Fármacos Innovadores
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Descubre e incorpora 5 nuevas moléculas terapéuticas globales con fichas completas listas para ser prescritas por los médicos en sus recetas.
                </p>
              </div>

              <button
                type="button"
                onClick={() => ejecutarAccionIA('nuevos')}
                className="w-full py-2.5 px-4 rounded-xl bg-purple-50 hover:bg-purple-600 hover:text-white text-purple-700 text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
              >
                <SparklesIcon className="w-4 h-4 text-purple-500" />
                <span>Sincronizar Moléculas</span>
              </button>
            </div>

          </div>
        )}

        {/* 📊 TABLA RESULTADOS: REPORTE DE REABASTECIMIENTO GENERADO POR IA */}
        {reporteReabastecimiento && (
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
                  <ChartBarIcon className="w-5 h-5 text-amber-600" />
                  Plan de Reabastecimiento Sugerido por IA
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  {reporteReabastecimiento.resumenGeneral || 'Estimación de pedidos a distribuidores farmacéuticos en México.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setReporteReabastecimiento(null)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold cursor-pointer"
              >
                ← Volver a Opciones
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[10px] font-black uppercase text-slate-400 tracking-wider border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-4">Medicamento</th>
                      <th className="py-3 px-4 text-center">Prioridad</th>
                      <th className="py-3 px-4 text-center">Cant. Sugerida</th>
                      <th className="py-3 px-4">Costo Estimado</th>
                      <th className="py-3 px-4">Venta Sugerida</th>
                      <th className="py-3 px-4">Justificación Clínica</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reporteReabastecimiento.planReabastecimiento?.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4">
                          <span className="font-bold text-slate-800 block">{item.nombreComercial}</span>
                          <span className="text-[10px] text-slate-400">{item.nombreGenerico}</span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            item.prioridad === 'critica' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                            item.prioridad === 'alta' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                            'bg-blue-50 text-blue-700 border border-blue-200'
                          }`}>
                            {item.prioridad}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-slate-800">
                          {item.cantidadSugeridaPedir} uds
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-600">
                          ${item.costoEstimadoUnitarioMXN || 0} MXN
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-emerald-600">
                          ${item.precioVentaSugeridoMXN || 0} MXN
                        </td>
                        <td className="py-3 px-4 text-[11px] text-slate-600 max-w-xs leading-relaxed">
                          {item.justificacion}
                          {item.alertaDesabasto && item.alertaDesabasto !== 'Normal' && (
                            <span className="block text-[10px] text-rose-600 font-bold mt-0.5">
                              ⚠️ {item.alertaDesabasto}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

      </div>
    </UI.ModalGeneral>
  );
}
