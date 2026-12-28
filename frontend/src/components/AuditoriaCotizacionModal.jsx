import React, { useState, useEffect } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import { 
  ShieldCheckIcon,
  ClockIcon,
  UserCircleIcon,
  DocumentTextIcon,
  PencilSquareIcon,
  CheckBadgeIcon,
  LockClosedIcon,
  LockOpenIcon,
  EnvelopeIcon,
  ChatBubbleLeftRightIcon,
  XCircleIcon,
  PlusCircleIcon,
  BanknotesIcon,
  ArrowPathIcon,
  PrinterIcon,
  InformationCircleIcon,
  ChevronDownIcon,
  BuildingOffice2Icon,
  ScaleIcon
} from '@heroicons/react/24/outline';
import { obtenerAuditoriaCotizacion } from '@/api/cotizaciones';
import { UI } from '@/components/ui/UI';

export default function AuditoriaCotizacionModal({ isOpen, onClose, cotizacionId, cotizacionFolio }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [eventoExpandido, setEventoExpandido] = useState(null);

  useEffect(() => {
    if (isOpen && cotizacionId) {
      cargarAuditoria(cotizacionId);
    } else {
      setData(null);
      setEventoExpandido(null);
    }
  }, [isOpen, cotizacionId]);

  const cargarAuditoria = async (id) => {
    setLoading(true);
    try {
      const res = await obtenerAuditoriaCotizacion(id);
      setData(res.data?.data || null);
    } catch (err) {
      console.error('Error al cargar auditoría:', err);
      toast.error('No se pudo cargar el historial de auditoría');
    } finally {
      setLoading(false);
    }
  };

  const getBadgeEstado = (estado) => {
    switch (estado) {
      case 'facturada':
        return <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">Facturada SAT</span>;
      case 'validada':
        return <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">Validada / Bloqueada</span>;
      case 'cancelada':
        return <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">Cancelada</span>;
      default:
        return <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">Borrador en Edición</span>;
    }
  };

  const getEventoConfig = (accion) => {
    switch (accion) {
      case 'CREACION':
        return {
          icon: PlusCircleIcon,
          colorBg: 'bg-emerald-500',
          textColor: 'text-emerald-700',
          borderColor: 'border-emerald-200',
          badgeBg: 'bg-emerald-50',
          titulo: 'Cotización Emitida'
        };
      case 'MODIFICACION':
        return {
          icon: PencilSquareIcon,
          colorBg: 'bg-amber-500',
          textColor: 'text-amber-700',
          borderColor: 'border-amber-200',
          badgeBg: 'bg-amber-50',
          titulo: 'Modificación de Datos / Precios'
        };
      case 'VALIDACION':
        return {
          icon: LockClosedIcon,
          colorBg: 'bg-indigo-600',
          textColor: 'text-indigo-700',
          borderColor: 'border-indigo-200',
          badgeBg: 'bg-indigo-50',
          titulo: 'Validación Oficial (Bloqueo Legal)'
        };
      case 'DESVALIDACION':
        return {
          icon: LockOpenIcon,
          colorBg: 'bg-orange-500',
          textColor: 'text-orange-700',
          borderColor: 'border-orange-200',
          badgeBg: 'bg-orange-50',
          titulo: 'Desbloqueo de Seguridad'
        };
      case 'ENVIO_CORREO':
        return {
          icon: EnvelopeIcon,
          colorBg: 'bg-sky-500',
          textColor: 'text-sky-700',
          borderColor: 'border-sky-200',
          badgeBg: 'bg-sky-50',
          titulo: 'Envío por Correo Electrónico'
        };
      case 'ENVIO_WHATSAPP':
        return {
          icon: ChatBubbleLeftRightIcon,
          colorBg: 'bg-emerald-600',
          textColor: 'text-emerald-700',
          borderColor: 'border-emerald-200',
          badgeBg: 'bg-emerald-50',
          titulo: 'Envío por WhatsApp Oficial'
        };
      case 'CANCELACION':
        return {
          icon: XCircleIcon,
          colorBg: 'bg-rose-600',
          textColor: 'text-rose-700',
          borderColor: 'border-rose-200',
          badgeBg: 'bg-rose-50',
          titulo: 'Cancelación Clínica'
        };
      default:
        return {
          icon: DocumentTextIcon,
          colorBg: 'bg-slate-500',
          textColor: 'text-slate-700',
          borderColor: 'border-slate-200',
          badgeBg: 'bg-slate-50',
          titulo: accion
        };
    }
  };

  const historialFiltrado = (data?.historial || []).filter(evento => {
    if (filtroTipo === 'todos') return true;
    if (filtroTipo === 'cambios') return evento.accion === 'MODIFICACION' || evento.accion === 'CREACION';
    if (filtroTipo === 'envios') return evento.accion === 'ENVIO_CORREO' || evento.accion === 'ENVIO_WHATSAPP';
    if (filtroTipo === 'seguridad') return evento.accion === 'VALIDACION' || evento.accion === 'DESVALIDACION' || evento.accion === 'CANCELACION';
    return true;
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <UI.ModalGeneral
      isOpen={isOpen}
      onClose={onClose}
      title="Expediente de Auditoría Clínica"
      subtitle={`Trazabilidad e historial inmutable de la cotización ${data?.folio || cotizacionFolio || ''}`}
      size="3xl"
    >
      <div className="space-y-6">
        {/* 🏷️ Banner Superior con Metadatos del Documento */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600/10 border border-indigo-200 flex items-center justify-center text-indigo-600 shrink-0">
                <ShieldCheckIcon className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-black text-sm text-slate-900">{data?.folio || 'COT-N/A'}</span>
                  {data && getBadgeEstado(data.estado)}
                </div>
                <h3 className="text-base font-black text-slate-800 flex items-center gap-1.5 mt-0.5">
                  <BuildingOffice2Icon className="w-4 h-4 text-slate-400" />
                  {data?.cliente || 'Cargando...'}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-6">
              <div className="text-right">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Total Cotizado</span>
                <span className="text-xl font-black text-indigo-600 font-mono">
                  ${Number(data?.total || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="text-right pl-4 border-l border-slate-200">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Eventos Auditados</span>
                <span className="text-xl font-black text-slate-700">
                  {data?.historial?.length || 0}
                </span>
              </div>
            </div>
          </div>

          {/* Si está cancelada, mostrar el motivo destacado */}
          {data?.estado === 'cancelada' && (
            <div className="mt-4 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-start gap-2.5">
              <XCircleIcon className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-xs">
                <span className="font-black uppercase tracking-wider block">Motivo de Cancelación Registrado:</span>
                <p className="mt-0.5 text-rose-900 font-semibold">{data.motivoCancelacion || 'Cancelada sin justificación adicional'}</p>
                {data.fechaCancelacion && (
                  <span className="text-[10px] text-rose-500 block mt-1">
                    Registrada el {new Date(data.fechaCancelacion).toLocaleString('es-MX')}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 🎛️ Filtros de Eventos en el Historial */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200/60">
            {[
              { id: 'todos', label: `Todos (${data?.historial?.length || 0})` },
              { id: 'cambios', label: '✏️ Cambios / Precios' },
              { id: 'envios', label: '📤 Envíos' },
              { id: 'seguridad', label: '🔒 Validaciones & Cancelaciones' }
            ].map(f => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltroTipo(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  filtroTipo === f.id
                    ? 'bg-white text-indigo-600 shadow-2xs font-black'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => cotizacionId && cargarAuditoria(cotizacionId)}
              disabled={loading}
              className="p-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-indigo-600 transition-colors"
              title="Refrescar auditoría"
            >
              <ArrowPathIcon className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors"
              title="Imprimir bitácora para expediente"
            >
              <PrinterIcon className="w-4 h-4 text-slate-500" />
              <span>Imprimir</span>
            </button>
          </div>
        </div>

        {/* ⏳ Línea de Tiempo (Timeline de Auditoría) */}
        <div className="relative border-l-2 border-slate-200 ml-4 pl-6 space-y-6 max-h-[500px] overflow-y-auto custom-scrollbar pr-2 py-2">
          {loading ? (
            <div className="py-12 text-center text-slate-400">
              <ArrowPathIcon className="w-8 h-8 animate-spin mx-auto text-indigo-600 mb-2" />
              <p className="text-xs font-bold uppercase tracking-wider">Consultando cadena de auditoría...</p>
            </div>
          ) : historialFiltrado.length === 0 ? (
            <div className="py-12 text-center text-slate-400 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
              <InformationCircleIcon className="w-8 h-8 mx-auto text-slate-300 mb-1" />
              <p className="text-xs font-bold text-slate-500">No se encontraron eventos con el filtro seleccionado</p>
            </div>
          ) : (
            historialFiltrado.map((evento, idx) => {
              const config = getEventoConfig(evento.accion);
              const Icon = config.icon;
              const isExpanded = eventoExpandido === idx;

              return (
                <div key={idx} className="relative group">
                  {/* Punto en la línea de tiempo */}
                  <span className={`absolute -left-[35px] top-1 w-6 h-6 rounded-full ${config.colorBg} text-white flex items-center justify-center ring-4 ring-white shadow-xs`}>
                    <Icon className="w-3.5 h-3.5" />
                  </span>

                  {/* Tarjeta de Evento */}
                  <div className={`p-4 rounded-2xl border transition-all ${
                    isExpanded 
                      ? `${config.borderColor} bg-white shadow-md` 
                      : 'border-slate-200 bg-white hover:border-slate-300 shadow-2xs'
                  }`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider ${config.badgeBg} ${config.textColor} border ${config.borderColor}`}>
                            {config.titulo}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">
                            {new Date(evento.fecha).toLocaleDateString('es-MX', { 
                              day: '2-digit', 
                              month: 'short', 
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit'
                            })}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-800 leading-snug">{evento.descripcion}</p>
                      </div>

                      {/* Autor y Rol */}
                      <div className="text-right text-[11px] font-medium text-slate-500 flex items-center gap-1.5 shrink-0">
                        <UserCircleIcon className="w-4 h-4 text-slate-400" />
                        <span className="font-bold text-slate-700">{evento.usuarioNombre || 'Sistema'}</span>
                        {evento.usuarioRol && (
                          <span className="px-1.5 py-0.2 bg-slate-100 rounded text-[9px] font-mono text-slate-500 uppercase">
                            {evento.usuarioRol}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Justificación / Motivo */}
                    {evento.motivo && (
                      <div className="mt-2.5 p-2.5 bg-slate-50 border border-slate-200/80 rounded-xl text-xs text-slate-700">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Justificación Clínica:</span>
                        <p className="font-semibold italic text-slate-800 mt-0.5">"{evento.motivo}"</p>
                      </div>
                    )}

                    {/* Detección de Cambios / Diffs de Productos */}
                    {evento.detalles && (
                      <div className="mt-3 pt-3 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => setEventoExpandido(isExpanded ? null : idx)}
                          className="flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
                        >
                          <span>{isExpanded ? 'Ocultar detalles técnicos y cambios' : 'Ver desglose técnico y comparativo antes/después'}</span>
                          <ChevronDownIcon className={`w-3.5 h-3.5 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                        </button>

                        <AnimatePresence>
                          {isExpanded && (
                            <Motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.2 }}
                              className="mt-3 space-y-3 overflow-hidden"
                            >
                              {/* Cambios de Totales */}
                              {evento.detalles.cambiosPrincipales && evento.detalles.cambiosPrincipales.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                  {evento.detalles.cambiosPrincipales.map((c, i) => (
                                    <div key={i} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                                      <span className="font-bold text-slate-500">{c.campo}:</span>
                                      <div className="flex items-center gap-2 font-mono">
                                        <span className="text-rose-600 line-through">{c.anterior}</span>
                                        <span>➔</span>
                                        <span className="text-emerald-700 font-black">{c.nuevo}</span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* Servicios / Estudios Modificados */}
                              {evento.detalles.diffProductos?.cambiosDetalle && evento.detalles.diffProductos.cambiosDetalle.length > 0 && (
                                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">Modificaciones en Estudios y Precios:</span>
                                  {evento.detalles.diffProductos.cambiosDetalle.map((linea, lIdx) => (
                                    <div 
                                      key={lIdx} 
                                      className={`p-1.5 rounded-lg text-xs font-mono font-medium ${
                                        linea.startsWith('+') ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' :
                                        linea.startsWith('-') ? 'bg-rose-50 text-rose-800 border border-rose-200' :
                                        'bg-amber-50 text-amber-800 border border-amber-200'
                                      }`}
                                    >
                                      {linea}
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* Snapshot de Productos al Crearse */}
                              {evento.detalles.productos && (
                                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1 text-xs">
                                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">Estudios Presupuestados ({evento.detalles.productos.length}):</span>
                                  <div className="space-y-1 max-h-36 overflow-y-auto custom-scrollbar pr-1">
                                    {evento.detalles.productos.map((prod, pIdx) => (
                                      <div key={pIdx} className="flex justify-between items-center text-xs py-1 border-b border-slate-100 last:border-0 font-medium">
                                        <span className="text-slate-700 truncate pr-2">• {prod.servicio} (x{prod.cantidad})</span>
                                        <span className="font-mono font-bold text-slate-900">${prod.total?.toLocaleString('es-MX')}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* IP y Metadatos de red */}
                              <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono pt-1">
                                <span>Dirección IP: {evento.ip || '127.0.0.1'}</span>
                                <span>ID Evento: #{idx + 1}</span>
                              </div>
                            </Motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* 📋 Footer Informativo */}
        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <ScaleIcon className="w-4 h-4 text-slate-400" />
            <span>Auditoría de grado clínico. Todos los cambios quedan sellados con marca de tiempo.</span>
          </div>
          <UI.Btn
            variant="secondary"
            onClick={onClose}
          >
            Cerrar Expediente
          </UI.Btn>
        </div>
      </div>
    </UI.ModalGeneral>
  );
}
