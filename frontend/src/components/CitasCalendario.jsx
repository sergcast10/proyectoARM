import { UI } from '@/components/ui/UI';
import { UIClasses } from '@/styles/UIClasses';
import {
  ArrowRightIcon,
  ArrowsRightLeftIcon,
  CalendarDaysIcon,
  CalendarIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  UserIcon,
  XCircleIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { toast } from 'react-toastify';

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
  onReprogramarCita
}) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [medicoFilter, setMedicoFilter] = useState('todos');

  // 🎯 Estados para Arrastre y Soltado (Drag & Drop)
  const [draggedCita, setDraggedCita] = useState(null);
  const [dragOverDayKey, setDragOverDayKey] = useState(null);

  // 🚀 Modal moderno de confirmación de reprogramación
  const [modalReprogramar, setModalReprogramar] = useState(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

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

  // Helper seguro para obtener el nombre del paciente sin undefined
  const obtenerNombrePaciente = (cita) => {
    if (!cita) return 'Paciente';
    if (cita.paciente && typeof cita.paciente === 'object') {
      const p = cita.paciente;
      const nombreCompleto = `${p.nombre || ''} ${p.apellidoPaterno || p.apellido || ''} ${p.apellidoMaterno || ''}`.trim();
      if (nombreCompleto) return nombreCompleto;
    }
    return cita.pacienteNombre && cita.pacienteNombre.trim() ? cita.pacienteNombre.trim() : 'Público General';
  };

  // Helper seguro para obtener el nombre del médico
  const obtenerNombreMedico = (cita) => {
    if (!cita) return 'Médico Asignado';
    if (cita.medico && typeof cita.medico === 'object') {
      return `Dr(a). ${cita.medico.nombre || ''} ${cita.medico.apellidoPaterno || ''}`.trim();
    }
    return 'Médico Asignado';
  };

  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);

    const startingDayOfWeek = firstDayOfMonth.getDay();
    const daysInMonth = lastDayOfMonth.getDate();

    const days = [];

    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      days.push({
        date: new Date(year, month - 1, prevMonthLastDay - i),
        isCurrentMonth: false
      });
    }

    for (let i = 1; i <= daysInMonth; i++) {
      days.push({
        date: new Date(year, month, i),
        isCurrentMonth: true
      });
    }

    const remainingCells = 42 - days.length;
    for (let i = 1; i <= remainingCells; i++) {
      days.push({
        date: new Date(year, month + 1, i),
        isCurrentMonth: false
      });
    }

    return days;
  }, [year, month]);

  const citasFiltradas = useMemo(() => {
    return citas.filter(c => {
      if (medicoFilter === 'todos') return true;
      const medId = typeof c.medico === 'object' ? c.medico?._id : c.medico;
      return String(medId) === String(medicoFilter);
    });
  }, [citas, medicoFilter]);

  const citasPorFecha = useMemo(() => {
    const map = {};
    citasFiltradas.forEach(c => {
      if (!c.fechaHora) return;
      const d = new Date(c.fechaHora);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (!map[key]) map[key] = [];
      map[key].push(c);
    });
    return map;
  }, [citasFiltradas]);

  const citasDelDiaSeleccionado = useMemo(() => {
    const key = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`;
    return citasPorFecha[key] || [];
  }, [selectedDate, citasPorFecha]);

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

  // 🎯 Controladores de Arrastre (Drag & Drop)
  // 🎯 Controladores de Arrastre (Drag & Drop) optimizados y sin parpadeo
  const handleDragStart = (e, cita) => {
    setDraggedCita(cita);
    e.dataTransfer.setData('text/plain', cita._id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggedCita(null);
    setDragOverDayKey(null);
  };

  const handleDragOver = (e, dayKey) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverDayKey !== dayKey) {
      setDragOverDayKey(dayKey);
    }
  };

  const handleDragLeave = (e, dayKey) => {
    e.preventDefault();
    e.stopPropagation();
    // Evitar parpadeo si el cursor se mueve hacia un elemento hijo de la misma celda
    if (e.currentTarget.contains(e.relatedTarget)) {
      return;
    }
    if (dragOverDayKey === dayKey) {
      setDragOverDayKey(null);
    }
  };

  const handleDropOnDay = (e, targetDate) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverDayKey(null);

    if (!draggedCita) return;

    const fechaOriginal = new Date(draggedCita.fechaHora);
    const nuevaFecha = new Date(targetDate);

    // Si se suelta en el mismo día, informar al usuario amigablemente
    if (
      fechaOriginal.getFullYear() === nuevaFecha.getFullYear() &&
      fechaOriginal.getMonth() === nuevaFecha.getMonth() &&
      fechaOriginal.getDate() === nuevaFecha.getDate()
    ) {
      setDraggedCita(null);
      toast.info('La cita ya está programada en este día');
      return;
    }

    const hh = String(fechaOriginal.getHours()).padStart(2, '0');
    const mm = String(fechaOriginal.getMinutes()).padStart(2, '0');

    // Abrir el modal moderno de confirmación
    setModalReprogramar({
      cita: draggedCita,
      fechaOriginal,
      nuevaFecha,
      horaSeleccionada: `${hh}:${mm}`
    });

    setDraggedCita(null);
  };

  // Confirmar la reprogramación desde el modal
  const handleConfirmarReprogramacion = () => {
    if (!modalReprogramar) return;

    const { cita, nuevaFecha, horaSeleccionada } = modalReprogramar;
    const [hh, mm] = (horaSeleccionada || '09:00').split(':').map(Number);
    const fechaFinal = new Date(nuevaFecha);
    fechaFinal.setHours(hh || 0, mm || 0, 0, 0);

    onReprogramarCita?.(cita._id, fechaFinal.toISOString());
    setSelectedDate(fechaFinal);
    setModalReprogramar(null);
  };

  const styles = UIClasses.citasCalendario;

  return (
    <div className={styles.container}>
      {/* Barra de Control de Navegación y Filtros */}
      <div className={styles.headerCard}>
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-200">
            <CalendarIcon className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className={styles.monthTitle}>
                {MESES[month]} <span className="text-indigo-600 font-bold">{year}</span>
              </h2>
              {/* Badge visual de modo arrastre */}
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200/80 shadow-2xs">
                <ArrowsRightLeftIcon className="w-3.5 h-3.5 text-indigo-600 animate-pulse" />
                Arrastre Activo
              </span>
            </div>
            <p className={styles.periodSummaryText}>
              {citasFiltradas.length} {citasFiltradas.length === 1 ? 'Cita registrada' : 'Citas registradas en el período'}
              <span className="hidden lg:inline text-indigo-600 font-bold ml-2">• Toma cualquier cita y suéltala en el día deseado</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Selector de Filtro por Médico */}
          <div className={styles.filterSelectWrapper}>
            <UI.Select
              value={medicoFilter}
              onChange={(e) => setMedicoFilter(e.target.value)}
              options={[
                { value: "todos", label: "Todos los Médicos" },
                ...medicos.map(m => ({ value: m._id, label: `Dr. ${m.nombre} (${m.especialidad || 'General'})` }))
              ]}
            />
          </div>

          {/* Navegación Mes Anterior / Hoy / Mes Siguiente */}
          <div className={styles.navGroup}>
            <UI.Btn
              onClick={handlePrevMonth}
              variant="secondary"
              size="sm"
              icon={ChevronLeftIcon}
              title="Mes Anterior"
            />
            <UI.Btn
              onClick={handleToday}
              variant="secondary"
              size="sm"
            >
              Hoy
            </UI.Btn>
            <UI.Btn
              onClick={handleNextMonth}
              variant="secondary"
              size="sm"
              icon={ChevronRightIcon}
              title="Mes Siguiente"
            />
          </div>
        </div>
      </div>

      {/* Indicador flotante NO intrusivo al arrastrar (Cero desplazamiento de cuadrícula) */}
      <AnimatePresence>
        {draggedCita && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center gap-3 px-5 py-3 rounded-2xl bg-slate-900/95 text-white shadow-2xl backdrop-blur-md border border-white/10 text-xs font-bold"
          >
            <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shrink-0">
              <ArrowsRightLeftIcon className="w-4 h-4 animate-spin" />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Reubicando cita médica:</span>
              <span className="text-white font-black text-xs truncate max-w-[220px]">{obtenerNombrePaciente(draggedCita)}</span>
            </div>
            <span className="ml-2 text-[10px] bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 px-2.5 py-1 rounded-xl shrink-0">
              Suelta en cualquier día del mes
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Layout Grid: Cuadrícula del Mes y Detalle del Día */}
      <div className={styles.gridContainer}>
        {/* Matriz Mensual */}
        <div className={styles.monthMatrix}>
          {/* Encabezado Días de la Semana */}
          <div className={styles.weekdayHeader}>
            {DIAS_SEMANA.map((dia, idx) => (
              <div key={idx} className={styles.weekdayText}>
                {dia}
              </div>
            ))}
          </div>

          {/* Celdas del Calendario */}
          <div 
            className={styles.daysGrid}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) {
                setDragOverDayKey(null);
              }
            }}
          >
            {calendarDays.map((item, idx) => {
              const dayKey = `${item.date.getFullYear()}-${String(item.date.getMonth() + 1).padStart(2, '0')}-${String(item.date.getDate()).padStart(2, '0')}`;
              const dayCitas = citasPorFecha[dayKey] || [];
              const selected = isSelectedDay(item.date);
              const today = isTodayDay(item.date);
              const isDragOver = dragOverDayKey === dayKey;

              return (
                <div
                  key={idx}
                  onClick={() => setSelectedDate(item.date)}
                  onDragOver={(e) => handleDragOver(e, dayKey)}
                  onDragLeave={(e) => handleDragLeave(e, dayKey)}
                  onDrop={(e) => handleDropOnDay(e, item.date)}
                  className={`
                    ${styles.dayCell}
                    ${selected ? styles.dayCellSelected : styles.dayCellCurrent}
                    ${!item.isCurrentMonth ? styles.dayCellOther : ''}
                    ${isDragOver ? '!border-indigo-500 !bg-indigo-50/70 ring-2 ring-indigo-500 z-10 shadow-md' : ''}
                    transition-colors duration-150 cursor-pointer relative group select-none
                  `}
                >
                  {/* Contenedor interior inmune a interferencias de eventos durante el arrastre */}
                  <div className={`flex flex-col justify-between h-full w-full ${draggedCita ? 'pointer-events-none' : ''}`}>
                    <div className="flex justify-between items-center w-full">
                      <span className={`
                        ${styles.dayNumber}
                        ${today ? styles.dayNumberToday : (selected ? styles.dayNumberSelected : styles.dayNumberText)}
                      `}>
                        {item.date.getDate()}
                      </span>

                      {dayCitas.length > 0 && (
                        <UI.Badge text={dayCitas.length} variant="gray" />
                      )}
                    </div>

                    {/* Previsualización de Citas en el día (Arrastrables) */}
                    <div className={styles.previewContainer}>
                      {dayCitas.slice(0, 2).map((c, cIdx) => {
                        const horaStr = new Date(c.fechaHora).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false });
                        const medicoNombre = typeof c.medico === 'object' ? c.medico?.nombre : 'Dr.';
                        return (
                          <div 
                            key={cIdx} 
                            draggable={true}
                            onDragStart={(e) => {
                              e.stopPropagation();
                              handleDragStart(e, c);
                            }}
                            onDragEnd={handleDragEnd}
                            title="Arrastra para mover de fecha"
                            className={`
                              ${c.estado === 'confirmada' ? styles.previewChipConfirmada :
                                c.estado === 'pendiente' ? styles.previewChipPendiente :
                                styles.previewChipDefault}
                              cursor-grab active:cursor-grabbing hover:scale-[1.02] transition-transform select-none shadow-2xs
                            `}
                          >
                            <span className="font-mono shrink-0">{horaStr}</span>
                            <span className="truncate">{medicoNombre}</span>
                          </div>
                        );
                      })}

                      {dayCitas.length > 2 && (
                        <span className={styles.moreChip}>
                          +{dayCitas.length - 2} más
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Overlay absoluto de destino de arrastre (Cero Layout Shift) */}
                  {isDragOver && (
                    <div className="absolute inset-0 bg-indigo-500/15 border-2 border-indigo-600 rounded-2xl pointer-events-none z-20 flex flex-col items-center justify-center p-1 backdrop-blur-[0.5px]">
                      <span className="bg-indigo-600 text-white text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg shadow-md flex items-center gap-1">
                        <ArrowRightIcon className="w-3 h-3" /> Soltar aquí
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Columna Derecha: Detalle de Citas del Día Seleccionado */}
        <div className={styles.detailCard}>
          <div className={styles.detailHeader}>
            <div>
              <span className={styles.detailHeaderLabel}>Agenda del Día</span>
              <h3 className={styles.detailTitle}>
                {selectedDate.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}
              </h3>
            </div>
            <UI.Badge 
              text={`${citasDelDiaSeleccionado.length} ${citasDelDiaSeleccionado.length === 1 ? 'Cita' : 'Citas'}`} 
              variant="info" 
            />
          </div>

          {/* Banner de Ayuda de Arrastre */}
          <div className="px-5 py-2.5 bg-indigo-50/50 border-b border-indigo-100/60 flex items-center justify-between text-[11px] text-indigo-700 font-bold">
            <span className="flex items-center gap-1.5">
              <ArrowsRightLeftIcon className="w-3.5 h-3.5 text-indigo-600" />
              Toma cualquier cita y arrástrala a otro día para moverla
            </span>
          </div>

          {/* Lista de Citas en el Día Seleccionado */}
          <div className={styles.detailList}>
            {citasDelDiaSeleccionado.length === 0 ? (
              <div className={styles.emptyDetail}>
                <CalendarIcon className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p className={styles.emptyTitle}>No hay citas agendadas para este día</p>
                <p className={styles.emptySubtitle}>Selecciona otro día o arrastra una cita aquí para programarla.</p>
              </div>
            ) : (
              citasDelDiaSeleccionado.map((cita) => {
                const hora = new Date(cita.fechaHora).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
                const doctor = typeof cita.medico === 'object' ? cita.medico : null;
                const isDraggingThis = draggedCita?._id === cita._id;
                const nombrePaciente = obtenerNombrePaciente(cita);

                return (
                  <div
                    key={cita._id}
                    draggable={true}
                    onDragStart={(e) => handleDragStart(e, cita)}
                    onDragEnd={handleDragEnd}
                    className={`
                      ${styles.citaItem}
                      cursor-grab active:cursor-grabbing hover:shadow-md transition-all duration-200 border-l-4
                      ${cita.estado === 'confirmada' ? 'border-l-emerald-500' : cita.estado === 'pendiente' ? 'border-l-amber-500' : 'border-l-slate-300'}
                      ${isDraggingThis ? 'opacity-40 border-dashed border-2 border-indigo-400 bg-indigo-50/50' : ''}
                    `}
                    title="Arrastra esta cita a cualquier día del mes para reprogramarla"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="p-1 rounded bg-slate-100 text-slate-400 hover:text-indigo-600 transition-colors cursor-grab" title="Arrastra desde aquí">
                          <ArrowsRightLeftIcon className="w-3.5 h-3.5" />
                        </div>
                        <div className={styles.timeBadge}>
                          <ClockIcon className="w-3.5 h-3.5 text-indigo-500" />
                          <span className={styles.timeText}>{hora} HRS</span>
                        </div>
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
                      <div className={styles.doctorRow}>
                        <UserIcon className="w-4 h-4 text-indigo-600 shrink-0" />
                        <span>Dr. {doctor?.nombre || 'Médico Asignado'}</span>
                        {doctor?.especialidad && (
                          <UI.Badge text={doctor.especialidad} variant="info" />
                        )}
                      </div>

                      <div className={styles.pacienteRow}>
                        <span className={styles.pacienteLabel}>Paciente:</span>
                        <span className={styles.pacienteName}>
                          {nombrePaciente}
                        </span>
                      </div>

                      {cita.motivoVisita && (
                        <p className={styles.motivoText}>
                          "{cita.motivoVisita}"
                        </p>
                      )}
                    </div>

                    {/* Acciones Rápidas en la Cita */}
                    {((rol === 'medico' || rol === 'admin') && cita.estado === 'pendiente') && (
                      <div className={styles.actionRow}>
                        <UI.Btn
                          onClick={(e) => {
                            e.stopPropagation();
                            onStatusChange?.(cita._id, 'confirmada');
                          }}
                          variant="success"
                          size="sm"
                          icon={CheckCircleIcon}
                        >
                          Confirmar
                        </UI.Btn>
                        <UI.Btn
                          onClick={(e) => {
                            e.stopPropagation();
                            onStatusChange?.(cita._id, 'cancelada');
                          }}
                          variant="danger"
                          size="sm"
                          icon={XCircleIcon}
                        >
                          Cancelar
                        </UI.Btn>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* 🚀 Modal Moderno de Confirmación de Reprogramación (Framer Motion) */}
      <AnimatePresence>
        {modalReprogramar && (
          <div 
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md"
            onClick={() => setModalReprogramar(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 20 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Cabecera con degradado */}
              <div className="p-6 bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-700 text-white relative">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center text-white shadow-inner">
                    <CalendarDaysIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black tracking-tight">¿Reprogramar Cita Médica?</h3>
                    <p className="text-xs text-indigo-100 font-medium">Reasigna la fecha y hora de atención del paciente</p>
                  </div>
                </div>

                <button
                  onClick={() => setModalReprogramar(null)}
                  className="absolute top-5 right-5 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                  title="Cerrar ventana"
                >
                  <XMarkIcon className="w-5 h-5" />
                </button>
              </div>

              {/* Cuerpo del Modal */}
              <div className="p-6 space-y-5">
                {/* Tarjeta de Datos del Paciente y Doctor */}
                <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200/80 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white flex items-center justify-center font-black text-sm shadow-md shadow-indigo-500/20 shrink-0">
                    {obtenerNombrePaciente(modalReprogramar.cita).substring(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-black text-slate-900 uppercase tracking-tight truncate">
                      {obtenerNombrePaciente(modalReprogramar.cita)}
                    </p>
                    <p className="text-xs font-bold text-slate-500 mt-0.5">
                      {obtenerNombreMedico(modalReprogramar.cita)}
                    </p>
                    {modalReprogramar.cita?.motivoVisita && (
                      <p className="text-xs text-slate-400 italic truncate mt-0.5">
                        "{modalReprogramar.cita.motivoVisita}"
                      </p>
                    )}
                  </div>
                </div>

                {/* Comparador de Fechas (Anterior vs. Nueva) */}
                <div className="grid grid-cols-2 gap-3 items-center">
                  {/* Fecha Anterior */}
                  <div className="p-3.5 bg-rose-50/70 rounded-2xl border border-rose-100 text-left">
                    <span className="text-[10px] font-black text-rose-500 uppercase tracking-wider block mb-1">
                      📅 Fecha Actual
                    </span>
                    <p className="text-xs font-black text-slate-800 capitalize">
                      {modalReprogramar.fechaOriginal.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' })}
                    </p>
                    <span className="text-[11px] text-slate-500 font-bold block mt-0.5">
                      {modalReprogramar.fechaOriginal.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })} HRS
                    </span>
                  </div>

                  {/* Nueva Fecha */}
                  <div className="p-3.5 bg-emerald-50/80 rounded-2xl border border-emerald-200 text-left ring-2 ring-emerald-500/20">
                    <span className="text-[10px] font-black text-emerald-700 uppercase tracking-wider block mb-1">
                      ✨ Nueva Fecha
                    </span>
                    <p className="text-xs font-black text-slate-900 capitalize">
                      {modalReprogramar.nuevaFecha.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' })}
                    </p>
                    <span className="text-[11px] text-emerald-800 font-black block mt-0.5">
                      {modalReprogramar.horaSeleccionada} HRS
                    </span>
                  </div>
                </div>

                {/* Ajuste de Hora de la Cita */}
                <div className="p-4 bg-indigo-50/60 rounded-2xl border border-indigo-100 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <ClockIcon className="w-5 h-5 text-indigo-600" />
                    <div>
                      <span className="text-xs font-black text-indigo-950 block">Hora de la cita:</span>
                      <span className="text-[11px] text-slate-500">Puedes ajustarla o mantenerla</span>
                    </div>
                  </div>

                  <input
                    type="time"
                    value={modalReprogramar.horaSeleccionada}
                    onChange={(e) => setModalReprogramar({
                      ...modalReprogramar,
                      horaSeleccionada: e.target.value
                    })}
                    className="px-3 py-1.5 bg-white border border-indigo-200 rounded-xl text-xs font-black text-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer shadow-2xs"
                  />
                </div>
              </div>

              {/* Botones de Acción */}
              <div className="p-5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalReprogramar(null)}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 hover:bg-slate-200/60 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  onClick={handleConfirmarReprogramacion}
                  className="px-6 py-2.5 rounded-xl text-xs font-black text-white bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 shadow-md shadow-indigo-500/25 flex items-center gap-2 transition-all cursor-pointer active:scale-95 uppercase tracking-wider"
                >
                  <CheckCircleIcon className="w-4 h-4" />
                  Confirmar y Mover
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
