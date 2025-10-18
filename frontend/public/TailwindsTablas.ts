//botones colores
export const buttonAdd = "bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700";
export const buttonDelete = "bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700";
export const buttonEdit = "bg-yellow-400 text-white px-4 py-2 rounded hover:bg-yellow-700";

export const alertError = "text-red-500 text-xs mt-1 min-h-[1.25rem] block";

export const iconClose = "h-5 w-5 text-gray-700";
export const iconPlus = "h-5 w-5 text-white";
export const Icon = "h-5 w-5 text-white";

export const scroll = "overflow-y-scroll h-[500px] scrollbar-hide";

export const buttonCampoMostrar= "bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition duration-200";

export const divModalExterno = "fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50";
export const divModalInterno = "bg-white text-gray-900 p-6 rounded-lg w-full max-w-4xl shadow-lg";

export const inputBloqueado = "input bg-gray-100 cursor-not-allowed";
export const input = "input bg-white border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent";
export const inputEnabled = "input bg-white";

export const trhead ="bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-sm uppercase tracking-wider font-bold";
export const tbody = "bg-white divide-y divide-gray-100";
export const trlist = "hover:bg-gray-50 transition text-center";
export const tdlist = "px-4 py-3 text-left font-medium break-words max-w-[200px] truncate";
export const table = "min-w-full border border-gray-200 shadow-md rounded-lg overflow-hidden";
export const thlist = "px-4 py-3 text-left font-semibold uppercase tracking-wider";

export const divButtontd = "flex justify-center gap-2";
export const ModalEfect = {
    hidden: { opacity: 0, y: -50 },
    visible: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -50 }
  };

export const backdropEfect = {
    hidden: { opacity: 0 },
    visible: { opacity: 1 },
    exit: { opacity: 0 }
  };
  
 export const variantButton = {
    whileHover:{ scale: 1.05 }, 
    whileTap:{ scale: 0.95 }
    };

export const formVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0, transition: { delay: 0.2 } }
  };

 export const variantList = {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 },
    transition: { duration: 0.3, ease: 'easeOut' }
  }; 
export const generarVariantes = function(index = 0) {
  return {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 },
    transition: {
      delay: index * 0.05,
      duration: 0.3,
      ease: 'easeOut'
    }
  };
}

export const select ="w-full px-4 py-2 pr-10 rounded-lg border border-gray-300 shadow-sm appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-zinc-800 dark:text-white transition-all";
 
export const form = "grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-4xl mx-auto";

export const divMostrarCampos= "overflow-hidden col-span-2";

export const transition_campos= {initial:{ opacity: 0, height: 0 }, animate:{ opacity: 1, height: 'auto' },  exit:{ opacity: 0, height: 0 }, transition:{ duration: 0.3 }};

export const VariantModalCompletoInterno = { initial: { scale: 0.9 }, animate: { scale: 1 }, exit: { scale: 0.9 }, transition: { duration: 0.2 }};
export const VariantModalCompletoExterno = {initial:{ opacity: 0 }, animate:{ opacity: 1 }, exit:{ opacity: 0 }, transition: { duration: 0.2 }};
export const variantCampoSeleccionado= {initial:{ opacity: 0, height: 0 }, animate:{ opacity: 1, height: 'auto' }, exit:{ opacity: 0, height: 0 }, transition:{ duration: 0.3 }};

export const scrollTabla = "max-h-64 overflow-y-auto border rounded shadow-sm";

export const TablaHorizontal="flex gap-4 overflow-x-auto pb-2"