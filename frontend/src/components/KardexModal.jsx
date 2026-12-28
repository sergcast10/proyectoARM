import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { 
  ClockIcon, 
  ArrowUpRightIcon, 
  ArrowDownLeftIcon, 
  DocumentTextIcon, 
  ArchiveBoxIcon, 
  ExclamationTriangleIcon,
  UserIcon,
  CalendarDaysIcon
} from '@heroicons/react/24/outline';
import { obtenerKardexFarmaco } from '@/api/farmacos';
import { UI } from '@/components/ui/UI';

export default function KardexModal({ isOpen, onClose, farmaco }) {
  const [movimientos, setMovimientos] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && farmaco?._id) {
      cargarKardex(farmaco._id);
    } else {
      setMovimientos([]);
    }
  }, [isOpen, farmaco]);

  const cargarKardex = async (id) => {
    setLoading(true);
    try {
      const res = await obtenerKardexFarmaco(id);
      setMovimientos(res.data?.data || []);
    } catch (err) {
      console.error(err);
      toast.error("Error al cargar el Kardex del fármaco");
    } finally {
      setLoading(false);
    }
  };

  const getBadgeTipo = (tipo) => {
    switch (tipo) {
      case 'ENTRADA_COMPRA':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
            <ArrowDownLeftIcon className="w-3 h-3 text-emerald-600" />
            Entrada / Compra
          </span>
        );
      case 'DISPENSACION_RECETA':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1">
            <DocumentTextIcon className="w-3 h-3 text-indigo-600" />
            Salida Receta
          </span>
        );
      case 'MERMA_CADUCIDAD':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1">
            <ExclamationTriangleIcon className="w-3 h-3 text-rose-600" />
            Merma Caducidad
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1">
            <ClockIcon className="w-3 h-3 text-amber-600" />
            Ajuste Manual
          </span>
        );
    }
  };

  return (
    <UI.ModalGeneral
      isOpen={isOpen}
      onClose={onClose}
      title={`Kardex de Inventario — ${farmaco?.nombreComercial || 'Fármaco'}`}
      subtitle={`${farmaco?.nombreGenerico || ''} • Presentación: ${farmaco?.presentacion || ''}`}
      size="2xl"
    >
      <div className="space-y-4">
        {/* Header Resumen del Fármaco */}
        <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Stock Actual en Almacén</span>
            <h4 className="text-2xl font-black text-slate-800 flex items-center gap-2">
              <ArchiveBoxIcon className="w-6 h-6 text-indigo-600" />
              {farmaco?.stockActual ?? 0} <span className="text-xs font-normal text-slate-500">unidades disponibles</span>
            </h4>
          </div>

          <div className="text-right">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total de Movimientos</span>
            <p className="text-lg font-black text-indigo-600">{movimientos.length}</p>
          </div>
        </div>

        {/* Tabla de Movimientos del Kardex */}
        <div className="max-h-96 overflow-y-auto rounded-2xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100/80 text-[10px] font-black uppercase text-slate-500 tracking-wider sticky top-0 backdrop-blur-md">
              <tr>
                <th className="py-2.5 px-3">Fecha y Hora</th>
                <th className="py-2.5 px-3">Tipo Movimiento</th>
                <th className="py-2.5 px-3">Lote</th>
                <th className="py-2.5 px-3 text-center">Cant.</th>
                <th className="py-2.5 px-3 text-center">Saldo</th>
                <th className="py-2.5 px-3">Folio / Motivo</th>
                <th className="py-2.5 px-3">Usuario</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Cargando historial de movimientos...
                  </td>
                </tr>
              ) : movimientos.length > 0 ? (
                movimientos.map((m) => {
                  const esEntrada = m.cantidad > 0;
                  return (
                    <tr key={m._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">
                        {new Date(m.createdAt).toLocaleDateString('es-MX', { 
                          day: '2-digit', 
                          month: 'short', 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {getBadgeTipo(m.tipo)}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-700">
                        {m.numeroLote || 'General'}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold whitespace-nowrap">
                        <span className={esEntrada ? 'text-emerald-600' : 'text-rose-600'}>
                          {esEntrada ? `+${m.cantidad}` : m.cantidad}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-black text-slate-800 whitespace-nowrap">
                        {m.stockPosterior}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 max-w-[180px] truncate" title={m.motivo || m.folioReceta}>
                        {m.folioReceta ? (
                          <span className="font-mono text-indigo-600 font-bold">Folio: {m.folioReceta}</span>
                        ) : (
                          m.motivo || 'Movimiento de inventario'
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                        {m.usuarioNombre || 'Personal'}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No hay movimientos registrados en el Kardex para este fármaco.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all cursor-pointer"
          >
            Cerrar Kardex
          </button>
        </div>
      </div>
    </UI.ModalGeneral>
  );
}
