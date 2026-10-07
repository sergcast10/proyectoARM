import React, { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { 
  CheckCircleIcon, 
  ExclamationTriangleIcon, 
  SparklesIcon, 
  ArchiveBoxIcon, 
  ClockIcon, 
  CalendarDaysIcon,
  UserIcon,
  DocumentCheckIcon,
  MagnifyingGlassIcon,
  ShieldCheckIcon,
  XMarkIcon,
  MapPinIcon
} from '@heroicons/react/24/outline';
import { listarRecetas } from '@/api/recetas';
import { dispensarReceta, listarFarmacos } from '@/api/farmacos';
import { UI } from '@/components/ui/UI';
import LocalizadorFarmaciasModal from './LocalizadorFarmaciasModal';

export default function DispensacionModal({ isOpen, onClose, onDispensada, recetaInicial = null }) {
  const [recetasPendientes, setRecetasPendientes] = useState([]);
  const [farmacosCatalogo, setFarmacosCatalogo] = useState([]);
  const [recetaSeleccionada, setRecetaSeleccionada] = useState(recetaInicial);
  const [cantidades, setCantidades] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [farmacoParaLocalizar, setFarmacoParaLocalizar] = useState(null);

  useEffect(() => {
    if (isOpen) {
      cargarDatos();
      if (recetaInicial) {
        setRecetaSeleccionada(recetaInicial);
        inicializarCantidades(recetaInicial);
      }
    } else {
      setRecetaSeleccionada(null);
      setCantidades({});
      setSearchTerm('');
    }
  }, [isOpen, recetaInicial]);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [resRecetas, resFarmacos] = await Promise.all([
        listarRecetas(),
        listarFarmacos(true)
      ]);
      const todas = resRecetas.data?.data || [];
      // Filtrar recetas que no estén surtidas totalmente
      const pendientes = todas.filter(r => r.estadoDispensacion !== 'surtida');
      setRecetasPendientes(pendientes);
      setFarmacosCatalogo(resFarmacos.data?.data || []);
    } catch (err) {
      console.error(err);
      toast.error("Error al cargar datos de farmacia");
    } finally {
      setLoading(false);
    }
  };

  const inicializarCantidades = (receta) => {
    if (!receta?.medicamentos) return;
    const inicial = {};
    receta.medicamentos.forEach((m, idx) => {
      inicial[m._id || idx] = 1; // 1 empaque por defecto
    });
    setCantidades(inicial);
  };

  const handleSeleccionarReceta = (r) => {
    setRecetaSeleccionada(r);
    inicializarCantidades(r);
  };

  const handleCantidadChange = (id, val) => {
    const num = Math.max(1, parseInt(val) || 1);
    setCantidades(prev => ({ ...prev, [id]: num }));
  };

  // Comparar medicamentos prescritos con inventario y lotes FEFO
  const analisisFEFO = useMemo(() => {
    if (!recetaSeleccionada?.medicamentos) return [];
    const hoy = new Date();

    return recetaSeleccionada.medicamentos.map((med, idx) => {
      const idKey = med._id || idx;
      const cantSolicitada = cantidades[idKey] || 1;

      // Buscar fármaco en catálogo
      const farmaco = farmacosCatalogo.find(f => {
        if (med.claveInsumo && f.claveInsumo === med.claveInsumo) return true;
        const nombreMed = med.nombre.toLowerCase().trim();
        return f.nombreComercial.toLowerCase().includes(nombreMed) || 
               f.nombreGenerico.toLowerCase().includes(nombreMed) ||
               nombreMed.includes(f.nombreComercial.toLowerCase());
      });

      if (!farmaco) {
        return {
          med,
          farmaco: null,
          disponible: false,
          stockActual: 0,
          lotesFEFO: [],
          mensaje: "Fármaco no disponible en el inventario actual de farmacia."
        };
      }

      // Ordenar lotes por FEFO (más próximo a caducar primero)
      const lotesValidos = (farmaco.lotes || [])
        .filter(l => l.activo !== false && l.cantidad > 0 && new Date(l.fechaCaducidad) >= hoy)
        .sort((a, b) => new Date(a.fechaCaducidad) - new Date(b.fechaCaducidad));

      let restante = cantSolicitada;
      const lotesSeleccionados = [];

      for (const l of lotesValidos) {
        if (restante <= 0) break;
        const tomar = Math.min(l.cantidad, restante);
        lotesSeleccionados.push({
          numeroLote: l.numeroLote,
          fechaCaducidad: l.fechaCaducidad,
          cantidadADescontar: tomar,
          stockLote: l.cantidad
        });
        restante -= tomar;
      }

      const tieneStock = farmaco.stockActual >= cantSolicitada;

      return {
        med,
        farmaco,
        disponible: tieneStock,
        stockActual: farmaco.stockActual,
        cantSolicitada,
        lotesFEFO: lotesSeleccionados,
        coberturaCompleta: restante === 0,
        mensaje: tieneStock 
          ? (lotesSeleccionados.length > 0 ? "Stock verificado con asignación FEFO." : "Stock general disponible.") 
          : `Stock insuficiente (Disponible: ${farmaco.stockActual}, Requerido: ${cantSolicitada})`
      };
    });
  }, [recetaSeleccionada, farmacosCatalogo, cantidades]);

  const puedeDispensar = useMemo(() => {
    if (!recetaSeleccionada || analisisFEFO.length === 0) return false;
    return analisisFEFO.some(a => a.disponible);
  }, [recetaSeleccionada, analisisFEFO]);

  const handleDispensar = async () => {
    if (!recetaSeleccionada) return;

    const confirm = await Swal.fire({
      title: '¿Confirmar Surtido en Farmacia?',
      html: `
        <div class="text-left text-sm text-slate-600 space-y-2">
          <p><strong>Paciente:</strong> ${recetaSeleccionada.paciente?.nombre || ''} ${recetaSeleccionada.paciente?.apellidoPaterno || ''}</p>
          <p><strong>Método de Salida:</strong> <span class="text-indigo-600 font-bold">FEFO (Lotes más próximos a caducar)</span></p>
          <p class="text-xs text-slate-400">Los lotes asignados se descontarán y se registrará la salida en el Kardex.</p>
        </div>
      `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#4f46e5',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, Surtir Fármacos',
      cancelButtonText: 'Cancelar'
    });

    if (!confirm.isConfirmed) return;

    setProcesando(true);
    try {
      const itemsPayload = analisisFEFO
        .filter(a => a.disponible)
        .map(a => ({
          medicamentoId: String(a.med._id),
          nombre: a.med.nombre,
          cantidad: a.cantSolicitada
        }));

      const res = await dispensarReceta({
        recetaId: recetaSeleccionada._id,
        medicamentosADispensar: itemsPayload
      });

      await Swal.fire({
        title: '¡Receta Surtida!',
        text: `Se han descontado las piezas mediante FEFO y registrado en el Kardex hospitalario. Estado: ${res.data?.data?.estadoDispensacion?.toUpperCase()}`,
        icon: 'success',
        confirmButtonColor: '#4f46e5'
      });

      if (onDispensada) onDispensada();
      onClose();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Error al dispensar la receta");
    } finally {
      setProcesando(false);
    }
  };

  const recetasFiltradas = useMemo(() => {
    if (!searchTerm) return recetasPendientes;
    const term = searchTerm.toLowerCase();
    return recetasPendientes.filter(r => 
      r.paciente?.nombre?.toLowerCase().includes(term) ||
      r.paciente?.apellidoPaterno?.toLowerCase().includes(term) ||
      r.hashValidacion?.toLowerCase().includes(term) ||
      r.diagnostico?.toLowerCase().includes(term)
    );
  }, [recetasPendientes, searchTerm]);

  return (
    <UI.ModalGeneral
      isOpen={isOpen}
      onClose={onClose}
      title="Dispensación y Surtido de Recetas (FEFO)"
      subtitle="Entrega de fármacos con descuento automático del lote más próximo a caducar"
      size="2xl"
    >
      <div className="space-y-6">
        {/* Selector de Receta si no hay una preseleccionada fija */}
        {!recetaInicial && (
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <MagnifyingGlassIcon className="w-4 h-4 text-indigo-500" />
                Buscar Receta Pendiente de Surtir:
              </label>
              {recetaSeleccionada && (
                <button
                  type="button"
                  onClick={() => setRecetaSeleccionada(null)}
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-bold cursor-pointer"
                >
                  Cambiar receta
                </button>
              )}
            </div>

            {!recetaSeleccionada ? (
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Buscar por paciente, folio o diagnóstico..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />

                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                  {loading ? (
                    <p className="text-xs text-slate-400 py-4 text-center">Cargando recetas pendientes...</p>
                  ) : recetasFiltradas.length > 0 ? (
                    recetasFiltradas.map(r => (
                      <div
                        key={r._id}
                        onClick={() => handleSeleccionarReceta(r)}
                        className="p-3 bg-white hover:bg-indigo-50/70 border border-slate-200/80 hover:border-indigo-300 rounded-xl cursor-pointer transition-all flex items-center justify-between gap-3 shadow-xs"
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                            <UserIcon className="w-3.5 h-3.5 text-indigo-500" />
                            {r.paciente?.nombre} {r.paciente?.apellidoPaterno || ''}
                          </p>
                          <p className="text-[10px] text-slate-500 italic mt-0.5">
                            Diag: {r.diagnostico || 'Consulta general'} • {r.medicamentos?.length || 0} fármacos
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-bold uppercase">
                            {r.estadoDispensacion || 'Pendiente'}
                          </span>
                          <p className="text-[9px] text-slate-400 mt-1">
                            {new Date(r.fecha).toLocaleDateString('es-MX')}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 py-4 text-center">No hay recetas pendientes que coincidan con la búsqueda.</p>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        )}

        {/* Ficha de la Receta Seleccionada y Análisis FEFO */}
        {recetaSeleccionada && (
          <div className="space-y-4">
            {/* Header de Paciente y Folio */}
            <div className="bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-transparent p-4 rounded-2xl border border-indigo-100 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 block">
                  Folio: {recetaSeleccionada.hashValidacion?.slice(0, 12) || String(recetaSeleccionada._id).slice(-8)}
                </span>
                <h4 className="text-sm font-black text-slate-800 flex items-center gap-2 mt-0.5">
                  <UserIcon className="w-4 h-4 text-indigo-600" />
                  {recetaSeleccionada.paciente?.nombre} {recetaSeleccionada.paciente?.apellidoPaterno || ''}
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  <strong>Médico:</strong> {recetaSeleccionada.medico?.nombre || 'Dr. Médico'} • <strong>Diagnóstico:</strong> {recetaSeleccionada.diagnostico || 'Clínico'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className={`px-3 py-1 text-xs font-black rounded-full border ${
                  recetaSeleccionada.estadoDispensacion === 'surtida' 
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                    : recetaSeleccionada.estadoDispensacion === 'parcial'
                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}>
                  {recetaSeleccionada.estadoDispensacion?.toUpperCase() || 'PENDIENTE'}
                </span>
              </div>
            </div>

            {/* Lista de Fármacos con Asignación FEFO */}
            <div className="space-y-3">
              <h5 className="text-xs font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <SparklesIcon className="w-4 h-4 text-indigo-500" />
                Prescripciones y Asignación de Lotes FEFO:
              </h5>

              <div className="space-y-2">
                {analisisFEFO.map((item, idx) => {
                  const idKey = item.med._id || idx;
                  return (
                    <div 
                      key={idKey}
                      className={`p-4 rounded-2xl border transition-all ${
                        item.disponible 
                          ? 'bg-white border-slate-200 shadow-xs' 
                          : 'bg-rose-50/50 border-rose-200'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex-1 min-w-[240px]">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-slate-800">{item.med.nombre}</span>
                            {item.farmaco && (
                              <span className="text-[10px] px-2 py-0.5 bg-indigo-50 text-indigo-700 font-semibold rounded-full border border-indigo-100">
                                {item.farmaco.presentacion}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            <strong>Indicaciones:</strong> {item.med.dosis} • {item.med.frecuencia} • {item.med.duracion}
                          </p>
                        </div>

                        {/* Cantidad a dispensar */}
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1.5">
                            <label className="text-[10px] font-black uppercase text-slate-400">Cantidad:</label>
                            <input 
                              type="number"
                              min="1"
                              value={item.cantSolicitada}
                              onChange={(e) => handleCantidadChange(idKey, e.target.value)}
                              className="w-16 text-center text-xs font-bold py-1 px-2 border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                            />
                          </div>

                          <div className="text-right">
                            <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md border ${
                              item.disponible 
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                                : 'bg-rose-100 text-rose-700 border-rose-200'
                            }`}>
                              {item.disponible ? `Stock: ${item.stockActual}` : 'Agotado'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Desglose de Lotes FEFO */}
                      {item.lotesFEFO && item.lotesFEFO.length > 0 ? (
                        <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider flex items-center gap-1">
                            <ShieldCheckIcon className="w-3.5 h-3.5 text-indigo-500" />
                            Lote(s) FEFO asignados:
                          </span>
                          {item.lotesFEFO.map((lote, lIdx) => (
                            <span 
                              key={lIdx}
                              className="text-[11px] font-mono px-2.5 py-1 bg-indigo-50/80 text-indigo-800 rounded-lg border border-indigo-200/60 flex items-center gap-1.5"
                            >
                              <ArchiveBoxIcon className="w-3 h-3 text-indigo-600" />
                              <strong>Lote {lote.numeroLote}:</strong> -{lote.cantidadADescontar} ud(s)
                              <span className="text-[9px] text-indigo-500 font-sans">
                                (Cad: {new Date(lote.fechaCaducidad).toLocaleDateString('es-MX')})
                              </span>
                            </span>
                          ))}
                        </div>
                      ) : (
                        <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2 text-[11px] text-rose-600 font-medium">
                          <div className="flex items-center gap-1">
                            <ExclamationTriangleIcon className="w-3.5 h-3.5 shrink-0" />
                            {item.mensaje}
                          </div>
                          <button
                            type="button"
                            onClick={() => setFarmacoParaLocalizar(item.farmaco || { nombreComercial: item.med.nombre })}
                            className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold rounded-lg border border-purple-200 transition-colors flex items-center gap-1 cursor-pointer"
                            title="Buscar en farmacias externas en México y Google Maps"
                          >
                            <MapPinIcon className="w-3 h-3 text-purple-600" />
                            <span>📍 Localizar en Farmacias</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Botón de Dispensación */}
            <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all cursor-pointer"
              >
                Cerrar
              </button>

              <UI.Btn
                variant="primary"
                icon={DocumentCheckIcon}
                disabled={!puedeDispensar || procesando}
                onClick={handleDispensar}
              >
                {procesando ? 'Descontando Lotes FEFO...' : 'Surtir Receta en Farmacia'}
              </UI.Btn>
            </div>
          </div>
        )}
      </div>

      {/* 📍 Modal Localizador Externo de Medicamentos */}
      <LocalizadorFarmaciasModal
        isOpen={Boolean(farmacoParaLocalizar)}
        onClose={() => setFarmacoParaLocalizar(null)}
        farmaco={farmacoParaLocalizar}
      />
    </UI.ModalGeneral>
  );
}
