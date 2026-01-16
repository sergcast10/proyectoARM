// Botones institucionales
export const buttonAdd =
  "bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition";
export const buttonDelete =
  "bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition";
export const buttonEdit =
  "bg-yellow-400 text-white px-4 py-2 rounded hover:bg-yellow-700 transition";

// Iconos
export const Icon = "h-5 w-5 text-white";
export const iconClose = "h-5 w-5 text-gray-700";

// Inputs
export const input =
  "bg-white border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent";
export const inputBloqueado = "bg-gray-100 cursor-not-allowed";
export const select =
  "w-full px-4 py-2 pr-10 rounded-lg border border-gray-300 shadow-sm appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white transition-all";

// Tablas
export const table =
  "min-w-full border border-gray-200 shadow-md rounded-lg overflow-hidden";
export const trhead =
  "bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-sm uppercase tracking-wider font-bold";
export const thlist =
  "px-4 py-3 text-left font-semibold uppercase tracking-wider";
export const tbody = "bg-white divide-y divide-gray-100";
export const trlist = "hover:bg-gray-50 transition text-center";
export const tdlist =
  "px-4 py-3 text-left font-medium break-words max-w-[200px] truncate";
export const divButtontd = "flex justify-center gap-2";

// Skeleton / Scroll
export const scrollTabla =
  "max-h-64 overflow-y-auto border rounded shadow-sm";
export const scrollModal =
  "max-h-[70vh] overflow-y-auto pr-2";

// ✅ Errores en formularios
export const alertError =
  "text-red-500 text-xs mt-1 min-h-[1.25rem] block";

// Variantes Motion
export const variantButton = {
  whileHover: { scale: 1.05 },
  whileTap: { scale: 0.95 },
};

export const variantList = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
  transition: { duration: 0.3, ease: "easeOut" },
};

export const generarVariantes = function (index = 0) {
  return {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 },
    transition: {
      delay: index * 0.05,
      duration: 0.3,
      ease: "easeOut",
    },
  };
};

// NUEVAS CLASES AGREGADAS PARA ModalTabla
export const inputModal = "border rounded px-3 py-2 w-full";
export const selectModal = "border rounded px-3 py-2 w-full";
export const gridModal = "grid grid-cols-1 md:grid-cols-4 gap-4";
export const buttonEditarDefault = "bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600";
export const buttonEliminarDefault = "bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600";
export const inputEdit = "border rounded px-2 py-1 w-full text-sm";
export const selectEdit = "border rounded px-2 py-1 w-full text-sm";
export const textoVacio = "px-4 py-4 text-center text-sm text-gray-500";