  /**
 * 🎨 UIClasses.ts
 * Catálogo maestro de tokens de diseño Tailwind CSS y configuraciones físicas de Framer Motion.
 * Documentado exhaustivamente para identificar a qué pantalla, modal o componente pertenece cada clase.
 */

// 🔒 DESIGN TOKENS (Variables globales de diseño)
const TOKENS = {
  radius: "rounded-xl",
  radiusCard: "rounded-[2rem]",
  radiusFull: "rounded-full",
  transition: "transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]",
  active: "active:scale-95",
  
  // Sombras y Glassmorphism
  shadowLg: "shadow-xl shadow-indigo-100/40",
  shadowPremium: "shadow-[0_20px_50px_rgba(79,70,229,0.15)]",
  glass: "backdrop-blur-xl bg-white/70 border border-white/20",
  glassDark: "backdrop-blur-xl bg-slate-900/80 border border-white/10",
  
  // Colores primarios y estados
  primary: "bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-200",
  secondary: "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50",
  success: "bg-emerald-500 text-white hover:bg-emerald-600 shadow-emerald-200",
  
  // Inputs y contenedores de formulario
  inputFocus: "focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500",
  shadowDashboard: "shadow-[0_10px_40px_rgba(79,70,229,0.1)]",
};

const BTN_BASE = `px-6 py-3.5 font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 ${TOKENS.radius} ${TOKENS.transition} ${TOKENS.active}`;

