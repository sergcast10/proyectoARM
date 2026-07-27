import React, { useState, useMemo } from 'react';
import { 
  ChevronLeftIcon, 
  ChevronRightIcon, 
  CalendarIcon, 
  ClockIcon, 
  UserIcon, 
  CheckCircleIcon, 
  XCircleIcon,
  FunnelIcon,
  PlusIcon
} from '@heroicons/react/24/outline';
import { UIClasses } from '@/styles/UIClasses';
import { UI } from '@/components/ui/UI';

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const DIAS_SEMANA = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export default function CitasCalendario({ 
  citas = [], 
  medicos = [], 
  rol = 'paciente',
  onStatusChange,
  onAgendarConMedico 
}) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [medicoFilter, setMedicoFilter] = useState('todos');
  const [selectedCitaDetail, setSelectedCitaDetail] = useState(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Navegación de Meses
  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDate(today);
  };

  // Cálculo de los días a mostrar en la matriz mensual (incluye relleno del mes anterior/siguiente)
  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);

    const startingDayOfWeek = firstDayOfMonth.getDay(); // 0 (Dom) a 6 (Sáb)
    const daysInMonth = lastDayOfMonth.getDate();

    const days = [];

    // Días del mes anterior
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      days.push({
        date: new Date(year, month - 1, prevMonthLastDay - i),
        isCurrentMonth: false,
        isPrevMonth: true
      });
    }

    // Días del mes actual
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({
        date: new Date(year, month, i),
        isCurrentMonth: true
      });
    }

    // Días del mes siguiente para completar 35 o 42 celdas
    const totalCells = days.length > 35 ? 42 : 35;
    const nextDaysNeeded = totalCells - days.length;
    for (let i = 1; i <= nextDaysNeeded; i++) {
      days.push({
        date: new Date(year, month + 1, i),
        isCurrentMonth: false,
        isNextMonth: true
      });
    }

    return days;
  }, [year, month]);

  // Filtrado de citas por médico seleccionado
  const citasFiltradas = useMemo(() => {
    return citas.filter(c => {
      if (medicoFilter === 'todos') return true;
      const medicoId = typeof c.medico === 'object' ? c.medico?._id : c.medico;
      return medicoId === medicoFilter;
    });
  }, [citas, medicoFilter]);

  // Agrupación de citas por fecha (formato YYYY-MM-DD)
  const citasPorFecha = useMemo(() => {
    const map = {};
    citasFiltradas.forEach(c => {
      if (!c.fechaHora) return;
      const dateObj = new Date(c.fechaHora);
      const key = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`;
      if (!map[key]) map[key] = [];
      map[key].push(c);
    });
    return map;
  }, [citasFiltradas]);

  // Obtener citas del día seleccionado
  const selectedDateKey = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`;
  const citasDelDiaSeleccionado = citasPorFecha[selectedDateKey] || [];

  // Ordenar citas del día por hora
  citasDelDiaSeleccionado.sort((a, b) => new Date(a.fechaHora) - new Date(b.fechaHora));

  const isSelectedDay = (d) => {
    return d.getFullYear() === selectedDate.getFullYear() &&
           d.getMonth() === selectedDate.getMonth() &&
           d.getDate() === selectedDate.getDate();
  };

  const isTodayDay = (d) => {
    const today = new Date();
    return d.getFullYear() === today.getFullYear() &&
           d.getMonth() === today.getMonth() &&
           d.getDate() === today.getDate();
  };

  return (
    <div className="space-y-6">
      {/* Barra Superior del Calendario: Mes, Navegación y Filtro de Médicos */}
      <div className="bg-white/80 backdrop-blur-xl border border-slate-100 p-6 rounded-[2rem] shadow-premium flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-200">
            <CalendarIcon className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-800 tracking-tight">
              {MESES[month]} <span className="text-indigo-600 font-bold">{year}</span>
            </h2>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-0.5">
              {citasFiltradas.length} {citasFiltradas.length === 1 ? 'Cita registrada' : 'Citas registradas en el período'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Selector de Filtro por Médico */}
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium">
            <FunnelIcon className="w-4 h-4 text-slate-400" />
            <select
              value={medicoFilter}
              onChange={(e) => setMedicoFilter(e.target.value)}
              className="bg-transparent font-bold text-slate-700 outline-none text-xs cursor-pointer"
            >
              <option value="todos">Todos los Médicos</option>
              {medicos.map(m => (
                <option key={m._id} value={m._id}>
                  Dr. {m.nombre} ({m.especialidad || 'General'})
                </option>
              ))}
            </select>
          </div>

          {/* Navegación Mes Anterior / Hoy / Mes Siguiente */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={handlePrevMonth}
              className="p-2 hover:bg-white text-slate-600 rounded-lg transition-colors"
              title="Mes Anterior"
            >
              <ChevronLeftIcon className="w-4 h-4" />
            </button>
            <button
              onClick={handleToday}
              className="px-3 py-1.5 text-xs font-black uppercase tracking-wider text-indigo-600 hover:bg-white rounded-lg transition-colors"
            >
              Hoy
            </button>
            <button
              onClick={handleNextMonth}
              className="p-2 hover:bg-white text-slate-600 rounded-lg transition-colors"
              title="Mes Siguiente"
            >
              <ChevronRightIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Layout Grid: Cuadrícula del Mes (Izquierda/Superior) y Detalle del Día (Derecha/Inferior) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Matriz Mensual */}
        <div className="lg:col-span-8 bg-white/90 backdrop-blur-xl border border-slate-100 rounded-[2.5rem] p-6 shadow-premium">
          {/* Encabezado Días de la Semana */}
          <div className="grid grid-cols-7 gap-2 mb-3 text-center">
            {DIAS_SEMANA.map((dia, idx) => (
              <div key={idx} className="py-2 text-[11px] font-black uppercase tracking-widest text-slate-400">
                {dia}
              </div>
            ))}
          </div>

          {/* Celdas del Calendario */}
          <div className="grid grid-cols-7 gap-2">
            {calendarDays.map((item, idx) => {
              const dayKey = `${item.date.getFullYear()}-${String(item.date.getMonth() + 1).padStart(2, '0')}-${String(item.date.getDate()).padStart(2, '0')}`;
              const dayCitas = citasPorFecha[dayKey] || [];
              const selected = isSelectedDay(item.date);
              const today = isTodayDay(item.date);

              // Conteo por estados
              const confirmadasCount = dayCitas.filter(c => c.estado === 'confirmada').length;
              const pendientesCount = dayCitas.filter(c => c.estado === 'pendiente').length;

              return (
                <button
                  key={idx}
                  onClick={() => setSelectedDate(item.date)}
                  className={`
                    min-h-[90px] p-2.5 rounded-2xl text-left border transition-all flex flex-col justify-between relative group
                    ${selected ? 'border-indigo-600 bg-indigo-600/5 shadow-lg shadow-indigo-100 ring-2 ring-indigo-500/20' : 'border-slate-100 hover:border-indigo-200 bg-slate-50/50 hover:bg-white'}
                    ${!item.isCurrentMonth ? 'opacity-40 grayscale' : ''}
                  `}
                >
                  <div className="flex justify-between items-center w-full">
                    <span className={`
                      text-xs font-black w-6 h-6 rounded-full flex items-center justify-center transition-colors
                      ${today ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200' : (selected ? 'bg-indigo-100 text-indigo-700 font-black' : 'text-slate-700')}
                    `}>
                      {item.date.getDate()}
                    </span>

                    {dayCitas.length > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-slate-900 text-white text-[9px] font-black">
                        {dayCitas.length}
                      </span>
                    )}
                  </div>

                  {/* Previsualización de Citas en el día */}
                  <div className="mt-2 space-y-1 w-full overflow-hidden">
                    {dayCitas.slice(0, 2).map((c, cIdx) => {
                      const horaStr = new Date(c.fechaHora).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false });
                      const medicoNombre = typeof c.medico === 'object' ? c.medico?.nombre : 'Dr.';
                      return (
                        <div 
                          key={cIdx} 
                          className={`
                            text-[9px] font-bold p-1 rounded-md truncate flex items-center gap-1
                            ${c.estado === 'confirmada' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                              c.estado === 'pendiente' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                              'bg-slate-100 text-slate-600'}
                          `}
                        >
                          <span className="font-mono shrink-0">{horaStr}</span>
                          <span className="truncate">{medicoNombre}</span>
                        </div>
                      );
                    })}

                    {dayCitas.length > 2 && (
                      <span className="text-[9px] font-extrabold text-indigo-600 block text-right">
                        +{dayCitas.length - 2} más
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Columna Derecha: Detalle de Citas del Día Seleccionado */}
        <div className="lg:col-span-4 bg-white/90 backdrop-blur-xl border border-slate-100 rounded-[2.5rem] p-6 shadow-premium flex flex-col">
          <div className="border-b border-slate-100 pb-4 mb-4 flex justify-between items-center">
            <div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Agenda del Día</span>
              <h3 className="text-base font-black text-slate-800 capitalize">
                {selectedDate.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}
              </h3>
            </div>
            <span className="px-3 py-1 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-full text-xs font-black font-mono">
              {citasDelDiaSeleccionado.length} {citasDelDiaSeleccionado.length === 1 ? 'Cita' : 'Citas'}
            </span>
          </div>

          {/* Lista de Citas en el Día Seleccionado */}
          <div className="flex-1 overflow-y-auto space-y-3 pr-1 max-h-[500px] custom-scrollbar">
            {citasDelDiaSeleccionado.length === 0 ? (
              <div className="py-16 text-center text-slate-400">
                <CalendarIcon className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p className="font-black text-xs uppercase tracking-wider">No hay citas agendadas para este día</p>
                <p className="text-[10px] text-slate-400 mt-1">Selecciona otro día o programa una nueva cita.</p>
              </div>
            ) : (
              citasDelDiaSeleccionado.map((cita) => {
                const hora = new Date(cita.fechaHora).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
                const doctor = typeof cita.medico === 'object' ? cita.medico : null;
                const paciente = typeof cita.paciente === 'object' ? cita.paciente : null;

                return (
                  <UI.AnimatedBox
                    key={cita._id}
                    animation="entrance"
                    className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-3 hover:border-indigo-200 transition-all group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 bg-white px-2.5 py-1 rounded-xl border border-slate-200 shadow-sm">
                        <ClockIcon className="w-3.5 h-3.5 text-indigo-500" />
                        <span className="text-xs font-black text-slate-800 font-mono">{hora} HRS</span>
                      </div>
                      <UI.Badge 
                        text={cita.estado} 
                        variant={
                          cita.estado === 'confirmada' ? 'success' :
                          cita.estado === 'pendiente' ? 'warning' :
                          cita.estado === 'cancelada' ? 'danger' : 'gray'
                        }
                      />
                    </div>

                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center gap-2 text-xs font-black text-slate-800">
                        <UserIcon className="w-4 h-4 text-indigo-600 shrink-0" />
                        <span>Dr. {doctor?.nombre || 'Médico Asignado'}</span>
                        {doctor?.especialidad && (
                          <span className="text-[9px] font-bold bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded">
                            {doctor.especialidad}
                          </span>
                        )}
                      </div>

                      <div className="text-xs font-medium text-slate-600 pl-6">
                        <span className="text-slate-400 font-bold uppercase text-[10px] block">Paciente:</span>
                        <span className="font-bold text-slate-700">
                          {paciente ? `${paciente.nombre} ${paciente.apellidoPaterno || ''}` : 'Paciente registrado'}
                        </span>
                      </div>

                      {cita.motivoVisita && (
                        <p className="text-[11px] text-slate-500 italic pl-6 pt-1 border-t border-slate-200/50 mt-2">
                          "{cita.motivoVisita}"
                        </p>
                      )}
                    </div>

                    {/* Acciones Rápidas en la Cita */}
                    {((rol === 'medico' || rol === 'admin') && cita.estado === 'pendiente') && (
                      <div className="flex gap-2 pt-2 border-t border-slate-200/60 justify-end">
                        <button
                          onClick={() => onStatusChange?.(cita._id, 'confirmada')}
                          className={UIClasses.buttons.actionSuccess + " py-1 px-3 text-[10px] uppercase font-black tracking-wider flex items-center gap-1"}
                        >
                          <CheckCircleIcon className="w-3.5 h-3.5" /> Confirmar
                        </button>
                        <button
                          onClick={() => onStatusChange?.(cita._id, 'cancelada')}
                          className={UIClasses.buttons.actionDanger + " py-1 px-3 text-[10px] uppercase font-black tracking-wider flex items-center gap-1"}
                        >
                          <XCircleIcon className="w-3.5 h-3.5" /> Cancelar
                        </button>
                      </div>
                    )}
                  </UI.AnimatedBox>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
