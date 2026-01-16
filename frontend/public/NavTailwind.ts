// public/NavTailwind.ts

export const sidebarContainer = "fixed top-0 left-0 h-screen flex z-50 transition-all duration-300";

// Mini Sidebar (Barra de iconos)
export const miniSidebar = "w-20 bg-blue-950 border-r border-blue-900/30 flex flex-col items-center py-6 gap-8 shadow-2xl z-20";
export const toggleButton = "p-3 rounded-2xl bg-blue-600/20 text-blue-300 hover:bg-blue-600 hover:text-white transition-all shadow-lg active:scale-90 mb-4";
export const iconButton = "h-6 w-6";

export const collapsedNav = "flex flex-col gap-5 mt-4 items-center w-full";
export const collapsedIcon = "h-11 w-11 flex items-center justify-center text-blue-300 hover:text-blue-100 hover:bg-blue-600/20 rounded-2xl transition-all duration-200 hover:scale-105 p-2.5";
export const collapsedActive = "text-white bg-blue-600 shadow-lg shadow-blue-600/30";

// Panel Expandido
export const expandedPanel = "bg-blue-950 text-blue-200 shadow-[20px_0_50px_rgba(0,0,0,0.3)] transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] overflow-hidden border-r border-blue-900/30 relative";
export const panelHeader = "h-24 flex flex-col items-center justify-center border-b border-blue-900/30 px-6 mb-4";
export const panelTitle = "text-xl font-black text-white tracking-widest uppercase italic";
export const panelSubtitle = "text-[10px] text-blue-400 font-bold tracking-[0.2em] uppercase mt-1";

export const navList = "flex-1 overflow-y-auto px-4 custom-scrollbar space-y-1 pb-20";
export const sectionTitle = "text-[10px] font-black text-blue-400/60 uppercase tracking-[.25em] mb-3 mt-8 ml-3";

export const navItem = "group";
export const navLinkBase = "flex items-center px-4 py-3 rounded-2xl text-sm font-semibold transition-all duration-300 gap-3 border border-transparent mb-1";
export const navLinkActive = "bg-blue-600 text-white shadow-xl shadow-blue-600/30 border-blue-400/20";
export const navLinkInactive = "hover:bg-blue-900/30 hover:text-blue-100";

export const navIcon = "h-5 w-5 shrink-0 transition-transform group-hover:scale-110";
export const navText = "truncate tracking-tight";

// Submenú Reportes
export const reportesItem = "px-1 mt-2";
export const reportesButton = "w-full flex items-center px-4 py-3 rounded-2xl text-sm font-semibold text-blue-300 hover:bg-blue-900/30 hover:text-blue-100 transition-all gap-3 border border-transparent";
export const reportesSubmenu = "ml-6 pl-4 border-l border-blue-800 space-y-1 mt-1 overflow-hidden";
export const subNavLink = "block py-2 text-xs font-medium text-blue-400 hover:text-blue-200 hover:translate-x-1 transition-all";

// Footer & User
export const footerContainer = "absolute bottom-0 left-0 right-0 p-4 bg-blue-950/90 backdrop-blur-md border-t border-blue-900/30";
export const userButton = "w-full flex items-center gap-3 p-3 rounded-2xl bg-blue-900/30 hover:bg-blue-900/50 transition-all border border-blue-800/30 group";
export const userAvatar = "h-10 w-10 rounded-full bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center text-white font-black text-xs shadow-lg group-hover:rotate-12 transition-transform";
export const userMenu = "absolute bottom-20 left-4 right-4 bg-blue-900 border border-blue-700/50 shadow-2xl rounded-2xl py-2 overflow-hidden z-[60] border-t-2 border-t-blue-500";
export const logoutButton = "w-full text-left px-4 py-3 text-sm font-bold text-red-400 hover:bg-red-500/10 flex items-center gap-2 transition-colors";