export const UIClasses = {
  // =========================================================================
  // =========================================================================
  // ✨ 1. FRAMER MOTION: PRESETS DE ANIMACIÓN FÍSICA Y TRANSICIONES
  // =========================================================================
  motion: {
    // ⚙️ Físicas de Resorte Reutilizables (Spring Physics)
    spring: { type: "spring", stiffness: 300, damping: 30 },
    springSoft: { type: "spring", stiffness: 200, damping: 25 },
    springBouncy: { type: "spring", stiffness: 350, damping: 20 },
    
    // 🏛️ 1. Panel Lateral Desplegable y Menú de Usuario (Sidebar.jsx)
    sidebarDrawer: (isOpen: boolean) => ({
      initial: false,
      animate: { 
        width: isOpen ? 320 : 0, 
        opacity: isOpen ? 1 : 0,
        x: isOpen ? 0 : -20 
      },
      transition: { type: "spring", stiffness: 200, damping: 25 }
    }),
    userMenuPopover: {
      initial: { opacity: 0, scale: 0.95, y: 10 },
      animate: { opacity: 1, scale: 1, y: 0 },
      exit: { opacity: 0, scale: 0.95, y: 10 },
      transition: { type: "spring", stiffness: 350, damping: 25 }
    },

    // 📺 2. Pantalla TV y Llamado de Turnos (TurnosPantallaTV.jsx)
    tvHeroTurno: {
      initial: { opacity: 0, scale: 0.9 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.9 },
      transition: { type: "spring", stiffness: 300, damping: 25 }
    },

    // 🎟️ 3. Kiosco de Toma de Tickets y Teclado Táctil (TurnosKiosco.jsx)
    kioscoTicketModal: {
      initial: { opacity: 0, scale: 0.95, y: 20 },
      animate: { opacity: 1, scale: 1, y: 0 },
      exit: { opacity: 0, scale: 0.95, y: 20 },
      transition: { duration: 0.3, ease: "easeOut" }
    },
    kioscoTecladoVirtual: {
      initial: { y: 100, opacity: 0 },
      animate: { y: 0, opacity: 1 },
      exit: { y: 100, opacity: 0 },
      transition: { type: "spring", damping: 25, stiffness: 250 }
    },

    // 🔲 4. Acordeones Plegables de Selección (ModalSeleccionado.jsx)
    accordionIcon: (mostrar: boolean) => ({
      animate: { rotate: mostrar ? 0 : -90 },
      transition: { duration: 0.2 }
    }),
    accordionContent: {
      initial: { height: 0, opacity: 0 },
      animate: { height: "auto", opacity: 1 },
      exit: { height: 0, opacity: 0 },
      transition: { duration: 0.3, ease: "easeInOut" }
    },

    // 📑 5. Pestañas de Expedientes y Reportes (ExpedientePacienteModal.jsx, Reportes.jsx)
    tabSlide: {
      initial: { opacity: 0, x: -10 },
      animate: { opacity: 1, x: 0 },
      exit: { opacity: 0, x: 10 },
      transition: { duration: 0.2 }
    },

    // 🔽 6. Menús Desplegables y Selects (UI.jsx / CustomSelect)
    dropdownMenu: {
      initial: { opacity: 0, y: -10 },
      animate: { opacity: 1, y: 0 },
      exit: { opacity: 0, y: -10 },
      transition: { duration: 0.15 }
    },

    // 📊 7. Barra de Progreso Dinámica (Farmacos.jsx, MachineMonitorModal.jsx)
    progressBar: (progreso: number) => ({
      animate: { width: `${progreso}%` },
      transition: { duration: 0.4, ease: "easeOut" }
    }),

    // 📄 8. Transición de Pantalla Principal (UI.Shell, PageShell.jsx)
    page: {
      initial: { opacity: 0, y: 20 },
      animate: { opacity: 1, y: 0 },
      exit: { opacity: 0, y: -20 },
      transition: { duration: 0.4, ease: "easeOut" }
    },
    
    // 🔲 9. Transición de Modales Emergentes (ModalGeneral.jsx, ModalShell.jsx)
    modal: {
      initial: { opacity: 0, scale: 0.9, y: 20 },
      animate: { opacity: 1, scale: 1, y: 0 },
      exit: { opacity: 0, scale: 0.95, y: 10 },
      transition: { type: "spring", stiffness: 350, damping: 30 }
    },

    // 🃏 10. Tarjetas y Paneles (Dashboard.jsx, Medicos.jsx, Pacientes.jsx)
    card: {
      initial: { opacity: 0, scale: 0.95 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.95 },
      transition: { duration: 0.2, ease: "easeInOut" }
    },

    // 🌫️ 11. Aparición Suave (Fade para Banners y Alertas)
    fade: {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: 0.2 }
    },

    // ↔️ 12. Desplazamiento Vertical (Recetas.jsx, CIE11)
    slide: {
      initial: { opacity: 0, y: 15 },
      animate: { opacity: 1, y: 0 },
      exit: { opacity: 0, y: -10 },
      transition: { duration: 0.25 }
    },

    // 🚀 13. Entrada Rápida (Formularios y Filas de Tablas)
    entrance: {
      initial: { opacity: 0, y: 10 },
      animate: { opacity: 1, y: 0 },
      exit: { opacity: 0, y: 0 },
      transition: { duration: 0.3 }
    },
    
    // 🖱️ 14. Micro-interacciones de Botón e Ícono (Hover & Tap)
    hover: { scale: 1.02 },
    tap: { scale: 0.98 },
    
    // 🔢 15. Animación Escalonada para Listas (Stagger)
    stagger: (i: number) => ({
      initial: { opacity: 0, x: -20 },
      animate: { opacity: 1, x: 0 },
      transition: { delay: i * 0.04, duration: 0.3 }
    })
  },

  animations: {
    hoverScale: {
      hover: { scale: 1.02 },
      tap: { scale: 0.98 }
    },
    entrance: {
      initial: { opacity: 0, y: 20 },
      animate: { opacity: 1, y: 0 },
      exit: { opacity: 0, y: -20 },
      transition: { duration: 0.3 }
    }
  },

  // =========================================================================
  // 🔘 2. BOTONES GENERALES (UI.Btn y Acciones Globales)
  // (Utilizados en Formularios, Barras de Acción y Modales)
  // =========================================================================
  buttons: {
    primary: `${BTN_BASE} ${TOKENS.primary} shadow-xl border-b-4 border-indigo-800`,
    secondary: `${BTN_BASE} ${TOKENS.secondary} shadow-sm`,
    success: `${BTN_BASE} ${TOKENS.success} shadow-xl border-b-4 border-emerald-700`,
    danger: `${BTN_BASE} bg-red-600 text-white hover:bg-red-700 shadow-xl border-b-4 border-red-800`,
    info: `${BTN_BASE} bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 shadow-sm`,
    action: `p-2.5 bg-white border border-slate-100 text-slate-400 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50 ${TOKENS.transition} rounded-xl shadow-sm`,
    actionDanger: `p-2.5 bg-white border border-slate-100 text-slate-400 hover:text-red-500 hover:border-red-200 hover:bg-red-50 ${TOKENS.transition} rounded-xl shadow-sm`,
    actionSuccess: `p-2.5 bg-emerald-50 border border-emerald-100 text-emerald-600 hover:bg-emerald-100 hover:text-emerald-700 transition-all rounded-xl shadow-sm`,
    magic: `px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:shadow-lg hover:shadow-purple-200 transition-all flex items-center gap-2 group`,
    iconLarge: `p-4 ${TOKENS.glass} ${TOKENS.radius} shadow-xl ${TOKENS.transition} hover:scale-110 active:scale-90`,
    close: `p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all flex items-center justify-center`,
  },

  pills: {
    container: "flex gap-2 p-1 bg-slate-100/80 rounded-2xl w-fit border border-slate-200/50",
    base: "px-4 py-2 rounded-xl text-xs font-bold tracking-wide border transition-all cursor-pointer",
    active: "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100",
    inactive: "bg-white text-slate-600 border-slate-200 hover:bg-slate-50",
  },

  // =========================================================================
  // 🔔 2.1 BANNERS Y ALERTAS DE SISTEMA (UI.Alert, UI.Banner)
  // (Escudos clínicos, avisos de contingencia y mensajes de advertencia)
  // =========================================================================
  alerts: {
    info: {
      container: "bg-blue-50/80 border-blue-200 text-blue-800",
      iconBox: "bg-blue-100 text-blue-600",
      title: "text-blue-900"
    },
    danger: {
      container: "bg-red-50/90 border-red-200 text-red-800",
      iconBox: "bg-red-100 text-red-600",
      title: "text-red-900"
    },
    warning: {
      container: "bg-amber-50/90 border-amber-200 text-amber-900",
      iconBox: "bg-amber-500 text-white shadow-md shadow-amber-200",
      title: "text-amber-900"
    },
    success: {
      container: "bg-emerald-50/80 border-emerald-200 text-emerald-800",
      iconBox: "bg-emerald-100 text-emerald-600",
      title: "text-emerald-900"
    }
  },

  // =========================================================================
  // 📝 3. FORMULARIOS E INPUTS (UI.Input, CustomSelect, CustomDateInput)
  // (Campos de Texto, Listas Desplegables, Selectores de Fecha y Checkboxes)
  // =========================================================================
  forms: {
    label: "text-xs font-bold text-slate-700 tracking-wide mb-1.5 px-0.5 block",
    labelSmall: "text-[11px] font-bold text-slate-600 tracking-wide mb-1 px-0.5 block",
    input: `w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 placeholder-slate-400 shadow-2xs ${TOKENS.inputFocus} ${TOKENS.transition} outline-none hover:border-slate-300`,
    inputError: "border-red-500 focus:ring-red-500/20 focus:border-red-500",
    select: `w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 shadow-2xs ${TOKENS.inputFocus} ${TOKENS.transition} outline-none appearance-none cursor-pointer hover:border-slate-300`,
    checkbox: `w-5 h-5 text-indigo-600 bg-white border-slate-300 rounded-lg focus:ring-indigo-500/20 focus:ring-2 cursor-pointer ${TOKENS.transition}`,
    section: "p-6 md:p-8 bg-slate-50/50 rounded-2xl border border-slate-200/80 shadow-xs space-y-5",
    grid: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5",
    grid2: "grid grid-cols-1 sm:grid-cols-2 gap-4",
    radioGroup: "flex flex-wrap gap-4 mt-2",
    radioLabel: "flex items-center gap-2 cursor-pointer group",
    radio: "w-4 h-4 text-indigo-600 border-slate-300 focus:ring-indigo-500/20",
    checkboxContainer: "flex items-center gap-3 cursor-pointer group",
    checkboxLabel: "text-sm font-semibold text-slate-700",
    textarea: "w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-800 placeholder-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all min-h-[100px] hover:border-slate-300",
    error: "text-xs font-semibold text-red-500 mt-1.5 flex items-center gap-1.5",
    
    // Selectores Personalizados Headless UI (CustomSelect.jsx y UI.Select)
    customSelect: {
      wrapper: "relative w-full transition-all duration-300",
      fieldset: "w-full rounded-2xl border transition-all duration-300 px-4 pb-2.5 pt-0 group flex flex-col relative bg-white",
      fieldsetNormal: "border-slate-200 bg-white hover:border-indigo-400 hover:shadow-lg hover:shadow-indigo-50/50 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/10",
      fieldsetError: "border-red-300 bg-white focus-within:border-red-500 focus-within:ring-4 focus-within:ring-red-100",
      fieldsetDisabled: "bg-slate-50 opacity-75 cursor-not-allowed border-slate-100 shadow-none",
      legend: "px-2 text-[10px] uppercase font-black text-slate-400 group-hover:text-indigo-500 transition-colors ml-1 leading-none bg-white -mt-2.5 mb-1 w-fit rounded-md font-mono tracking-wider",
      button: "w-full text-left focus:outline-none flex items-center justify-between py-1 min-h-[32px]",
      buttonTextSelected: "text-sm font-bold text-slate-700 truncate min-w-0 flex-1",
      buttonTextUnselected: "text-sm font-bold text-slate-300 truncate min-w-0 flex-1",
      iconWrapper: "pointer-events-none flex items-center pr-1 ml-2 flex-shrink-0",
      icon: "h-5 w-5 text-slate-400 group-hover:text-indigo-500 transition-colors",
      optionsWrapper: "mt-2 max-h-60 min-w-full w-max max-w-[26rem] overflow-auto rounded-2xl bg-white p-2 text-base shadow-2xl ring-1 ring-black/5 focus:outline-none z-[100] backdrop-blur-xl border border-slate-100",
      optionEmpty: "p-4 text-center text-xs font-black text-slate-400 uppercase tracking-widest",
      optionItem: "relative cursor-pointer select-none py-3 pl-4 pr-10 rounded-xl hover:bg-indigo-50 text-slate-700 data-[focus]:bg-indigo-600 data-[focus]:text-white transition-all text-sm font-bold",
      optionTextSelected: "block font-black truncate",
      optionTextNormal: "block font-bold truncate",
      checkIconWrapper: "absolute inset-y-0 right-0 flex items-center pr-4 text-indigo-600",
      errorText: "mt-1.5 text-[10px] font-black text-red-500 ml-4 uppercase tracking-tighter"
    },
    // Estilos de Fieldset para CustomDateInput
    modernFieldset: "w-full rounded-2xl border transition-all duration-300 px-4 pb-2 pt-1 group flex flex-col relative",
    modernFieldsetNormal: "border-slate-200 bg-white hover:border-indigo-400 hover:shadow-lg hover:shadow-indigo-50/50 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/10 focus-within:bg-indigo-50/5",
    modernFieldsetError: "border-red-300 focus-within:border-red-500 focus-within:ring-red-100",
    modernLegend: "px-1.5 text-[10px] uppercase tracking-wider font-extrabold text-slate-400 group-hover:text-indigo-500 transition-colors ml-2 leading-none bg-white",
    modernInputBase: "block w-full border-none p-0 text-sm placeholder-slate-300 focus:ring-0 bg-transparent text-slate-700 font-bold h-8 flex items-center disabled:cursor-not-allowed",
  },

  // Alias de compatibilidad para inputs
  inputs: {
    text: `w-full bg-white border border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold text-slate-700 shadow-sm ${TOKENS.inputFocus} ${TOKENS.transition} outline-none`,
    select: `w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold text-slate-700 shadow-sm ${TOKENS.inputFocus} ${TOKENS.transition} outline-none appearance-none cursor-pointer`,
    textarea: "w-full bg-white border border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold text-slate-700 shadow-sm focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all min-h-[120px]",
    checkbox: `w-5 h-5 text-indigo-600 bg-white border-slate-200 rounded-lg focus:ring-indigo-500/10 focus:ring-4 cursor-pointer ${TOKENS.transition}`
  },

  // =========================================================================
  // 📊 4. TABLAS Y PAGINACIÓN (UI.Table, UI.Row, PremiumTable, TablePagination)
  // (Encabezados, Filas, Paginadores y Listados de Datos)
  // =========================================================================
  tables: {
    wrapper: `overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs`,
    table: "w-full text-left border-collapse",
    thead: "bg-slate-900 text-slate-200 border-b border-slate-800",
    th: "px-5 py-3.5 text-[11px] font-extrabold text-slate-300 uppercase tracking-wider text-left align-middle select-none whitespace-nowrap",
    thRight: "px-5 py-3.5 text-[11px] font-extrabold text-slate-300 uppercase tracking-wider text-right align-middle select-none whitespace-nowrap",
    thCenter: "px-5 py-3.5 text-[11px] font-extrabold text-slate-300 uppercase tracking-wider text-center align-middle select-none whitespace-nowrap",
    row: `group border-b border-slate-100/80 hover:bg-indigo-50/40 ${TOKENS.transition}`,
    cell: "px-5 py-3.5 text-slate-600 font-medium align-middle text-xs",
    cellStack: "flex flex-col",
    cellTitleText: "text-xs font-bold text-slate-700",
    cellSubTextMono: "text-[10px] text-slate-400 font-mono mt-0.5",
    cellDateMono: "text-xs text-slate-500 font-mono",
    itemChip: "text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg",
    priceTotalMono: "text-xs font-black text-slate-800 font-mono",
    priceIvaMono: "text-[10px] text-indigo-400 font-mono",
    
    // Paginación (TablePagination.jsx)
    pagination: {
      container: "flex items-center justify-between px-5 py-3.5 bg-white border-t border-slate-100",
      mobileNav: "flex flex-1 justify-between sm:hidden",
      mobileButton: "relative inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all",
      desktopNav: "hidden sm:flex sm:flex-1 sm:items-center sm:justify-between",
      infoText: "text-xs text-slate-500",
      infoTextBold: "font-black text-slate-800",
      navContainer: "isolate inline-flex -space-x-px rounded-xl shadow-xs",
      iconButton: "relative inline-flex items-center rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-slate-400 hover:bg-slate-50 hover:text-indigo-600 transition-all focus:z-20 mx-0.5",
      icon: "h-4 w-4",
      pageButtonBase: "relative inline-flex items-center rounded-xl px-3 py-1.5 text-xs font-black transition-all mx-0.5",
      pageButtonActive: "z-10 bg-indigo-600 text-white shadow-xs border-indigo-600",
      pageButtonInactive: "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-indigo-600 ring-1 ring-inset ring-slate-200 focus:z-20",
    },
    // Estados de Carga y Tabla Vacía
    skeletonRow: "border-b border-slate-50",
    skeletonCell: "px-5 py-4",
    skeletonBar: "h-4 bg-slate-100 rounded-full animate-pulse w-full",
    emptyStateWrapper: "flex flex-col items-center justify-center text-slate-400 py-16 px-4 bg-slate-50/30",
    emptyStateIcon: "w-12 h-12 mb-3 text-slate-300 opacity-60 stroke-1",
    emptyStateText: "text-xs font-bold text-slate-500 uppercase tracking-wider text-center",
  },

  // =========================================================================
  // 🔲 5. VENTANAS EMERGENTES / MODALES GENERALES (ModalGeneral, ModalShell)
  // (Carcasa Base, Fondos Oscuros, Encabezados y Pie de Modales)
  // =========================================================================
  modals: {
    overlay: "fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-slate-950/70 backdrop-blur-md overflow-y-auto",
    container: `bg-white ${TOKENS.radiusCard} shadow-2xl w-full mx-auto overflow-hidden border border-slate-200/80 relative flex flex-col max-h-[92vh] transition-all`,
    header: "px-6 py-5 md:px-8 md:py-5 border-b border-slate-100 bg-slate-50/70 flex justify-between items-center shrink-0",
    title: "text-lg md:text-xl font-extrabold text-slate-800 tracking-tight flex items-center gap-3",
    subtitle: "text-xs text-slate-500 font-medium mt-0.5",
    content: "p-6 md:p-8 flex-1 overflow-y-auto custom-scrollbar",
    footer: "px-6 py-4 md:px-8 md:py-4 bg-slate-50/90 border-t border-slate-100 flex justify-end items-center gap-3 shrink-0",
    sectionHeader: "flex items-center justify-between p-4 bg-slate-50/80 rounded-2xl cursor-pointer hover:bg-slate-100/80 transition-colors border border-slate-200/60",
    sectionTitle: "text-xs font-bold text-slate-700 uppercase tracking-wider",
    
    // Modales de Selección / Acordeón (ModalSeleccionado.jsx)
    selection: {
      container: "bg-white rounded-2xl border border-slate-200/80 overflow-hidden relative shadow-2xs transition-all focus-within:z-30",
      header: "flex items-center justify-between px-6 py-3.5 cursor-pointer bg-slate-50/80 hover:bg-slate-100/80 transition-all border-b border-slate-100/80",
      title: "text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2",
      toggle: "p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-all",
      grid: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 p-6 bg-white",
      grid2: "grid grid-cols-1 sm:grid-cols-2 gap-4 p-6 bg-white"
    },
    // Elementos Internos de Modales
    sectionCard: "bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-2xs",
    backdrop: "absolute inset-0 bg-slate-950/60 backdrop-blur-md cursor-pointer",
    headerIconWrapper: "w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shadow-2xs shrink-0",
    closeButton: "p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all",
    closeIcon: "w-5 h-5",
  },

  // =========================================================================
  // 🔑 6. PANTALLA DE AUTENTICACIÓN (Login.jsx / LoginUsuario)
  // (Pantalla de inicio de sesión, tarjetas oscuras, botones y orbes de fondo)
  // =========================================================================
  auth: {
    screen: "min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 relative overflow-hidden",
    bgOrbIndigo: "absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-600/20 rounded-full blur-[120px] animate-pulse",
    bgOrbEmerald: "absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-emerald-600/10 rounded-full blur-[120px] animate-pulse delay-700",
    container: "w-full max-w-md relative z-10 space-y-8",
    headerWrapper: "text-center space-y-2",
    logoWrapper: "w-20 h-20 bg-white/5 border border-white/10 rounded-[2rem] flex items-center justify-center mx-auto mb-6 backdrop-blur-xl",
    logoIcon: "w-8 h-8 text-indigo-400",
    title: "text-4xl font-black text-white tracking-tighter uppercase",
    titleAccent: "text-indigo-400",
    subtitle: "text-xs font-black text-slate-500 uppercase tracking-[0.4em] mt-2",
    card: `p-10 ${TOKENS.glassDark} ${TOKENS.radiusCard} shadow-2xl relative group overflow-hidden border border-white/5`,
    cardGlass: "absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500",
    formWrapper: "space-y-6 relative z-10",
    fieldStack: "space-y-4",
    errorBox: "p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3",
    errorText: "text-xs font-bold text-red-400 uppercase tracking-wider",
    submitButton: `w-full ${BTN_BASE} ${TOKENS.primary} shadow-xl shadow-indigo-500/20 border-b-4 border-indigo-800 group`,
    submitIcon: "w-4 h-4 group-hover:translate-x-1 transition-transform",
    submitSpinner: "w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin",
    footerWrapper: "text-center pt-4",
    footerText: "text-[10px] font-black text-slate-600 uppercase tracking-[0.2em]",
  },

  // =========================================================================
  // 🏛️ 7. ESTRUCTURA Y NAVEGACIÓN (Sidebar.jsx, PageShell.jsx, Layout.jsx)
  // (Panel lateral colapsable, menú de navegación, header superior y perfil de usuario)
  // =========================================================================
  layout: {
    // 🏢 1. Carcasa General y Estructura del Panel Lateral (Sidebar.jsx)
    sidebarContainer: "flex h-screen bg-slate-50 overflow-hidden font-sans",
    miniSidebar: "w-20 bg-slate-900 flex flex-col items-center py-6 gap-8 border-r border-white/5 z-50",
    expandedPanel: "bg-slate-900 border-r border-white/5 flex flex-col h-full z-40 relative group overflow-hidden overflow-x-hidden shadow-[10px_0_50px_rgba(0,0,0,0.2)]",
    expandedInnerContainer: "min-w-[320px] h-full flex flex-col",
    
    // 🏢 2. Cabecera Institucional del Menú Lateral (Sidebar.jsx)
    panelHeader: "p-8 mb-4 border-b border-white/5",
    brandWrapper: "flex items-center gap-4",
    brandIconWrapper: "p-2.5 bg-indigo-600 rounded-xl shadow-lg shadow-indigo-500/20",
    brandIcon: "w-6 h-6 text-white",
    brandTextWrapper: "flex flex-col",
    panelTitle: "text-xl font-black text-white tracking-widest",
    brandAccent: "text-indigo-500 font-medium",
    panelSubtitle: "text-[10px] text-zinc-500 font-bold uppercase tracking-[0.3em]",
    
    // 🏢 3. Navegación y Enlaces del Menú Lateral (Sidebar.jsx)
    navList: "flex-1 space-y-1 overflow-y-auto custom-scrollbar",
    navItem: "px-2",
    navSubList: "space-y-1",
    sectionTitle: "px-6 text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest mb-2 mt-5",
    navLinkBase: `flex items-center gap-3.5 px-4 py-2.5 ${TOKENS.transition} ${TOKENS.radius} cursor-pointer`,
    navLinkActive: "bg-indigo-600 text-white shadow-lg shadow-indigo-500/35 font-semibold",
    navLinkInactive: "text-zinc-400 hover:text-white hover:bg-white/5 font-medium",
    navIcon: "w-5 h-5 flex-shrink-0",
    navText: "text-xs font-semibold tracking-normal",
    
    // 🏢 4. Botón Toggle y Barra Colapsada (Sidebar.jsx)
    toggleButton: `w-12 h-12 flex items-center justify-center ${TOKENS.radius} bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10 ${TOKENS.transition}`,
    iconButton: "w-6 h-6",
    collapsedNav: "flex-1 flex flex-col gap-3 px-3",
    collapsedIcon: `flex items-center justify-center w-12 h-12 ${TOKENS.radius} ${TOKENS.transition} text-zinc-500 hover:text-white hover:bg-white/5`,
    collapsedActive: "bg-indigo-600 text-white shadow-xl shadow-indigo-500/50",
    
    // 🏢 5. Perfil de Usuario en el Footer del Sidebar (Sidebar.jsx)
    footerContainer: "mt-auto p-4 border-t border-white/5 bg-black/20",
    userWrapper: "relative",
    userButton: `w-full flex items-center gap-3 p-3 ${TOKENS.radius} hover:bg-white/5 ${TOKENS.transition} group`,
    userAvatar: `w-10 h-10 ${TOKENS.radius} bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center text-xs font-black text-white shadow-lg`,
    userInfoWrapper: "flex-1 text-left truncate",
    userName: "text-xs font-black text-white",
    userRole: "text-[10px] text-zinc-500 font-bold uppercase tracking-widest mt-1",
    userChevron: "w-3.5 h-3.5 text-zinc-500 transition-transform",
    userMenu: `absolute bottom-full left-4 right-4 mb-2 p-3 ${TOKENS.glassDark} ${TOKENS.radiusCard} shadow-2xl`,
    logoutButton: "w-full flex items-center gap-3 p-3 text-xs font-black text-red-400 hover:text-red-300 hover:bg-white/5 rounded-xl transition-all uppercase tracking-widest",
    
    // 🏢 6. Área de Contenido Principal (PageShell.jsx, Layout.jsx)
    contentArea: "flex-1 flex flex-col overflow-hidden bg-slate-50",
    topBar: "h-20 bg-white/80 backdrop-blur-xl border-b border-slate-100 flex items-center justify-between px-10 sticky top-0 z-30",
    mainScrollable: "flex-1 overflow-y-auto custom-scrollbar p-6 md:p-12",
    pageContainer: "max-w-[1600px] mx-auto space-y-10",
    pageHeader: "flex flex-col lg:flex-row lg:items-center justify-between gap-10 mb-12",
    headerTitle: "text-4xl font-black text-slate-800 uppercase tracking-tight flex items-center gap-6",
    headerSubtitle: "text-[11px] text-slate-400 font-black uppercase tracking-[0.4em] mt-3 border-l-4 border-indigo-500 pl-4",
    filterBox: `bg-white ${TOKENS.radius} border border-slate-100 p-2 shadow-sm flex items-center gap-2 min-w-[240px]`,
    pageContent: "p-8 md:p-12",
    iconLargeInner: "w-8 h-8",
    searchWrapper: "relative group",
    searchIcon: "absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors",
    iconBoxInnerMuted: "p-3 rounded-2xl text-white font-black flex items-center justify-center shadow-md",
  },

  // =========================================================================
  // 📈 8. DASHBOARD Y PANELES ANALÍTICOS (Dashboard.jsx, Inicio.jsx)
  // (Tarjetas de métricas, gráficos, barras de carga y resumenes)
  // =========================================================================
  dashboard: {
    container: "space-y-10 p-2",
    title: "text-3xl font-black text-slate-800 uppercase tracking-tight",
    grid: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8",
    card: `relative overflow-hidden p-8 ${TOKENS.radiusCard} ${TOKENS.transition} hover:translate-y-[-4px]`,
    cardTitle: "text-[10px] font-black uppercase tracking-[0.2em] mb-2 opacity-80",
    cardValue: "text-4xl font-black tracking-tighter",
    cardIcon: "absolute -bottom-4 -right-4 w-32 h-32 opacity-10 pointer-events-none",
    chartContainer: `p-8 bg-white ${TOKENS.radiusCard} border border-slate-100 ${TOKENS.shadowPremium}`,
    metricCard: `relative overflow-hidden p-8 ${TOKENS.radiusCard} ${TOKENS.transition} hover:translate-y-[-4px] text-white shadow-2xl`,
    metricIconWrapper: "p-2.5 bg-white/10 rounded-xl w-fit backdrop-blur-md",
    loadBarContainer: "w-full bg-slate-100 h-2.5 rounded-full overflow-hidden",
    loadBarFill: "h-full bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-full",
    analyticCard: `${TOKENS.glass} !p-0 overflow-hidden flex flex-col ${TOKENS.radiusCard}`,
  },

  // =========================================================================
  // 🛠️ 9. UTILIDADES Y CARDS GENÉRICOS (UI.Card, UI.Box, Modales y Tablas)
  // =========================================================================
  utils: {
    loadingFull: "fixed inset-0 bg-white/80 backdrop-blur-xl z-[100] flex flex-col items-center justify-center gap-6",
    spinner: "w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin",
    cardWhite: `p-10 bg-white ${TOKENS.radiusCard} border border-slate-100 ${TOKENS.shadowPremium}`,
    badge: "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest",
    highlightCard: "p-6 rounded-[2rem] border border-indigo-100 bg-indigo-50/50 mb-6",
    flexCol: "flex flex-col",
    summaryCard: "bg-slate-50 p-6 rounded-2xl border border-slate-100 space-y-3 w-64",
    flexCenter: "flex items-center justify-center",
    flexBetween: "flex items-center justify-between",
    absoluteFull: "absolute inset-0",
    iconMd: "w-6 h-6",
  },

  text: {
    title: "text-lg font-extrabold text-slate-800 tracking-tight font-heading",
    description: "text-sm text-slate-500 font-medium",
    badge: "px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wide border font-heading",
    price: "text-xl font-bold text-slate-900 font-mono",
    popupHeader: "text-lg font-bold text-slate-800 tracking-tight font-heading",
    highlightCaption: "text-sm font-bold text-slate-800 tracking-tight",
    pageTitle: "text-2xl font-extrabold text-slate-800 tracking-tight",
    sectionTitle: "text-xs font-bold text-slate-500 uppercase tracking-wider font-heading mb-4",
    error: "text-xs font-semibold text-red-500 mt-1 flex items-center gap-1.5",
    label: "text-xs font-bold text-slate-700 tracking-wide mb-1.5 block",
  },

  status: {
    info: "px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-600 text-[10px] font-black uppercase tracking-widest border border-indigo-100",
    success: "px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase tracking-widest border border-emerald-100",
    warning: "px-2 py-0.5 rounded-lg bg-amber-50 text-amber-600 text-[10px] font-black uppercase tracking-widest border border-amber-100",
    danger: "px-2 py-0.5 rounded-lg bg-red-50 text-red-600 text-[10px] font-black uppercase tracking-widest border border-red-100",
  },

  // =========================================================================
  // 🩺 10. MÓDULO EXPEDIENTES Y PORTAFOLIO DE PACIENTES (Pacientes.jsx)
  // (Pestañas clínicas, expediente médico, evoluciones y alertas)
  // =========================================================================
  expediente: {
    loadingWrapper: "flex flex-col items-center justify-center py-32 text-slate-300",
    loadingIcon: "w-12 h-12 animate-spin mb-4",
    loadingText: "font-black uppercase tracking-widest text-xs",
    tabsContainer: "flex gap-2 p-1 bg-slate-100 rounded-2xl w-fit mb-4",
    tabButton: "flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-tight transition-all",
    tabActive: "bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200",
    tabInactive: "text-slate-500 hover:text-slate-800",
    grid: "grid grid-cols-1 md:grid-cols-2 gap-8",
    card: "bg-white p-6 rounded-3xl border border-slate-100 shadow-sm",
    sectionTitle: "text-[11px] font-black text-indigo-500 uppercase tracking-widest mb-6 flex items-center gap-2",
    infoRow: "flex justify-between border-b border-slate-50 pb-2",
    infoLabel: "text-xs font-bold text-slate-400",
    infoLabelTiny: "text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1",
    infoValue: "text-xs font-black text-slate-700 uppercase",
    infoValueNormal: "text-xs font-black text-slate-700",
    infoValueMuted: "text-xs font-bold text-slate-600",
    infoValueMedium: "text-xs font-medium text-slate-600",
    alertCard: "p-6 rounded-3xl border",
    alertDanger: "bg-red-50 border-red-100",
    alertSuccess: "bg-emerald-50 border-emerald-100",
    alertTitle: "text-[11px] font-black uppercase tracking-widest mb-4 flex items-center gap-2",
    alertTitleDanger: "text-red-600",
    alertTitleSuccess: "text-emerald-600",
    alertText: "text-sm font-bold text-slate-800",
    evolutionContainer: "col-span-full bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100",
    evolutionTitle: "text-[11px] font-black text-slate-400 uppercase tracking-widest mb-6",
    evolutionCard: "bg-white p-6 rounded-3xl shadow-sm border border-slate-100",
    evolutionHeader: "flex justify-between items-start mb-4",
    evolutionBadge: "text-[10px] font-black bg-indigo-50 text-indigo-600 px-3 py-1 rounded-lg uppercase",
    evolutionDate: "text-[10px] font-mono text-slate-400",
    evolutionText: "text-sm text-slate-700 leading-relaxed font-medium",
    emptyState: "p-12 text-center text-slate-400 font-bold uppercase tracking-widest text-xs",
    recetaCard: "bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex justify-between items-center group hover:bg-indigo-50/30 transition-all",
    recetaFolio: "text-[10px] font-black text-indigo-500 uppercase tracking-widest leading-none mb-1",
    recetaDiagnostico: "font-black text-slate-800 uppercase tracking-tight",
    recetaDate: "text-[11px] text-slate-400 mt-1",
    citaCard: "bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6",
    citaDateBox: "w-14 h-14 rounded-2xl flex flex-col items-center justify-center font-black",
    citaDateSuccess: "bg-emerald-50 text-emerald-600",
    citaDateWarning: "bg-amber-50 text-amber-600",
    citaBadge: "text-[9px] font-black uppercase tracking-[0.2em] px-3 py-1.5 rounded-xl border",
    citaBadgeSuccess: "bg-emerald-50 text-emerald-600 border-emerald-100",
    citaBadgeInfo: "bg-blue-50 text-blue-600 border-blue-100",
    resultadoGrid: "grid grid-cols-1 md:grid-cols-2 gap-4",
    resultadoCard: "bg-white p-6 rounded-3xl border border-slate-100 shadow-sm hover:ring-2 hover:ring-indigo-500/10 transition-all group",
    resultadoIconBox: "p-2 bg-slate-50 group-hover:bg-indigo-600 group-hover:text-white rounded-xl transition-colors",
    footerError: "text-center py-20 text-slate-400 uppercase font-black text-xs tracking-widest",
    iconSmall: "w-4 h-4",
    iconMedium: "w-6 h-6",
    spaceY4: "space-y-4",
    spaceY6: "space-y-6",
    divider: "mt-4 pt-4 border-t border-slate-200/50",
    italicText: "text-xs text-slate-400 italic",
    textRight: "text-right",
    labelSmall: "text-[10px] font-black text-slate-400 uppercase",
    labelMuted: "text-[11px] text-zinc-400 uppercase tracking-widest font-black",
    valueBold: "text-xs font-bold text-slate-700",
    textTiny: "text-[10px] uppercase leading-none",
    textXl: "text-xl",
    flex1: "flex-1",
    titleBlack: "font-black text-slate-800 uppercase tracking-tight",
    monoTinyMuted: "text-[10px] font-mono text-zinc-400",
    titleSmallBlack: "font-black text-slate-800 uppercase tracking-tight text-sm mb-1",
    captionItalic: "text-[10px] font-bold text-slate-400 uppercase tracking-widest italic"
  },

  // =========================================================================
  // 📅 11. AGENDA Y CITAS MÉDICAS (Citas.jsx y CitasCalendario.jsx)
  // (Pestañas de agenda, tarjetas de médicos, botones de agendamiento)
  // =========================================================================
  citas: {
    tabContainer: "flex p-1.5 bg-slate-100/50 rounded-2xl w-fit mb-8 border border-slate-200/50",
    tabButton: "flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
    tabActive: "bg-white text-indigo-600 shadow-sm",
    tabInactive: "text-slate-500 hover:text-slate-700",
    doctorCard: "bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl hover:border-indigo-200 transition-all group relative overflow-hidden",
    doctorIconWrapper: "w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors",
    doctorBadge: "bg-emerald-50 text-emerald-600 text-[10px] font-black px-3 py-1 rounded-lg uppercase border border-emerald-100",
    doctorTitle: "font-black text-slate-800 text-lg uppercase leading-tight tracking-tighter",
    doctorSub: "text-indigo-600 font-bold text-sm tracking-tight mt-1",
    doctorInfo: "flex items-center text-xs text-slate-500 gap-2 font-medium",
    bookButton: "w-full mt-8 bg-slate-900 text-white py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 transition-all duration-300 shadow-lg hover:shadow-indigo-200 relative z-10",
    statusBadge: "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border",
    statusConfirmada: "bg-emerald-50 text-emerald-600 border-emerald-100",
    statusPendiente: "bg-amber-50 text-amber-600 border-amber-100",
    statusCancelada: "bg-red-50 text-red-600 border-red-100",
  },

  // =========================================================================
  // 💊 12. VADEMÉCUM IA Y FÁRMACOS (Farmacos.jsx)
  // (Monitoreo de sincronización con IA, vademécum y tarjetas de medicamentos)
  // =========================================================================
  farmacos: {
    syncWrapper: "flex flex-col items-center justify-center py-32",
    syncCard: "w-full max-w-lg bg-white/60 backdrop-blur-xl p-10 rounded-[2.5rem] shadow-[0_20px_60px_-15px_rgba(99,102,241,0.2)] border border-white/80 relative overflow-hidden",
    syncTitle: "text-xl font-black text-slate-800 uppercase tracking-tighter mb-1 flex items-center justify-between",
    syncProgressTrack: "h-4 w-full bg-slate-100 rounded-full overflow-hidden relative shadow-inner",
    syncProgressBar: "absolute top-0 left-0 bottom-0 bg-indigo-500",
    drugCard: "bg-white/80 backdrop-blur-md p-8 rounded-[2.5rem] border border-slate-100 shadow-sm relative group transition-all duration-500",
    drugIconBox: "w-16 h-16 bg-slate-50 text-indigo-500 rounded-3xl flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-all duration-500 shadow-inner",
    drugBadge: "text-[10px] font-black px-3 py-1.5 rounded-xl uppercase tracking-widest border",
    drugBadgeNormal: "bg-slate-100/50 text-slate-500 border-slate-200/30",
    drugBadgeIndigo: "bg-indigo-50 text-indigo-600 border-indigo-100/50",
    drugBadgeSuccess: "bg-emerald-50 text-emerald-600 border-emerald-100/50",
    drugBadgeAlert: "mt-4 pt-4 border-t border-slate-50/50 text-center rounded-b-3xl font-black tracking-widest uppercase py-2",
  },

  // =========================================================================
  // ⚙️ 13. CONFIGURACIÓN E INSTITUCIÓN (Configuracion.jsx)
  // (Carga de logotipos, campos fiscales de clínica y guardado de ajustes)
  // =========================================================================
  config: {
    sectionCard: "bg-white/70 backdrop-blur-md rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden",
    sectionHeader: "p-8 border-b border-slate-50 bg-slate-50/50 flex items-center gap-4",
    sectionIcon: "w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white",
    logoWrapper: "w-64 h-64 bg-slate-50 rounded-[2rem] border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden group-hover:border-indigo-400 transition-colors bg-gradient-to-br from-slate-50 to-white",
    changeLogoBtn: "absolute -bottom-4 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-xl hover:bg-indigo-600 transition-all flex items-center gap-2",
    saveButton: "px-12 py-5 bg-indigo-600 text-white rounded-3xl font-black text-xs uppercase tracking-[0.2em] shadow-2xl shadow-indigo-200 hover:bg-slate-900 transition-all flex items-center gap-3",
  },

  // =========================================================================
  // 📥 14. MODAL DE IMPORTACIÓN DE EXCEL/CSV (ImportModal.jsx y UI.Import)
  // (Listas de validación, zona dropzone y reporte de filas creadas)
  // =========================================================================
  importModal: {
    checkList: "bg-slate-50 border border-slate-100 p-5 rounded-[1.5rem] shadow-inner",
    checkItem: "flex items-center gap-2 px-3 py-2 rounded-xl border transition-all",
    checkItemValid: "bg-emerald-50 border-emerald-100 text-emerald-700",
    checkItemInvalid: "bg-red-50 border-red-100 text-red-700",
    checkItemNeutral: "bg-white border-slate-200 text-slate-400",
    dropzone: "relative group border-2 border-dashed rounded-[2rem] p-8 transition-all cursor-pointer",
    dropzoneActive: "border-indigo-400 bg-indigo-50/30",
    dropzoneValid: "border-emerald-300 bg-emerald-50/20",
    dropzoneInvalid: "border-red-300 bg-red-50/20",
    iconWrapper: "p-4 rounded-full mb-4 shadow-xl transition-all",
    resultCard: "p-5 rounded-[1.5rem] flex flex-col items-center shadow-sm",
    errorList: "max-h-56 overflow-y-auto border border-slate-100 rounded-[1.5rem] p-4 bg-slate-50/50 shadow-inner",
  },

  // =========================================================================
  // 🧾 15. FACTURACIÓN Y COTIZACIONES FISCALES (Facturas.jsx y FacturaModal.jsx)
  // (Badges de CFDI 4.0, borradores, timbrado, conceptos y vistas de listado)
  // =========================================================================
  facturas: {
    badgeTimbrada: "bg-emerald-50 text-emerald-600 border-emerald-100 flex items-center gap-1",
    badgeCancelada: "bg-red-50 text-red-600 border-red-100",
    badgeBorrador: "bg-slate-100 text-slate-500 border-slate-200",
    conceptRow: "p-4 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-12 gap-3 items-center",
    conceptInput: "w-full text-xs font-medium bg-white border border-slate-200 rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 outline-none",
    conceptTotal: "block text-xs font-bold text-slate-800 bg-white border border-slate-200 rounded-lg p-2",
    emptyConcepts: "p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-2xl",
    filterBar: "flex justify-between items-center flex-wrap gap-4 mb-6",
    dateCol: "flex items-center gap-1.5 text-xs text-slate-600 font-medium",
    totalText: "text-sm font-black text-slate-900 font-mono",
    formatButtonGroup: "flex gap-1 p-1 bg-slate-50 rounded-xl border border-slate-200",
    formatButton: "p-1.5 text-slate-500 hover:text-indigo-600 transition-colors",
    satActionsWrapper: "flex gap-1.5 items-center",
    btnSandbox: "px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg text-[9px] font-black uppercase tracking-wider hover:bg-indigo-100 border border-indigo-200 transition-all flex items-center gap-1",
    btnEmitirSAT: "px-2.5 py-1 bg-red-600 text-white rounded-lg text-[9px] font-black uppercase tracking-wider hover:bg-red-700 shadow-md shadow-red-200 transition-all flex items-center gap-1 animate-pulse"
  },

  // =========================================================================
  // 🔬 16. MÓDULO LABORATORIO E INTERFACES LIS (Laboratorio.jsx)
  // (Pestañas clínicas, trazabilidad de muestras y resultados de analizadores)
  // =========================================================================
  laboratorio: {
    tabContainer: "flex p-1.5 bg-slate-100/50 rounded-2xl w-fit mb-8 border border-slate-200/50",
    tabButton: "flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
    tabActive: "bg-white text-indigo-600 shadow-sm",
    tabInactive: "text-slate-500 hover:text-slate-700",
    actionsWrapper: "flex gap-3 items-center flex-wrap",
    tabWrapper: "mb-6",
    priceCol: "flex flex-col gap-0.5",
    priceText: "font-mono font-black text-sm text-slate-800",
    ivaText: "font-mono text-[10px] text-slate-400 font-bold",
    reportHeader: "flex justify-end",
    tourButton: "flex items-center gap-1.5 font-black text-xs uppercase tracking-wider text-slate-600 bg-slate-100 hover:bg-slate-200 px-4 py-2 rounded-xl transition-all"
  },

  // =========================================================================
  // 📊 16b. MÓDULO MONITOREO DE RESULTADOS Y LIS (MonitoreoResultados.jsx)
  // (Banderas pánicas, badges de validación, simulaciones y vista raw HL7)
  // =========================================================================
  monitoreoResultados: {
    topActions: "flex items-center gap-3 flex-wrap",
    panicBadge: "px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest bg-red-50 text-red-600 border border-red-200 animate-pulse flex items-center gap-1.5",
    validatedBadge: "px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center gap-1.5",
    pendingBadge: "px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest bg-amber-50 text-amber-600 border border-amber-200 flex items-center gap-1.5",
    btnSimulate: "bg-purple-600 hover:bg-purple-700 text-white shadow-purple-200",
    btnMonitor: "bg-slate-900 hover:bg-slate-800 text-white",
    filterContainer: "flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm mb-6",
    tableWrapper: "bg-white border border-slate-100 rounded-3xl overflow-hidden shadow-sm",
    paramRow: "flex items-center gap-2",
    paramText: "font-mono text-xs font-bold text-slate-700",
    outOfRangeBadge: "text-[9px] bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-black uppercase"
  },

  // =========================================================================
  // 🏷️ 17. BADGES Y ETIQUETAS MAESTRAS DE ESTADO (UI.Badge)
  // =========================================================================
  badges: {
    base: "px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest border",
    info: "bg-indigo-50 text-indigo-600 border-indigo-100",
    success: "bg-emerald-50 text-emerald-600 border-emerald-100",
    warning: "bg-amber-50 text-amber-600 border-amber-100",
    danger: "bg-red-50 text-red-600 border-red-100",
    gray: "bg-slate-50 text-slate-500 border-slate-100",
    mono: "bg-slate-100 text-slate-600 rounded-lg text-[10px] font-black font-mono px-3 py-1",
  },

  // =========================================================================
  // 🧭 18. NAVEGACIÓN POR PESTAÑAS (UI.NavTabs)
  // =========================================================================
  navTabs: {
    container: "flex flex-wrap gap-2 mb-6",
    tabActive: "flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold transition-all duration-300 bg-indigo-600 text-white shadow-lg shadow-indigo-600/20",
    tabInactive: "flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold transition-all duration-300 bg-white text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 border border-slate-100 hover:border-indigo-100",
    iconActive: "w-5 h-5 text-white",
    iconInactive: "w-5 h-5 opacity-70",
  },

  // =========================================================================
  // 🧩 19. CELDAS Y ACCIONES DE TABLAS (UI.TD_TitleDesc, UI.TD_Actions)
  // =========================================================================
  tableHelpers: {
    actionsWrapper: "flex items-center justify-end gap-1 shrink-0 whitespace-nowrap",
    actionDanger: "p-2 rounded-xl transition-all duration-200 text-red-400 hover:bg-red-50 hover:text-red-600 active:bg-red-100",
    actionPrimary: "p-2 rounded-xl transition-all duration-200 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 active:bg-indigo-100",
    actionSuccess: "p-2 rounded-xl transition-all duration-200 text-emerald-500 hover:bg-emerald-50 hover:text-emerald-600 active:bg-emerald-100",
    actionWarning: "p-2 rounded-xl transition-all duration-200 text-amber-500 hover:bg-amber-50 hover:text-amber-600 active:bg-amber-100",
    titleDescContainer: "flex items-center gap-3",
    iconBox: "w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center border border-slate-100/50 hidden sm:flex",
    titleText: "text-sm font-bold text-slate-700 block line-clamp-1",
    descText: "text-[11px] font-bold text-slate-400 uppercase tracking-wider",
  },

  // =========================================================================
  // 📦 20. CONTENEDORES DE CAMPOS (UI.Input, UI.Date)
  // =========================================================================
  fieldWrapper: {
    container: "space-y-1.5 w-full",
    relative: "relative flex-1",
    iconLeft: "absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10",
    iconRight: "absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10",
    dateIcon: "absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none z-10",
    spinnerWrapper: "absolute right-4 top-1/2 -translate-y-1/2",
    spinner: "w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin",
  },

  // =========================================================================
  // 🔍 21. BUSCADOR CIE-11 (UI.CIE11Search)
  // =========================================================================
  cie11Search: {
    wrapper: "space-y-4",
    inputGroup: "relative group",
    searchIcon: "absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors pointer-events-none z-10",
    dropdown: "max-h-52 overflow-y-auto space-y-2 pr-2 custom-scrollbar mt-2",
    itemButton: "w-full text-left p-3 rounded-2xl border border-slate-100 hover:border-indigo-200 bg-slate-50/70 hover:bg-white transition-all group",
    codeChip: "text-[9px] font-black px-2 py-0.5 rounded-lg bg-slate-100 text-slate-500 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors w-fit mb-1",
    nameText: "text-[11px] font-black uppercase truncate text-slate-700 group-hover:text-indigo-900",
  },

  // =========================================================================
  // 📅 24. COMPONENTE: CALENDARIO DE CITAS (CitasCalendario.jsx)
  // =========================================================================
  citasCalendario: {
    container: "space-y-8 relative",
    headerCard: "p-8 bg-white/90 backdrop-blur-xl border border-slate-100 rounded-[2.5rem] shadow-premium flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-20",
    periodSummaryText: "text-xs font-bold text-slate-400 uppercase tracking-widest mt-0.5",
    filterSelectWrapper: "w-64 relative z-30",
    navGroup: "flex items-center gap-3",
    navButton: "p-3 bg-slate-100 hover:bg-indigo-600 hover:text-white rounded-2xl transition-all text-slate-600 shadow-sm",
    todayButton: "px-3 py-1.5 text-xs font-black uppercase tracking-wider text-indigo-600 hover:bg-white rounded-lg transition-colors",
    monthTitle: "text-2xl font-black text-slate-800 uppercase tracking-tight font-heading min-w-[200px]",
    legendGroup: "flex flex-wrap items-center gap-4 bg-slate-50/80 p-3 rounded-2xl border border-slate-100/80",
    legendItem: "flex items-center gap-2 text-[10px] font-black uppercase tracking-wider text-slate-500 font-mono",
    dot: "w-2.5 h-2.5 rounded-full",
    gridContainer: "grid grid-cols-1 lg:grid-cols-12 gap-8 relative z-10",
    monthMatrix: "lg:col-span-8 bg-white/90 backdrop-blur-xl border border-slate-100 rounded-[2.5rem] p-6 shadow-premium",
    weekdayHeader: "grid grid-cols-7 gap-2 mb-3 text-center",
    weekdayText: "py-2 text-[11px] font-black uppercase tracking-widest text-slate-400 font-mono",
    daysGrid: "grid grid-cols-7 gap-2",
    dayCell: "min-h-[90px] p-2.5 rounded-2xl border transition-all duration-300 flex flex-col justify-between group cursor-pointer relative overflow-hidden text-left",
    dayCellCurrent: "bg-white border-slate-100 hover:border-indigo-400 hover:shadow-lg",
    dayCellOther: "bg-slate-50/40 border-transparent opacity-40 hover:opacity-100",
    dayCellSelected: "ring-2 ring-indigo-500 border-indigo-500 bg-indigo-50/20 shadow-md",
    dayNumber: "text-xs font-black transition-colors w-6 h-6 flex items-center justify-center rounded-lg",
    dayNumberText: "text-slate-700 group-hover:text-indigo-600",
    dayNumberSelected: "bg-indigo-600 text-white shadow-sm",
    dayNumberToday: "bg-amber-400 text-slate-900 shadow-sm",
    dayBadge: "px-1.5 py-0.5 rounded-full bg-slate-900 text-white text-[9px] font-black",
    previewContainer: "mt-2 space-y-1 w-full overflow-hidden",
    previewChipConfirmada: "text-[9px] font-bold p-1 rounded-md truncate flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-100",
    previewChipPendiente: "text-[9px] font-bold p-1 rounded-md truncate flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-100",
    previewChipDefault: "text-[9px] font-bold p-1 rounded-md truncate flex items-center gap-1 bg-slate-100 text-slate-600",
    moreChip: "text-[9px] font-extrabold text-indigo-600 block text-right",
    detailCard: "lg:col-span-4 bg-white/90 backdrop-blur-xl border border-slate-100 rounded-[2.5rem] p-6 shadow-premium flex flex-col",
    detailHeader: "border-b border-slate-100 pb-4 mb-4 flex justify-between items-center",
    detailHeaderLabel: "text-[10px] font-black text-slate-400 uppercase tracking-widest block",
    detailTitle: "text-base font-black text-slate-800 capitalize",
    detailBadge: "px-3 py-1 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-full text-xs font-black font-mono",
    detailList: "flex-1 overflow-y-auto space-y-3 pr-1 max-h-[500px] custom-scrollbar",
    emptyDetail: "py-16 text-center text-slate-400 space-y-3",
    emptyTitle: "font-black text-xs uppercase tracking-wider",
    emptySubtitle: "text-[10px] text-slate-400 mt-1",
    citaItem: "p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-3 hover:border-indigo-200 transition-all group",
    timeBadge: "flex items-center gap-2 bg-white px-2.5 py-1 rounded-xl border border-slate-200 shadow-sm",
    timeText: "text-xs font-black text-slate-800 font-mono",
    doctorRow: "flex items-center gap-2 text-xs font-black text-slate-800",
    doctorSpecialtyBadge: "text-[9px] font-bold bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded",
    pacienteRow: "text-xs font-medium text-slate-600 pl-6",
    pacienteLabel: "text-slate-400 font-bold uppercase text-[10px] block",
    pacienteName: "font-bold text-slate-700",
    motivoText: "text-[11px] text-slate-500 italic pl-6 pt-1 border-t border-slate-200/50 mt-2",
    actionRow: "flex gap-2 pt-2 border-t border-slate-200/60 justify-end"
  },
  // =========================================================================
  // 🤖 25. COMPONENTE: ASISTENTE IA JARVIS (JarvisAssistant.jsx)
  // =========================================================================
  jarvis: {
    floatingContainer: "fixed bottom-6 right-6 z-[100] flex flex-col items-end",
    floatingButton: "fixed bottom-8 right-8 z-50 p-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-full shadow-2xl shadow-purple-500/30 hover:scale-110 active:scale-95 transition-all group flex items-center gap-3 border border-white/20",
    floatingText: "text-xs font-black uppercase tracking-widest pr-2 hidden group-hover:inline-block transition-all",
    modalOverlay: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md",
    container: "w-full max-w-lg bg-slate-900 border border-white/10 rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col h-[600px] text-white relative",
    header: "p-6 border-b border-white/10 bg-slate-950/50 flex items-center justify-between backdrop-blur-xl",
    logoGroup: "flex items-center gap-3",
    avatar: "w-10 h-10 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/20",
    title: "text-sm font-black uppercase tracking-wider text-white",
    subtitle: "text-[10px] font-bold text-purple-400 uppercase tracking-widest flex items-center gap-1",
    chatBody: "flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar bg-slate-950/20",
    emptyStateChat: "text-center text-slate-500 text-xs mt-10",
    messageUser: "ml-auto bg-indigo-600 text-white p-4 rounded-2xl rounded-tr-none text-xs font-medium max-w-[80%] shadow-lg shadow-indigo-600/20",
    messageJarvis: "mr-auto bg-slate-800/80 border border-white/5 text-slate-200 p-4 rounded-2xl rounded-tl-none text-xs font-medium max-w-[85%] space-y-2 backdrop-blur-md shadow-lg",
    inputForm: "p-3 bg-slate-950/80 border-t border-slate-800 flex gap-2 items-center",
    inputField: "flex-1 bg-slate-900 border border-slate-700 text-white text-xs px-3 py-2 rounded-xl focus:outline-none focus:ring-1 focus:ring-purple-500 font-medium",
    sendButton: "p-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl hover:opacity-90 active:scale-95 transition-all shadow-lg shadow-purple-500/20 disabled:opacity-50",
    
    // Visor de Resultados Emergente (Modal Visor de Datos)
    viewerOverlay: "fixed inset-0 z-[110] bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-md",
    viewerContainer: "bg-slate-900/90 border border-white/10 shadow-2xl rounded-3xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden text-white",
    viewerHeader: "p-6 border-b border-white/10 flex justify-between items-center bg-gradient-to-r from-cyan-900/20 to-transparent",
    viewerTitle: "text-xl font-black text-white uppercase tracking-wider flex items-center gap-3",
    pulseDotCyan: "w-3 h-3 bg-cyan-400 rounded-full animate-pulse shadow-[0_0_10px_rgba(34,211,238,0.8)]",
    viewerSubtitle: "text-cyan-400 text-xs mt-1",
    viewerContent: "p-6 overflow-y-auto flex-1 flex flex-col gap-4 custom-scrollbar",
    viewerCard: "bg-white/5 border border-white/10 p-4 rounded-2xl flex justify-between items-center hover:bg-white/10 transition-colors",
    iconWrapperRecetas: "bg-emerald-500/20 text-emerald-400 p-3 rounded-xl",
    iconWrapperCotizaciones: "bg-amber-500/20 text-amber-400 p-3 rounded-xl",
    iconWrapperLaboratorio: "bg-rose-500/20 text-rose-400 p-3 rounded-xl",
    iconWrapperFacturas: "bg-blue-500/20 text-blue-400 p-3 rounded-xl",
    viewerItemTitle: "text-white font-bold text-sm",
    viewerItemMeta: "text-slate-400 text-xs"
  },

  // =========================================================================
  // 💼 26. COMPONENTE: PORTAFOLIO DE PACIENTES (PortafolioPacientes.jsx)
  // =========================================================================
  portafolioPacientes: {
    searchBar: "flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-200 shadow-sm gap-4 mb-6",
    grid: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4",
    card: "bg-white border border-slate-200 p-5 rounded-2xl shadow-sm hover:shadow-md hover:border-indigo-300 transition-all cursor-pointer group flex flex-col justify-between h-full",
    iconBox: "w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mb-3 group-hover:bg-indigo-600 group-hover:text-white transition-colors",
    title: "font-bold text-slate-800 text-lg uppercase tracking-tight line-clamp-2",
    metaRow: "mt-4 pt-4 border-t border-slate-100 flex justify-between items-center text-sm",
    metaLabel: "text-slate-400 text-[10px] font-bold uppercase tracking-wider",
    metaValue: "font-black text-indigo-600",
    metaValueDate: "font-bold text-slate-600",
    emptyState: "col-span-full text-center py-12 text-slate-400",
    emptyTitle: "font-bold",
    emptySubtitle: "text-sm"
  },

  // =========================================================================
  // 🔬 27. COMPONENTE: TABLA DE REPORTES LIS (ReportesLaboratorioTab.jsx)
  // =========================================================================
  reportesLaboratorioTab: {
    container: "space-y-6 py-6",
    searchBar: "flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-200 shadow-sm gap-4",
    tableWrapper: "bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm",
    statusButtonBase: "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all",
    statusButtonActive: "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100",
    statusButtonInactive: "bg-white text-slate-500 border-slate-200 hover:bg-slate-50",
    traceabilityWrapper: "flex items-center gap-1.5",
    muestrasBadge: "text-[10px] font-black text-slate-600 bg-slate-100 px-2 py-1 rounded-lg border border-slate-200 font-mono",
    firmadoBadge: "text-[9px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-black uppercase flex items-center gap-1 border border-emerald-100",
    pendienteFirmaBadge: "text-[9px] bg-slate-50 text-slate-400 px-2 py-0.5 rounded font-black uppercase flex items-center gap-1"
  },

  // =========================================================================
  // 🔒 28. COMPONENTE: E.FIRMA (SAT) VINCULACIÓN Y ESTADO (EFirmaModal.jsx / Configuracion.jsx)
  // =========================================================================
  efirma: {
    cardActive: "bg-gradient-to-br from-emerald-50/80 to-teal-50/60 border border-emerald-200/80 p-6 rounded-3xl space-y-4 shadow-sm relative overflow-hidden",
    cardPending: "bg-gradient-to-br from-amber-50/80 to-orange-50/60 border border-amber-200/80 p-6 rounded-3xl space-y-4 shadow-sm relative overflow-hidden",
    badgeLinked: "px-3.5 py-1.5 bg-emerald-600 text-white rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 shadow-md shadow-emerald-200 w-fit",
    badgeUnlinked: "px-3.5 py-1.5 bg-amber-500 text-white rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 shadow-md shadow-amber-200 w-fit animate-pulse",
    fileUploadArea: "border-2 border-dashed border-slate-200 bg-slate-50/80 hover:bg-indigo-50/50 hover:border-indigo-300 p-5 rounded-2xl transition-all cursor-pointer text-center space-y-2 group",
    rfcText: "font-mono text-sm font-black text-slate-800 tracking-wider",
    certText: "font-mono text-xs text-slate-500 tracking-widest truncate"
  },

  // =========================================================================
  // 🖥️ 29. MODAL: MONITOR DE MAQUINAS LIS (MachineMonitorModal.jsx)
  // =========================================================================
  machineMonitorModal: {
    infoBox: "flex flex-col gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100",
    infoText: "text-[11px] text-slate-500 font-medium tracking-wide",
    loadingWrapper: "flex flex-col items-center justify-center py-16",
    loadingSpinner: "w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4",
    loadingText: "text-xs text-slate-400 font-bold uppercase tracking-widest animate-pulse",
    emptyWrapper: "flex flex-col items-center justify-center py-16 bg-slate-50 rounded-3xl border border-dashed border-slate-200",
    emptyIconBox: "bg-white p-4 rounded-full shadow-sm mb-4",
    emptyTitle: "text-sm font-bold text-slate-600",
    emptySubtitle: "text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1",
    processList: "space-y-4 max-h-[55vh] overflow-y-auto pr-2 custom-scrollbar",
    processCard: "bg-white border border-slate-100 p-5 rounded-3xl shadow-sm hover:shadow-md transition-all space-y-3",
    etaBadge: "flex items-center gap-1 text-[10px] font-black text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-100",
    paramTag: "text-[9px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg border border-slate-200 font-bold uppercase",
    progressValue: "text-2xl font-black text-slate-900 font-mono italic",
    progressPercent: "text-indigo-500 text-sm",
    progressBarTrack: "relative w-full h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50 p-[2px]",
    progressBarCompleted: "h-full rounded-full shadow-lg bg-gradient-to-r from-emerald-400 to-emerald-600 shadow-emerald-200",
    progressBarActive: "h-full rounded-full shadow-lg bg-gradient-to-r from-indigo-400 to-indigo-600 shadow-indigo-200 animate-pulse"
  },

  // =========================================================================
  // ⚡ 30. MODAL: CAPTURA RAPIDA Y HL7 (ExtractionModal.jsx)
  // =========================================================================
  extractionModal: {
    container: "space-y-6 py-2",
    toggleWrapper: "flex bg-slate-100 p-1 rounded-xl",
    toggleBtnActive: "flex-1 py-2 text-[10px] uppercase tracking-wider font-bold rounded-lg transition-all bg-white shadow-sm text-indigo-700 flex items-center justify-center gap-2",
    toggleBtnInactive: "flex-1 py-2 text-[10px] uppercase tracking-wider font-bold rounded-lg transition-all text-slate-500 hover:text-slate-700 flex items-center justify-center gap-2",
    infoBox: "bg-indigo-50 border border-indigo-100 p-4 rounded-2xl flex items-start gap-3",
    infoTextGroup: "flex-1 flex justify-between items-center flex-wrap gap-2",
    infoText: "text-xs text-indigo-700 font-medium leading-relaxed",
    sampleBtn: "text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-100 hover:bg-indigo-200 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1 shrink-0 cursor-pointer",
    textarea: "w-full h-48 p-4 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm font-mono placeholder:text-slate-300",
    templateMinHeight: "space-y-4 min-h-[50vh]",
    previewHeader: "flex justify-between items-center bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100",
    previewTitle: "text-xs font-black uppercase text-indigo-900 tracking-wider flex items-center gap-2",
    previewGrid: "grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[50vh] overflow-y-auto p-1 custom-scrollbar",
    previewItem: "p-3 bg-white rounded-xl border border-slate-200 shadow-sm hover:border-indigo-300 transition-all flex items-center justify-between"
  },

  // =========================================================================
  // 📏 28. TAMAÑOS Y VARIANTES DE BOTONES (UI.Btn)
  // =========================================================================
  btnSizes: {
    sm: "px-3 py-1.5 text-[10px]",
    md: "",
    lg: "px-6 py-3 text-sm",
    iconSm: "w-3.5 h-3.5",
    iconMd: "w-5 h-5",
    disabled: "opacity-50 cursor-not-allowed grayscale",
  },

  // =========================================================================
  // 🔘 29. SELECTORES TIPO RADIO BUTTON (UI.DynamicField tipo 'radio')
  // =========================================================================
  radioSelector: {
    container: "flex flex-col gap-1.5 text-left",
    wrapper: "flex items-center gap-1 bg-slate-100 p-1.5 rounded-2xl border border-slate-200 shadow-inner",
    buttonBase: "flex-1 py-2.5 px-3 text-xs font-black rounded-xl transition-all",
    buttonActive: "bg-indigo-600 text-white shadow-md shadow-indigo-200",
    buttonInactive: "text-slate-500 hover:text-slate-800 hover:bg-slate-200/50",
  },

  // =========================================================================
  // 🎟️ 31. GESTIÓN DE TURNOS Y PANTALLA TV (Turnos.jsx / TurnosPantallaTV.jsx)
  // =========================================================================
  turnos: {
    container: "space-y-8",
    bannerHero: "p-8 bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 rounded-[2.5rem] text-white shadow-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative overflow-hidden",
    callButton: "px-8 py-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-black text-sm uppercase tracking-widest rounded-2xl shadow-xl shadow-emerald-900/40 hover:scale-105 active:scale-95 transition-all flex items-center gap-3 shrink-0 cursor-pointer",
    tvButton: "px-6 py-4 bg-white/10 hover:bg-white/20 text-white font-black text-xs uppercase tracking-widest rounded-2xl border border-white/20 transition-all flex items-center gap-2 cursor-pointer",
    gridColumns: "grid grid-cols-1 lg:grid-cols-3 gap-6",
    columnHeader: "flex items-center justify-between pb-3 border-b border-slate-200 mb-4",
    columnTitle: "text-xs font-black text-slate-700 uppercase tracking-widest flex items-center gap-2",
    ticketCard: "p-5 bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all space-y-4 relative group overflow-hidden",
    ticketActive: "p-6 bg-gradient-to-br from-indigo-50/90 to-purple-50/90 border-2 border-indigo-500 rounded-3xl shadow-lg space-y-4 relative overflow-hidden animate-pulse",
    ticketNumber: "text-3xl font-black text-indigo-600 font-mono tracking-tighter",
    ticketNumberActive: "text-4xl font-black text-indigo-700 font-mono tracking-tighter",
    badgeNormal: "px-2.5 py-1 bg-slate-100 text-slate-600 text-[10px] font-black uppercase tracking-widest rounded-lg",
    badgePreferencial: "px-2.5 py-1 bg-amber-100 text-amber-800 text-[10px] font-black uppercase tracking-widest rounded-lg border border-amber-200",
    badgeAlta: "px-2.5 py-1 bg-red-100 text-red-700 text-[10px] font-black uppercase tracking-widest rounded-lg border border-red-200",
    tvScreen: "min-h-screen bg-slate-100/90 text-slate-800 p-6 md:p-10 flex flex-col justify-between relative overflow-hidden font-sans select-none",
    tvHeader: "flex justify-between items-center bg-white border border-slate-200/80 p-5 rounded-3xl shadow-sm mb-6 relative z-10",
    tvSquareIconBox: "w-14 h-14 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0",
    tvHeroCall: "p-10 md:p-14 bg-white border-2 border-blue-500 rounded-[3rem] shadow-2xl text-center space-y-6 relative overflow-hidden",
    tvNumberBig: "text-8xl md:text-9xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-slate-900 font-mono tracking-tighter drop-shadow-sm animate-pulse",
    tvSidebarCard: "bg-white border border-slate-200/80 p-6 rounded-[2.5rem] flex flex-col justify-between shadow-md h-full",
    tvTurnoItem: "p-4 bg-slate-50 border border-slate-200/80 rounded-xl flex justify-between items-center shadow-sm"
  },

  // =========================================================================
  // 🏧 32. KIOSCO DE TOMA DE TICKETS AUTOSERVICIO EN PLANTEL/CLÍNICA (TurnosKiosco.jsx)
  // Tema Blanco Premium con Acentos Azul Institucional y Letras Oscuras
  // =========================================================================
  turnosKiosco: {
    // 🏢 1. Estructura General del Plantel / Pantalla del Kiosco
    screen: "min-h-screen bg-slate-100/90 text-slate-800 p-4 md:p-8 flex flex-col justify-between relative overflow-hidden select-none font-sans pb-32",
    orbBlue: "absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-500/10 rounded-full blur-[140px] pointer-events-none animate-pulse",
    orbIndigo: "absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-500/10 rounded-full blur-[140px] pointer-events-none animate-pulse delay-700",

    // 🏷️ 2. Encabezado del Plantel y Navegación
    header: "flex justify-between items-center relative z-10 border-b border-slate-200/80 pb-4 bg-white/70 backdrop-blur-md px-6 py-4 rounded-3xl shadow-sm border",
    headerNavGroup: "flex items-center gap-4",
    headerTitleGroup: "text-right",
    backButton: "p-3 bg-slate-100 hover:bg-blue-50 hover:text-blue-600 rounded-2xl border border-slate-200 text-slate-700 transition-all flex items-center gap-2 text-xs font-black uppercase tracking-wider cursor-pointer shadow-sm",
    backIcon: "w-4 h-4 text-blue-600",
    title: "text-lg md:text-2xl font-black uppercase tracking-widest text-slate-900",
    subtitle: "text-[10px] md:text-xs text-blue-600 font-black uppercase tracking-[0.3em]",

    // ✍️ 3. Campo de Entrada de Nombre y Teclado Táctil
    mainContainer: "my-auto py-4 relative z-10 max-w-6xl mx-auto w-full",
    motionWrapper: "space-y-6",
    inputCard: "max-w-2xl mx-auto bg-white border border-slate-200/80 p-5 rounded-3xl shadow-sm space-y-2",
    inputLabelWrapper: "flex justify-between items-center px-2",
    inputLabel: "text-[11px] font-black uppercase text-blue-600 tracking-wider",
    keyboardToggleBtn: "text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 uppercase tracking-wider bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-xl transition-all cursor-pointer border border-blue-200/60",
    keyboardToggleIcon: "w-4 h-4",
    inputFieldWrapper: "relative flex items-center",
    inputField: "w-full bg-slate-50 border-2 border-slate-200 focus:border-blue-500 rounded-2xl px-5 py-4 text-base font-bold text-slate-800 placeholder-slate-400 focus:outline-none text-center transition-all cursor-pointer shadow-inner",
    clearInputBtn: "absolute right-4 p-1 text-slate-400 hover:text-slate-600 cursor-pointer",
    clearIcon: "w-5 h-5",

    // 🩺 4. Sección de Selección de Servicios del Plantel
    sectionHeaderWrapper: "text-center space-y-1",
    sectionHeaderText: "text-xs font-black text-slate-500 uppercase tracking-[0.4em]",
    serviceGrid: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 max-w-6xl mx-auto",
    serviceCard: "p-6 md:p-8 rounded-[2.5rem] text-left shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer group relative overflow-hidden border border-white/40",
    serviceIconBadgeWrapper: "flex justify-between items-start mb-4",
    serviceIconBox: "w-14 h-14 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center text-white shadow-lg",
    serviceIcon: "w-7 h-7 group-hover:scale-110 transition-transform",
    serviceBadge: "px-3 py-1 bg-white/20 rounded-full text-[10px] font-black uppercase tracking-widest text-white backdrop-blur-md border border-white/30",
    serviceTitleGroup: "space-y-1",
    serviceTitle: "text-2xl font-black text-white uppercase tracking-tight",
    serviceSub: "text-xs text-white/90 font-medium",
    serviceActionText: "mt-4 flex items-center justify-end text-xs font-black uppercase tracking-widest text-white/95 group-hover:translate-x-1 transition-transform",

    // 🎫 5. Comprobante de Ticket Generado para el Cliente
    ticketConfirmCard: "bg-white border-2 border-blue-500 rounded-[3rem] p-8 md:p-12 text-center max-w-2xl mx-auto shadow-2xl space-y-6 relative overflow-hidden",
    ticketIconWrapper: "w-20 h-20 bg-blue-50 text-blue-600 rounded-3xl flex items-center justify-center mx-auto border border-blue-200 shadow-md animate-bounce no-print",
    ticketIcon: "w-12 h-12",
    ticketEmitidoTag: "text-xs font-black uppercase tracking-[0.4em] text-blue-600 block no-print",
    ticketNumberHeader: "space-y-2 border-b border-slate-200 pb-4",
    ticketNumberLabel: "text-xs font-black text-slate-400 uppercase tracking-widest block",
    ticketNumberText: "text-8xl md:text-9xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-slate-900 font-mono tracking-tighter block drop-shadow-sm",
    ticketPatientBadge: "p-4 bg-blue-50/80 border border-blue-100 rounded-2xl text-slate-800 space-y-1",
    ticketPatientName: "text-lg font-black text-slate-900",
    ticketServiceName: "text-xs text-blue-600 font-black uppercase tracking-wider",
    ticketInstructionsWrapper: "text-xs text-slate-500 font-bold uppercase tracking-wider space-y-2 no-print",
    ticketInstructionsText: "flex items-center justify-center gap-2 text-amber-600 font-black",
    ticketCountdownText: "text-[10px] text-slate-400 font-bold",
    ticketCountdownNumber: "text-blue-600 font-black text-sm font-mono",
    ticketActionButtonsWrapper: "flex flex-wrap justify-center gap-3 no-print",
    ticketPrintBtn: "px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-lg shadow-blue-500/20 transition-all cursor-pointer flex items-center gap-2",
    ticketAnotherBtn: "px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-xs uppercase tracking-widest rounded-2xl border border-slate-200 transition-all cursor-pointer",

    // ⌨️ 6. Teclado Virtual Táctil para Pantalla / Tablet del Plantel
    keyboardContainer: "fixed bottom-0 left-0 right-0 z-50 bg-white/95 border-t-2 border-blue-500/40 p-4 md:p-6 backdrop-blur-2xl shadow-[0_-10px_40px_rgba(0,0,0,0.12)] max-w-4xl mx-auto rounded-t-[2.5rem]",
    keyboardHeader: "flex justify-between items-center pb-3 border-b border-slate-200 mb-4",
    keyboardTitle: "text-xs font-black uppercase tracking-widest text-blue-600 flex items-center gap-2",
    keyboardControlsGroup: "flex items-center gap-3",
    keyboardCapsBtnActive: "px-3 py-1.5 rounded-xl text-xs font-black uppercase border transition-all cursor-pointer bg-blue-600 border-blue-500 text-white shadow-sm",
    keyboardCapsBtnInactive: "px-3 py-1.5 rounded-xl text-xs font-black uppercase border transition-all cursor-pointer bg-slate-100 border-slate-200 text-slate-600",
    keyboardCloseBtn: "p-1.5 bg-red-50 text-red-500 hover:bg-red-100 rounded-xl transition-all cursor-pointer",
    keyboardRowsWrapper: "space-y-2 max-w-3xl mx-auto",
    keyboardRow: "flex justify-center gap-1.5 md:gap-2",
    keyButton: "flex-1 max-w-[50px] md:max-w-[60px] h-12 md:h-14 bg-slate-100 hover:bg-blue-600 active:bg-blue-700 text-slate-800 hover:text-white font-black text-lg md:text-xl rounded-xl border border-slate-200 shadow-sm active:scale-95 transition-all flex items-center justify-center cursor-pointer",
    keyboardBottomRow: "flex justify-center gap-2 pt-2",
    keyClearBtn: "px-4 h-12 md:h-14 bg-red-50 hover:bg-red-100 text-red-600 font-black text-xs uppercase tracking-wider rounded-xl border border-red-200 transition-all cursor-pointer",
    keySpaceBtn: "flex-1 max-w-md h-12 md:h-14 bg-slate-100 hover:bg-blue-600 active:bg-blue-700 text-slate-800 hover:text-white font-black text-xs uppercase tracking-widest rounded-xl border border-slate-200 shadow-sm transition-all cursor-pointer",
    keyBackspaceBtn: "px-4 md:px-6 h-12 md:h-14 bg-amber-50 hover:bg-amber-100 text-amber-700 font-black text-xs uppercase tracking-wider rounded-xl border border-amber-200 transition-all flex items-center gap-1 cursor-pointer",
    keyDoneBtn: "px-6 h-12 md:h-14 bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-widest rounded-xl shadow-md transition-all cursor-pointer",

    // 🏢 7. Pie de Página Institucional del Plantel
    footerWrapper: "relative z-10 border-t border-slate-200/80 pt-4 text-center",
    footerText: "text-[10px] text-slate-400 font-black uppercase tracking-[0.3em]"
  },

  // =========================================================================
  // 🟢 33. AGENTE DE WHATSAPP Y BOT IA (WhatsAppAgent.jsx)
  // (Vinculación QR, monitor de estado en vivo, consola de prueba y bot IA)
  // =========================================================================
  whatsapp: {
    // 📱 1. Contenedor y Encabezado Principal (WhatsAppAgent.jsx)
    container: "space-y-8 pb-12 font-sans",
    bannerHero: "p-8 bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 rounded-[2.5rem] text-white shadow-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative overflow-hidden border border-emerald-500/30",
    bannerContentWrapper: "space-y-2 max-w-2xl relative z-10",
    bannerBadge: "px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-black uppercase tracking-widest rounded-full inline-flex items-center gap-1.5 backdrop-blur-md",
    bannerSparkleIcon: "w-4 h-4 text-emerald-400 animate-spin",
    bannerTitle: "text-3xl md:text-4xl font-black text-white uppercase tracking-tight",
    bannerSubtitle: "text-sm text-emerald-100/80 font-medium leading-relaxed",
    bannerActionsWrapper: "flex items-center gap-4 relative z-10 shrink-0",
    bannerStatusIcon: "w-4 h-4",

    // 📱 2. Badges de Estado de Conexión en Tiempo Real (WhatsAppAgent.jsx)
    statusBadgeOnline: "px-4 py-1.5 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-full text-xs font-black uppercase tracking-wider inline-flex items-center gap-2",
    statusBadgeWaiting: "px-4 py-1.5 bg-amber-100 text-amber-800 border border-amber-300 rounded-full text-xs font-black uppercase tracking-wider inline-flex items-center gap-2 animate-pulse",
    statusBadgeOffline: "px-4 py-1.5 bg-red-100 text-red-800 border border-red-300 rounded-full text-xs font-black uppercase tracking-wider inline-flex items-center gap-2",

    // 📱 3. Grilla y Tarjetas Principales (WhatsAppAgent.jsx)
    gridMain: "grid grid-cols-1 lg:grid-cols-12 gap-8 items-start",
    cardStatus: "lg:col-span-5 bg-white border border-slate-200/90 rounded-[2.5rem] p-8 shadow-sm flex flex-col space-y-6 lg:sticky lg:top-8",
    cardConsola: "lg:col-span-7 bg-white border border-slate-200/90 rounded-[2.5rem] p-8 shadow-sm space-y-6",

    // 📱 4. Panel de Vinculación y Visor de Código QR (WhatsAppAgent.jsx)
    cardHeaderWrapper: "space-y-3",
    cardHeaderTitle: "text-xl font-black text-slate-900 uppercase tracking-tight flex items-center gap-2",
    cardHeaderTitleIcon: "w-6 h-6 text-emerald-600",
    cardHeaderSubtitle: "text-xs text-slate-500 font-medium leading-relaxed",
    qrBox: "w-64 h-64 bg-slate-50 border-2 border-dashed border-emerald-500/40 rounded-3xl mx-auto flex items-center justify-center p-4 shadow-inner relative overflow-hidden",
    qrConnectedWrapper: "text-center space-y-3",
    qrConnectedIconWrapper: "w-16 h-16 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto border border-emerald-300 shadow-sm animate-bounce",
    qrConnectedIcon: "w-10 h-10",
    qrConnectedTitle: "text-xs font-black uppercase text-emerald-700 tracking-wider block",
    qrConnectedSubtitle: "text-[11px] font-bold text-slate-600 mt-1",
    qrImage: "w-full h-full object-contain rounded-2xl",
    qrPlaceholderWrapper: "text-center space-y-2 text-slate-400",
    qrPlaceholderIcon: "w-12 h-12 mx-auto opacity-30",
    qrPlaceholderText: "text-xs font-bold uppercase tracking-wider",
    qrActionsWrapper: "space-y-3 pt-4 border-t border-slate-100",
    qrActionIcon: "w-5 h-5",
    btnConnect: "px-8 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer w-full",
    btnDisconnect: "px-8 py-4 bg-red-50 hover:bg-red-100 text-red-600 font-black text-xs uppercase tracking-widest rounded-2xl border border-red-200 transition-all flex items-center justify-center gap-2 cursor-pointer w-full",

    // 📱 5. Consola de Envío de Mensajes de Prueba (WhatsAppAgent.jsx)
    testForm: "space-y-4 pb-6 border-b border-slate-200",
    testFormTitle: "text-lg font-black text-slate-900 uppercase tracking-tight flex items-center gap-2",
    testFormTitleIcon: "w-5 h-5 text-emerald-600",
    testFormGrid: "grid grid-cols-1 md:grid-cols-2 gap-4",
    formLabel: "text-[11px] font-black uppercase text-slate-600 tracking-wider block mb-1",
    testInput: "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:border-emerald-500",
    btnSendTest: "px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-widest rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed",
    btnSendTestIcon: "w-4 h-4",

    // 📱 6. Configuración del Bot IA 24/7 (WhatsAppAgent.jsx)
    botForm: "space-y-4 pt-2",
    botHeaderWrapper: "flex justify-between items-center",
    botHeaderTitle: "text-lg font-black text-slate-900 uppercase tracking-tight flex items-center gap-2",
    botHeaderTitleIcon: "w-5 h-5 text-indigo-600",
    botCheckboxLabel: "flex items-center gap-2 cursor-pointer",
    botCheckbox: "w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500",
    botCheckboxText: "text-xs font-black text-slate-700 uppercase tracking-wider",
    botInputsStack: "space-y-3",
    botInput: "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:border-indigo-500",
    botTextarea: "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:border-indigo-500 resize-none",
    botActionsWrapper: "pt-2 flex justify-end",
    btnSaveBot: "px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-2",
    btnSaveBotIcon: "w-4 h-4",

    // 📱 7. Menú Interactivo de Opciones de Selección del Bot (WhatsAppAgent.jsx)
    menuSectionWrapper: "pt-6 border-t border-slate-200 space-y-4",
    menuHeaderWrapper: "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
    menuTitle: "text-lg font-black text-slate-900 uppercase tracking-tight flex items-center gap-2",
    menuTitleIcon: "w-5 h-5 text-emerald-600",
    btnAddOption: "px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-black text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center gap-1.5",
    btnAddOptionIcon: "w-4 h-4",
    optionsListGrid: "grid grid-cols-1 gap-3",
    optionCard: "p-4 bg-slate-50 hover:bg-slate-100/80 border border-slate-200/90 rounded-2xl transition-all space-y-3 relative group",
    optionCardHeader: "flex items-center justify-between gap-3",
    optionNumberPill: "w-7 h-7 rounded-xl bg-emerald-600 text-white font-black text-xs flex items-center justify-center shadow-sm shrink-0",
    optionTitleText: "font-black text-sm text-slate-800",
    optionDescText: "text-xs text-slate-500 font-medium",
    optionResponseBox: "p-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 font-mono whitespace-pre-wrap leading-relaxed",
    optionActionsWrapper: "flex items-center gap-3",
    optionDeleteBtn: "p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer",
    optionDeleteIcon: "w-4 h-4",
    optionToggleActive: "flex items-center gap-1.5 cursor-pointer text-xs font-bold text-slate-600",
    newOptionModalWrapper: "p-4 bg-indigo-50/60 border border-indigo-200 rounded-2xl space-y-3",
    qrSpinner: "w-12 h-12 mx-auto text-emerald-500 animate-spin",
    twoColGrid: "grid grid-cols-1 md:grid-cols-2 gap-3",
    menuSubtitle: "text-xs text-slate-500 font-medium mt-0.5",
    newOptionHeader: "text-xs font-black uppercase text-indigo-900 tracking-wider flex items-center gap-1.5",
    newOptionHeaderIcon: "w-4 h-4 text-indigo-600",
    newOptionFooter: "flex justify-end pt-1",
    btnSaveOption: "px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-sm cursor-pointer",
    optionLeftCol: "flex items-center gap-3",
    optionCheckbox: "w-3.5 h-3.5 text-emerald-600 rounded",
    bannerStatusIconSpin: "w-4 h-4 animate-spin",
    btnDisconnectUI: "w-full py-4 rounded-2xl !bg-red-50 !text-red-600 hover:!bg-red-100 !border !border-red-200",
    btnConnectUI: "w-full py-4 rounded-2xl shadow-lg shadow-emerald-600/30",
    inputFull: "w-full",
    btnSendTestUI: "w-fit",
    btnSaveBotUI: "px-8 py-3.5"
  },

  // =========================================================================
  // 🎙️ 34. MODAL DE ASISTENTE DE VOZ AMBIENTAL IA (AmbientAIModal.jsx)
  // (Dictado por voz, escudo clínico, transcripción y comparación de pauta)
  // =========================================================================
  ambientAI: {
    // 🎙️ 1. Contenedor y Escudo Clínico (AmbientAIModal.jsx)
    container: "flex flex-col space-y-8 p-4",
    shieldBanner: "bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center gap-4 text-red-700 shadow-sm",
    shieldIconBox: "bg-red-100 p-2 rounded-full hidden sm:block",
    shieldIcon: "w-6 h-6",
    shieldTitle: "font-black text-[11px] uppercase tracking-widest mb-1",
    shieldText: "text-xs font-medium",
    shieldSubtext: "text-[10px] mt-2 opacity-80 italic",

    // 🎙️ 2. Zona del Micrófono y Grabación (AmbientAIModal.jsx)
    micZoneWrapper: "flex flex-col items-center justify-center p-12 bg-slate-50 rounded-[3rem] border border-slate-100 min-h-[300px]",
    micButtonListening: "w-32 h-32 rounded-full flex items-center justify-center shadow-2xl transition-colors bg-red-500 text-white shadow-red-500/40 animate-pulse cursor-pointer",
    micButtonLoading: "w-32 h-32 rounded-full flex items-center justify-center shadow-2xl transition-colors bg-indigo-500 text-white shadow-indigo-500/40 opacity-70 cursor-pointer",
    micButtonIdle: "w-32 h-32 rounded-full flex items-center justify-center shadow-2xl transition-colors bg-white text-slate-800 border-4 border-slate-100 hover:border-indigo-100 hover:shadow-indigo-500/20 cursor-pointer",
    micIcon: "w-12 h-12",
    micLoadingSpinner: "w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin",
    micStatusText: "mt-8 font-black uppercase tracking-widest text-sm text-slate-500",
    transcriptBox: "mt-6 w-full max-w-2xl bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center italic text-slate-600 font-medium",

    // 🎙️ 3. Zona de Resultados y Respuesta de Voz (AmbientAIModal.jsx)
    resultsContainer: "flex flex-col space-y-6",
    fallbackBanner: "bg-amber-50 border-2 border-amber-200 rounded-3xl p-5 flex items-center gap-5 shadow-lg shadow-amber-100/50",
    fallbackIconBox: "bg-amber-500 text-white p-2 rounded-2xl shrink-0 shadow-lg shadow-amber-200",
    fallbackIcon: "w-6 h-6",
    fallbackTitle: "text-amber-900 font-black uppercase tracking-widest text-[11px] mb-1",
    fallbackText: "text-amber-800 text-xs font-medium leading-relaxed",
    voiceBanner: "flex items-center gap-4 bg-indigo-600 p-6 rounded-3xl text-white shadow-xl shadow-indigo-200",
    voiceIconBox: "shrink-0 bg-white/20 p-3 rounded-full animate-bounce",
    voiceIcon: "w-8 h-8",
    voiceLabel: "block text-[10px] font-black uppercase tracking-widest opacity-70 mb-1",
    voiceText: "font-medium",

    // 🎙️ 4. Comparativa de Pautas: Original vs Mejorada IA (AmbientAIModal.jsx)
    compareGrid: "grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch",
    literalCard: "bg-slate-50 border border-slate-200 rounded-3xl p-6 flex flex-col h-full",
    literalHeaderTitle: "font-black text-slate-800 uppercase tracking-widest text-xs mb-4 flex items-center gap-2",
    literalDot: "w-2 h-2 rounded-full bg-slate-400",
    literalContentStack: "flex-1 space-y-4",
    literalHistoryBox: "bg-white p-4 rounded-xl text-xs font-medium text-slate-600 border border-slate-100",
    literalPrescriptionsStack: "space-y-2",
    itemLabel: "block text-[9px] font-black uppercase text-slate-400 mb-1",
    prescriptionItem: "bg-white p-3 rounded-lg border border-slate-100 text-xs flex justify-between",
    prescriptionName: "font-bold text-slate-700",
    prescriptionDosis: "text-slate-500",
    noPrescriptionBox: "bg-slate-100/50 p-4 rounded-xl border border-dashed border-slate-200 text-[10px] text-slate-400 text-center font-bold",
    btnLiteral: "mt-6 w-full py-4 bg-slate-200 hover:bg-slate-300 text-slate-700 font-black text-[11px] uppercase tracking-widest rounded-xl transition-colors cursor-pointer",

    aiCardWrapper: "space-y-6 h-full flex flex-col",
    aiCard: "bg-gradient-to-b from-indigo-50 to-white border-2 border-indigo-200 rounded-3xl p-6 flex-1 flex flex-col relative overflow-hidden shadow-xl shadow-indigo-100",
    aiBadgeRecommended: "absolute top-0 right-0 bg-indigo-500 text-white text-[9px] font-black uppercase tracking-widest px-4 py-1 rounded-bl-xl",
    aiHeaderTitle: "font-black text-indigo-900 uppercase tracking-widest text-xs mb-4 flex items-center gap-2",
    aiHeaderIcon: "w-5 h-5 text-indigo-500",
    aiHistoryBox: "bg-white/80 p-4 rounded-xl text-xs font-medium text-indigo-900 border border-indigo-100 shadow-sm",
    aiPrescriptionItem: "bg-white p-3 rounded-lg border border-indigo-100 text-xs flex justify-between shadow-sm",
    aiPrescriptionName: "font-bold text-indigo-700",
    aiPrescriptionDosis: "text-indigo-500",
    aiNoPrescriptionBox: "bg-indigo-50/50 p-4 rounded-xl border border-dashed border-indigo-100 text-[10px] text-indigo-400 text-center font-bold",

    // 🎙️ 5. Optimización Farmacológica y Aceptación (AmbientAIModal.jsx)
    optimizacionWrapper: "mt-6 pt-6 border-t border-indigo-100 space-y-3",
    optimizacionHeaderTitle: "block text-[10px] font-black uppercase text-indigo-500 tracking-tighter",
    optimizacionCard: "bg-white p-3 rounded-xl border-l-4 border-l-amber-400 border border-slate-100 shadow-sm flex flex-col gap-1",
    optimizacionTypeBadge: "text-[10px] font-black text-amber-600 uppercase italic",
    optimizacionText: "text-[11px] font-semibold text-slate-800",
    btnApplyOptimization: "p-1 px-3 bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white rounded-lg font-black text-[9px] uppercase transition-all cursor-pointer",
    optimizacionReason: "text-[10px] text-slate-500 italic",
    btnAcceptAI: "mt-6 w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[11px] uppercase tracking-widest rounded-xl shadow-lg shadow-indigo-200 transition-all flex items-center justify-center gap-2 cursor-pointer",
    btnResetAudio: "mx-auto text-xs font-bold text-slate-400 hover:text-slate-600 underline underline-offset-4 cursor-pointer"
  },

  // =========================================================================
  // 🔬 30. MODAL DE EXTRACCIÓN LIS DE ANALIZADORES (SelectorParametrosModal.jsx)
  // =========================================================================
  selectorParametrosModal: {
    container: "space-y-6 py-2",
    metaGrid: "grid grid-cols-1 md:grid-cols-2 gap-4",
    metaCard: "bg-slate-50/70 p-4 rounded-2xl border border-slate-100 flex flex-col",
    metaLabel: "text-[10px] font-black text-slate-400 uppercase tracking-widest",
    metaValue: "font-mono text-xs font-bold text-slate-700 mt-1",
    paramsListWrapper: "max-h-[45vh] overflow-y-auto space-y-2 pr-1 custom-scrollbar",
    paramItemBase: "p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between",
    paramItemSelected: "bg-indigo-50/60 border-indigo-200 text-indigo-900 shadow-sm",
    paramItemUnselected: "bg-white border-slate-100 hover:border-slate-200 text-slate-600",
    checkboxBase: "w-5 h-5 rounded-lg border flex items-center justify-center transition-colors",
    checkboxSelected: "bg-indigo-600 border-indigo-600 text-white",
    checkboxUnselected: "border-slate-300 bg-white",
    paramTitle: "font-bold text-xs",
    paramMeta: "font-mono text-[10px] text-slate-400 font-bold",
    paramValue: "font-mono font-black text-sm text-slate-800"
  },

  // =========================================================================
  // 🎟️ 31. MODAL DE CONFIGURACIÓN DE MÓDULOS DEL KIOSCO (ConfigurarKioscoModal.jsx)
  // =========================================================================
  configurarKioscoModal: {
    statusBar: "flex items-center justify-between flex-wrap gap-4",
    statusIndicatorPulse: "w-3 h-3 rounded-full bg-emerald-500 animate-pulse shadow-sm shadow-emerald-200",
    statusTitle: "text-xs font-black text-slate-800 uppercase tracking-wider",
    statusSubtitle: "text-[10px] text-slate-400 font-bold uppercase tracking-widest",
    formContainer: "p-6 bg-indigo-50/50 border-2 border-indigo-200 rounded-3xl space-y-6 overflow-visible relative shadow-sm",
    colorGrid: "grid grid-cols-2 sm:grid-cols-4 gap-2",
    colorButtonBase: "p-2.5 rounded-xl border flex items-center gap-2.5 transition-all text-xs font-bold",
    colorButtonActive: "border-indigo-600 bg-white shadow-md ring-2 ring-indigo-500/20 text-indigo-900",
    colorButtonInactive: "border-slate-200 bg-white hover:bg-slate-50 text-slate-600",
    previewCard: "p-6 rounded-[2rem] text-white shadow-xl relative max-w-sm",
    previewIconWrapper: "w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center",
    previewBadge: "!bg-white/20 !text-white !border-white/30 backdrop-blur-md",
    previewTitle: "text-xl font-black uppercase tracking-tight",
    previewSubtitle: "text-xs text-white/90 mt-0.5",
    moduleCardActive: "p-5 rounded-3xl border transition-all flex flex-col justify-between relative group bg-white border-slate-200/90 shadow-sm hover:shadow-md hover:border-indigo-200",
    moduleCardInactive: "p-5 rounded-3xl border transition-all flex flex-col justify-between relative group bg-slate-50/80 border-slate-200/50 opacity-60",
    moduleIconBox: "p-3 rounded-2xl text-white shadow-md shadow-indigo-500/10",
    moduleTitle: "text-base font-black text-slate-800 tracking-tight",
    moduleSubtitle: "text-xs text-slate-500 font-medium line-clamp-2",
    moduleFooter: "mt-4 pt-3 border-t border-slate-100 text-[10px] flex items-center justify-between",
    moduleServiceLabel: "font-bold text-slate-400 uppercase tracking-wider",
    moduleServiceName: "text-slate-700 font-mono font-black"
  },

  // =========================================================================
  // 🧾 32. MODAL DE ÓRDENES DE SERVICIO Y TRABAJO (OrdenModal.jsx)
  // =========================================================================
  ordenModal: {
    sectionHeader: "text-xs font-black uppercase tracking-wider",
    badgeLiveIva: "text-[10px] font-black text-indigo-500 uppercase tracking-widest bg-white px-3 py-1 rounded-full border border-indigo-100 shadow-sm",
    subtotalDisplay: "text-xs font-bold text-slate-500 font-mono",
    tableHeaderRow: "bg-slate-50 border-b border-slate-100",
    tableHeaderCell: "px-6 py-3.5 text-[10px] font-black text-slate-400 uppercase tracking-wider",
    tableRowActive: "hover:bg-slate-50/80 transition-colors",
    tableRowEditing: "bg-amber-50/50",
    tableCell: "px-6 py-4",
    conceptTitle: "text-xs font-black text-slate-800 uppercase tracking-tight block",
    clientText: "text-xs font-bold text-slate-600",
    medicoText: "text-xs text-slate-600",
    priceMono: "px-6 py-4 font-mono font-bold text-slate-700 text-xs",
    totalMono: "px-6 py-4 font-mono font-black text-sm text-indigo-700",
    kpiCardNeutral: "bg-slate-50/50 flex flex-col justify-between",
    kpiCardTotal: "bg-gradient-to-br from-indigo-600 to-indigo-800 text-white rounded-3xl flex flex-col justify-between shadow-lg shadow-indigo-200",
    kpiLabel: "text-[10px] font-black text-slate-400 uppercase tracking-wider",
    kpiValue: "text-2xl font-black text-slate-800 font-mono mt-1",
    kpiTotalLabel: "text-[10px] font-black text-indigo-200 uppercase tracking-widest",
    kpiTotalValue: "text-3xl font-black text-white font-mono mt-1"
  },

  // =========================================================================
  // ✉️ 33. MODAL DE ENVÍO DE CORREO ELECTRÓNICO (SendEmailModal.jsx)
  // =========================================================================
  sendEmailModal: {
    bannerBox: "p-4 bg-indigo-50/70 border border-indigo-100 rounded-2xl flex items-center gap-3",
    bannerIcon: "p-2.5 bg-indigo-600 text-white rounded-xl shadow-md shadow-indigo-200",
    bannerTitle: "text-xs font-black text-slate-900 uppercase tracking-wide",
    bannerSubtitle: "text-[11px] text-slate-500 font-medium mt-0.5",
    checkboxCardActive: "flex items-center gap-2.5 p-3 rounded-2xl border cursor-pointer transition-all bg-indigo-50/80 border-indigo-300 text-indigo-900 font-bold shadow-sm",
    checkboxCardInactive: "flex items-center gap-2.5 p-3 rounded-2xl border cursor-pointer transition-all bg-slate-50 border-slate-200 text-slate-500",
    checkboxLabel: "text-xs font-medium"
  },


  // =========================================================================
  // 👥 35. PÁGINA DE PADRÓN DE PACIENTES (Pacientes.jsx)
  // =========================================================================
  pacientes: {
    filterBar: "flex justify-between items-center flex-wrap gap-4 mb-6",
    contactCol: "flex flex-col gap-0.5",
    dateCol: "flex items-center gap-1.5 text-xs text-slate-600 font-medium",
    emailText: "text-xs font-bold text-slate-700 flex items-center gap-1.5",
    phoneText: "font-mono text-[10px] text-slate-400 font-bold flex items-center gap-1.5"
  },

  // =========================================================================
  // 🩺 36. PÁGINA DE DIRECTORIO MÉDICO (Medicos.jsx)
  // =========================================================================
  medicos: {
    filterBar: "flex justify-between items-center flex-wrap gap-4 mb-6",
    contactCol: "flex flex-col gap-0.5",
    emailText: "text-xs font-bold text-slate-700 flex items-center gap-1.5",
    phoneText: "font-mono text-[10px] text-slate-400 font-bold flex items-center gap-1.5"
  },

  // =========================================================================
  // 🏢 37. PÁGINA DE CARTERA DE CLIENTES (Clientes.jsx)
  // =========================================================================
  clientes: {
    filterBar: "flex justify-between items-center flex-wrap gap-4 mb-6",
    contactCol: "flex flex-col gap-0.5",
    rfcCol: "flex flex-col gap-0.5",
    emailText: "text-xs font-bold text-slate-700 flex items-center gap-1.5",
    phoneText: "font-mono text-[10px] text-slate-400 font-bold flex items-center gap-1.5",
    rfcText: "font-mono font-black text-xs text-slate-800 flex items-center gap-1.5",
    paymentText: "text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1.5"
  },

  // =========================================================================
  // 🧾 38. PÁGINA DE ÓRDENES DE TRABAJO (Ordenes.jsx)
  // =========================================================================
  ordenes: {
    filterBar: "flex justify-between items-center flex-wrap gap-4 mb-6",
    servicesBadge: "text-xs font-bold text-slate-700 font-mono flex items-center gap-1.5",
    priceText: "font-mono font-black text-sm text-indigo-700 flex items-center gap-1"
  },

  // =========================================================================
  // 📊 39. PÁGINA DE COTIZACIONES Y PRESUPUESTOS (Cotizacion.jsx)
  // =========================================================================
  cotizacion: {
    filterBar: "flex justify-between items-center flex-wrap gap-4 mb-6",
    dateCol: "flex items-center gap-1.5 text-xs text-slate-600 font-medium",
    priceText: "text-sm font-black text-indigo-700 font-mono"
  },


  // =========================================================================
  // 💊 41. PÁGINA DE HISTORIAL DE RECETAS (Recetas.jsx)
  // =========================================================================
  recetas: {
    filterBar: "flex justify-between items-center flex-wrap gap-4 mb-6",
    doctorText: "text-xs font-black uppercase text-slate-700",
    dateCol: "flex items-center gap-1.5 text-xs text-slate-600 font-medium"
  },

  // =========================================================================
  // 🛡️ 42. PÁGINA DE GESTIÓN DE USUARIOS (Usuarios.jsx)
  // =========================================================================
  usuarios: {
    filterBar: "flex justify-between items-center flex-wrap gap-4 mb-6",
    emailText: "text-xs font-bold text-slate-700 flex items-center gap-1.5",
    dateCol: "flex items-center gap-1.5 text-xs text-slate-600 font-medium"
  },

  // =========================================================================
  // 📜 43. PÁGINA PÚBLICA DE VALIDACIÓN NOM-024 (ValidadorPublico.jsx)
  // =========================================================================
  validadorPublico: {
    container: "w-full max-w-lg relative z-10 space-y-6",
    headerWrapper: "text-center space-y-3",
    headerIcon: "w-8 h-8 text-indigo-400",
    title: "text-2xl sm:text-3xl font-black text-white uppercase tracking-tight",
    card: "text-slate-200 !p-8 space-y-6",
    loading: "py-8",
    retryWrapper: "flex justify-center pt-2",
    itemRow: "bg-white/5 border-white/10 text-white hover:bg-white/10",
    cryptoFooter: "pt-4 border-t border-white/5 flex items-center justify-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-center",
    lockIcon: "w-3.5 h-3.5 text-indigo-400"
  }
};


