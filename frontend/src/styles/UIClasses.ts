/**
 * UIClasses.ts
 * Centralized Tailwind CSS classes and Framer Motion configurations.
 */

// 🔒 DESIGN TOKENS
const TOKENS = {
  radius: "rounded-xl",
  radiusCard: "rounded-[2rem]",
  radiusFull: "rounded-full",
  transition: "transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]",
  active: "active:scale-95",
  
  // Shadows & Glass
  shadowLg: "shadow-xl shadow-indigo-100/40",
  shadowPremium: "shadow-[0_20px_50px_rgba(79,70,229,0.15)]",
  glass: "backdrop-blur-xl bg-white/70 border border-white/20",
  glassDark: "backdrop-blur-xl bg-slate-900/80 border border-white/10",
  
  // Colors
  primary: "bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-200",
  secondary: "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50",
  success: "bg-emerald-500 text-white hover:bg-emerald-600 shadow-emerald-200",
  
  // Inputs
  inputFocus: "focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500",
  shadowDashboard: "shadow-[0_10px_40px_rgba(79,70,229,0.1)]",
};

const BTN_BASE = `px-6 py-3.5 font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 ${TOKENS.radius} ${TOKENS.transition} ${TOKENS.active}`;

export const UIClasses = {
  // ✨ LIBRERÍA DE MOVIMIENTO Y PRESETS ANIMADOS (Framer Motion)
  motion: {
    // Configuración física de resortes (Spring)
    spring: { type: "spring", stiffness: 300, damping: 30 },
    springSoft: { type: "spring", stiffness: 200, damping: 25 },
    
    // 📄 ANIMACIÓN DE PÁGINA / SECCIÓN (Transiciones de vistas principales y contenedores)
    page: {
      initial: { opacity: 0, y: 20 },
      animate: { opacity: 1, y: 0 },
      exit: { opacity: 0, y: -20 },
      transition: { duration: 0.4, ease: "easeOut" }
    },
    
    // 🔲 ANIMACIÓN DE MODAL (Carcasa emergente de Facturas, Recetas, Citas, Cotizaciones)
    modal: {
      initial: { opacity: 0, scale: 0.9, y: 20 },
      animate: { opacity: 1, scale: 1, y: 0 },
      exit: { opacity: 0, scale: 0.95, y: 10 },
      transition: { type: "spring", stiffness: 350, damping: 30 }
    },

    // 🃏 ANIMACIÓN DE TARJETAS / CARDS (Cards de Médicos, Cotizaciones, Paneles resumen)
    card: {
      initial: { opacity: 0, scale: 0.95 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.95 },
      transition: { duration: 0.2, ease: "easeInOut" }
    },

    // 🌫️ ANIMACIÓN FADE / OPACIDAD (Banners de contingencia IA, Alertas, Badges)
    fade: {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: 0.2 }
    },

    // ↔️ ANIMACIÓN SLIDE / DESPLAZAMIENTO (Listas de prescripciones, Tablas dinámicas)
    slide: {
      initial: { opacity: 0, y: 15 },
      animate: { opacity: 1, y: 0 },
      exit: { opacity: 0, y: -10 },
      transition: { duration: 0.25 }
    },

    // 🚀 ANIMACIÓN ENTRANCE / ENTRADA RÁPIDA (Grids de Dashboard, Formularios)
    entrance: {
      initial: { opacity: 0, y: 10 },
      animate: { opacity: 1, y: 0 },
      exit: { opacity: 0, y: 0 },
      transition: { duration: 0.3 }
    },
    
    // 🖱️ EFECTOS DE HOVER & CLICK (Botones, Acciones de tabla, Cards interactivos)
    hover: { scale: 1.02 },
    tap: { scale: 0.98 },
    
    // 🔢 ENTRADAS ESCALONADAS (Stagger para listas de elementos)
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
  },

  forms: {
    label: "text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] mb-2 px-1 block",
    input: `w-full bg-white border border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold text-slate-700 shadow-sm ${TOKENS.inputFocus} ${TOKENS.transition} outline-none`,
    select: `w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold text-slate-700 shadow-sm ${TOKENS.inputFocus} ${TOKENS.transition} outline-none appearance-none cursor-pointer`,
    checkbox: `w-5 h-5 text-indigo-600 bg-white border-slate-200 rounded-lg focus:ring-indigo-500/10 focus:ring-4 cursor-pointer ${TOKENS.transition}`,
    section: "p-8 bg-slate-50/40 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-6",
    grid: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6",
    radioGroup: "flex flex-wrap gap-4 mt-2",
    radioLabel: "flex items-center gap-2 cursor-pointer group",
    radio: "w-4 h-4 text-indigo-600 border-slate-300 focus:ring-indigo-500/20",
    checkboxContainer: "flex items-center gap-3 cursor-pointer group",
    checkboxLabel: "text-sm font-bold text-slate-600 uppercase tracking-widest",
    textarea: "w-full bg-white border border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold text-slate-700 shadow-sm focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all min-h-[120px]",
    error: "text-[10px] font-black text-red-500 mt-2 flex items-center gap-1.5 uppercase tracking-widest",
    
    // Selectores Personalizados (Headless UI)
    customSelect: {
      wrapper: "relative w-full transition-all duration-300",
      fieldset: "w-full rounded-2xl border transition-all duration-300 px-4 pb-2 pt-1 group flex flex-col relative",
      fieldsetNormal: "border-slate-200 bg-white hover:border-indigo-400 hover:shadow-lg hover:shadow-indigo-50/50 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/10 focus-within:bg-indigo-50/5",
      fieldsetError: "border-red-300 bg-white focus-within:border-red-500 focus-within:ring-4 focus-within:ring-red-100",
      fieldsetDisabled: "bg-slate-50 opacity-75 cursor-not-allowed border-slate-100 shadow-none",
      legend: "px-1.5 text-[10px] uppercase font-black text-slate-400 group-hover:text-indigo-500 transition-colors ml-2 font-heading tracking-widest",
      button: "w-full text-left focus:outline-none flex items-center justify-between py-1.5",
      buttonTextSelected: "text-sm font-bold text-slate-700",
      buttonTextUnselected: "text-sm font-bold text-slate-300",
      iconWrapper: "pointer-events-none flex items-center pr-1",
      icon: "h-5 w-5 text-slate-400 group-hover:text-indigo-500 transition-colors",
      optionsWrapper: "mt-2 max-h-60 min-w-[var(--button-width)] w-max max-w-[24rem] overflow-auto rounded-2xl bg-white p-2 text-base shadow-2xl ring-1 ring-black/5 focus:outline-none z-[100] backdrop-blur-xl border border-slate-100",
      optionEmpty: "p-4 text-center text-xs font-black text-slate-400 uppercase tracking-widest",
      optionItem: "relative cursor-pointer select-none py-3.5 pl-5 pr-10 rounded-xl hover:bg-indigo-50 text-slate-700 data-[focus]:bg-indigo-600 data-[focus]:text-white transition-all",
      optionTextSelected: "block font-black whitespace-nowrap truncate",
      optionTextNormal: "block font-bold whitespace-nowrap truncate",
      checkIconWrapper: "absolute inset-y-0 right-0 flex items-center pr-4 text-indigo-600",
      errorText: "mt-2 text-[10px] font-black text-red-500 ml-4 uppercase tracking-tighter"
    },
    // Modern Input Styles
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

  tables: {
    wrapper: `overflow-hidden ${TOKENS.radiusCard} border border-slate-100 bg-white ${TOKENS.shadowPremium}`,
    table: "w-full text-left",
    thead: "bg-slate-900 p-8",
    th: "px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]",
    row: `group border-b border-slate-50 hover:bg-slate-50/80 ${TOKENS.transition}`,
    cell: "px-8 py-6 text-slate-600 font-medium",
    body: "divide-y divide-slate-50",
    pagination: {
      container: "flex items-center justify-between px-6 py-4 bg-white border-t border-slate-100",
      mobileNav: "flex flex-1 justify-between sm:hidden",
      mobileButton: "relative inline-flex items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-all",
      desktopNav: "hidden sm:flex sm:flex-1 sm:items-center sm:justify-between",
      infoText: "text-sm text-slate-500",
      infoTextBold: "font-black text-slate-800",
      navContainer: "isolate inline-flex -space-x-px rounded-xl shadow-sm",
      iconButton: "relative inline-flex items-center rounded-xl border border-slate-200 bg-white px-2 py-2 text-slate-400 hover:bg-slate-50 hover:text-indigo-600 transition-all focus:z-20 mx-1",
      icon: "h-5 w-5",
      pageButtonBase: "relative inline-flex items-center rounded-xl px-4 py-2 text-sm font-black transition-all mx-1",
      pageButtonActive: "z-10 bg-indigo-600 text-white shadow-md shadow-indigo-200 border-indigo-600",
      pageButtonInactive: "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-indigo-600 ring-1 ring-inset ring-slate-200 focus:z-20",
    },
    // Loading & Empty States
    skeletonRow: "border-b border-slate-50",
    skeletonCell: "px-8 py-6",
    skeletonBar: "h-4 bg-slate-100 rounded-full animate-pulse w-full",
    emptyStateWrapper: "flex flex-col items-center justify-center text-slate-300 py-32",
    emptyStateIcon: "w-20 h-20 mb-6 opacity-20",
    emptyStateText: "font-black uppercase tracking-[0.3em] text-xs",
  },

  modals: {
    overlay: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xl",
    container: `bg-white ${TOKENS.radiusCard} ${TOKENS.shadowPremium} w-full mx-auto overflow-hidden border border-white/20 relative flex flex-col max-h-[90vh]`,
    header: "p-10 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center",
    title: "text-2xl font-black text-slate-800 uppercase tracking-tight flex items-center gap-4",
    subtitle: "text-sm text-slate-400 font-bold mt-1",
    content: "p-10 flex-1 overflow-y-auto custom-scrollbar",
    footer: "p-10 bg-slate-50 border-t border-slate-100 flex justify-end items-center gap-6",
    sectionHeader: "flex items-center justify-between p-6 bg-slate-50/50 cursor-pointer hover:bg-slate-50 transition-colors",
    sectionTitle: "text-sm font-black text-slate-800 uppercase tracking-widest",
    selection: {
      container: "bg-white rounded-3xl border border-slate-100 overflow-hidden shadow-sm",
      header: "flex items-center justify-between px-8 py-5 cursor-pointer hover:bg-slate-50 transition-all",
      title: "text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]",
      toggle: "text-slate-400",
      grid: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 p-8 border-t border-slate-50/50 bg-white"
    },
    // Modal Elements
    backdrop: "absolute inset-0 bg-slate-950/40 backdrop-blur-md cursor-pointer",
    headerIconWrapper: "p-2 bg-indigo-100 text-indigo-600 rounded-xl",
    closeButton: "p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-2xl transition-all shadow-sm group",
    closeIcon: "w-6 h-6 group-hover:rotate-90 transition-transform duration-300",
  },

  auth: {
    screen: "min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 relative overflow-hidden",
    bgOrbIndigo: "absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-600/20 rounded-full blur-[120px] animate-pulse",
    bgOrbEmerald: "absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-emerald-600/10 rounded-full blur-[120px] animate-pulse delay-700",
    container: "w-full max-w-md relative z-10",
    logoWrapper: "w-20 h-20 bg-white/5 border border-white/10 rounded-[2rem] flex items-center justify-center mx-auto mb-6 backdrop-blur-xl",
    title: "text-4xl font-black text-white tracking-tighter uppercase",
    subtitle: "text-xs font-black text-slate-500 uppercase tracking-[0.4em] mt-2",
    card: `p-10 ${TOKENS.glassDark} ${TOKENS.radiusCard} shadow-2xl relative group overflow-hidden border border-white/5`,
    cardGlass: "absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500",
    errorBox: "p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3",
    errorText: "text-xs font-bold text-red-400 uppercase tracking-wider",
    submitButton: `w-full ${BTN_BASE} ${TOKENS.primary} shadow-xl shadow-indigo-500/20 border-b-4 border-indigo-800 group`,
    footerText: "text-[10px] font-black text-slate-600 uppercase tracking-[0.2em]",
  },

  layout: {
    // Carcasa General
    sidebarContainer: "flex h-screen bg-slate-50 overflow-hidden font-sans",
    miniSidebar: "w-20 bg-slate-900 flex flex-col items-center py-6 gap-8 border-r border-white/5 z-50",
    expandedPanel: "bg-slate-900 border-r border-white/5 flex flex-col h-full z-40 relative group overflow-hidden shadow-[10px_0_50px_rgba(0,0,0,0.2)]",
    
    // Header Panel
    panelHeader: "p-8 mb-4 border-b border-white/5",
    panelTitle: "text-xl font-black text-white tracking-widest",
    panelSubtitle: "text-[10px] text-zinc-500 font-bold uppercase tracking-[0.3em]",
    
    // Navegación
    navList: "flex-1 space-y-1 overflow-y-auto custom-scrollbar",
    sectionTitle: "px-8 text-[10px] font-black text-zinc-500 uppercase tracking-[0.3em] mb-4 mt-8",
    navItem: "px-2",
    navLinkBase: `flex items-center gap-4 px-6 py-4 ${TOKENS.transition} ${TOKENS.radius} cursor-pointer`,
    navLinkActive: "bg-indigo-600 text-white shadow-lg shadow-indigo-500/40",
    navLinkInactive: "text-zinc-500 hover:text-white hover:bg-white/5",
    navIcon: "w-5 h-5",
    navText: "text-[11px] font-black uppercase tracking-widest",
    
    // Toggle Button
    toggleButton: `w-12 h-12 flex items-center justify-center ${TOKENS.radius} bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10 ${TOKENS.transition}`,
    iconButton: "w-6 h-6",
    
    // Collapsed Nav (Mini)
    collapsedNav: "flex-1 flex flex-col gap-3 px-3",
    collapsedIcon: `flex items-center justify-center w-12 h-12 ${TOKENS.radius} ${TOKENS.transition} text-zinc-500 hover:text-white hover:bg-white/5`,
    collapsedActive: "bg-indigo-600 text-white shadow-xl shadow-indigo-500/50",
    
    // Top Bar & Content
    contentArea: "flex-1 flex flex-col overflow-hidden bg-slate-50",
    topBar: "h-20 bg-white/80 backdrop-blur-xl border-b border-slate-100 flex items-center justify-between px-10 sticky top-0 z-30",
    mainScrollable: "flex-1 overflow-y-auto custom-scrollbar p-6 md:p-12",
    
    // User Section
    footerContainer: "mt-auto p-4 border-t border-white/5 bg-black/20",
    userButton: `w-full flex items-center gap-3 p-3 ${TOKENS.radius} hover:bg-white/5 ${TOKENS.transition} group`,
    userAvatar: `w-10 h-10 ${TOKENS.radius} bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center text-xs font-black text-white shadow-lg`,
    userMenu: `absolute bottom-full left-4 right-4 mb-2 p-3 ${TOKENS.glassDark} ${TOKENS.radiusCard} shadow-2xl`,
    logoutButton: "w-full flex items-center gap-3 p-3 text-xs font-black text-red-400 hover:text-red-300 hover:bg-white/5 rounded-xl transition-all uppercase tracking-widest",
    
    // Page Elements
    pageContainer: "max-w-[1600px] mx-auto space-y-10",
    pageHeader: "flex flex-col lg:flex-row lg:items-center justify-between gap-10 mb-12",
    headerTitle: "text-4xl font-black text-slate-800 uppercase tracking-tight flex items-center gap-6",
    headerSubtitle: "text-[11px] text-slate-400 font-black uppercase tracking-[0.4em] mt-3 border-l-4 border-indigo-500 pl-4",
    filterBox: `bg-white ${TOKENS.radius} border border-slate-100 p-2 shadow-sm flex items-center gap-2 min-w-[240px]`,
    // Page Shell Elements
    pageContent: "p-8 md:p-12",
    iconLargeInner: "w-8 h-8",
    searchWrapper: "relative group",
    searchIcon: "absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors",
    iconBoxInnerMuted: "p-3 rounded-2xl text-white font-black flex items-center justify-center shadow-md",
  },

  dashboard: {
    container: "space-y-10 p-2",
    title: "text-3xl font-black text-slate-800 uppercase tracking-tight",
    grid: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8",
    card: `relative overflow-hidden p-8 ${TOKENS.radiusCard} ${TOKENS.transition} hover:translate-y-[-4px]`,
    cardTitle: "text-[10px] font-black uppercase tracking-[0.2em] mb-2 opacity-80",
    cardValue: "text-4xl font-black tracking-tighter",
    cardIcon: "absolute -bottom-4 -right-4 w-32 h-32 opacity-10 pointer-events-none",
    chartContainer: `p-8 bg-white ${TOKENS.radiusCard} border border-slate-100 ${TOKENS.shadowPremium}`,
    // Dashboard Specifics
    metricCard: `relative overflow-hidden p-8 ${TOKENS.radiusCard} ${TOKENS.transition} hover:translate-y-[-4px] text-white shadow-2xl`,
    metricIconWrapper: "p-2.5 bg-white/10 rounded-xl w-fit backdrop-blur-md",
    loadBarContainer: "w-full bg-slate-100 h-2.5 rounded-full overflow-hidden",
    loadBarFill: "h-full bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-full",
    analyticCard: `${TOKENS.glass} !p-0 overflow-hidden flex flex-col ${TOKENS.radiusCard}`,
  },

  utils: {
    loadingFull: "fixed inset-0 bg-white/80 backdrop-blur-xl z-[100] flex flex-col items-center justify-center gap-6",
    spinner: "w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin",
    cardWhite: `p-10 bg-white ${TOKENS.radiusCard} border border-slate-100 ${TOKENS.shadowPremium}`,
    badge: "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest",
    highlightCard: "p-6 rounded-[2rem] border border-indigo-100 bg-indigo-50/50 mb-6",
    flexCol: "flex flex-col",
    summaryCard: "bg-slate-50 p-6 rounded-2xl border border-slate-100 space-y-3 w-64",
    // Generic Utilities
    flexCenter: "flex items-center justify-center",
    flexBetween: "flex items-center justify-between",
    absoluteFull: "absolute inset-0",
    iconMd: "w-6 h-6",
  },

  text: {
    title: "text-lg font-black text-slate-800 uppercase tracking-tight font-heading",
    description: "text-sm text-slate-400 font-bold",
    badge: "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border font-heading",
    price: "text-xl font-black text-slate-900 font-mono",
    popupHeader: "text-lg font-black text-slate-800 uppercase tracking-tight font-heading",
    highlightCaption: "text-sm font-black text-slate-800 uppercase tracking-tight",
    pageTitle: "text-2xl font-black text-slate-800 uppercase tracking-tight",
    sectionTitle: "text-xs font-black text-slate-400 uppercase tracking-[0.3em] font-heading mb-6",
    error: "text-[10px] font-black text-red-500 mt-2 flex items-center gap-1.5 uppercase tracking-widest",
    label: "text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block",
  },
  status: {
    info: "px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-600 text-[10px] font-black uppercase tracking-widest border border-indigo-100",
    success: "px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase tracking-widest border border-emerald-100",
    warning: "px-2 py-0.5 rounded-lg bg-amber-50 text-amber-600 text-[10px] font-black uppercase tracking-widest border border-amber-100",
    danger: "px-2 py-0.5 rounded-lg bg-red-50 text-red-600 text-[10px] font-black uppercase tracking-widest border border-red-100",
  },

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

  config: {
    sectionCard: "bg-white/70 backdrop-blur-md rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden",
    sectionHeader: "p-8 border-b border-slate-50 bg-slate-50/50 flex items-center gap-4",
    sectionIcon: "w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white",
    logoWrapper: "w-64 h-64 bg-slate-50 rounded-[2rem] border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden group-hover:border-indigo-400 transition-colors bg-gradient-to-br from-slate-50 to-white",
    saveButton: "px-12 py-5 bg-indigo-600 text-white rounded-3xl font-black text-xs uppercase tracking-[0.2em] shadow-2xl shadow-indigo-200 hover:bg-slate-900 transition-all flex items-center gap-3",
  },

  // --- IMPORT MODAL ---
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

  // --- FACTURACIÓN EXTRAS ---
  facturas: {
    badgeTimbrada: "bg-emerald-50 text-emerald-600 border-emerald-100 flex items-center gap-1",
    badgeCancelada: "bg-red-50 text-red-600 border-red-100",
    badgeBorrador: "bg-slate-100 text-slate-500 border-slate-200",
    conceptRow: "p-4 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-12 gap-3 items-center",
    conceptInput: "w-full text-xs font-medium bg-white border border-slate-200 rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 outline-none",
    conceptTotal: "block text-xs font-bold text-slate-800 bg-white border border-slate-200 rounded-lg p-2",
    emptyConcepts: "p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-2xl",
  },

  // --- LABORATORIO ---
  laboratorio: {
    tabContainer: "flex p-1.5 bg-slate-100/50 rounded-2xl w-fit mb-8 border border-slate-200/50",
    tabButton: "flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
    tabActive: "bg-white text-indigo-600 shadow-sm",
    tabInactive: "text-slate-500 hover:text-slate-700",
  }
};
