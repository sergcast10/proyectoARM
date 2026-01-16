// TailwindModalGeneral.ts

export const modalGeneralStyles = { 
  externo: "fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 backdrop-blur-md",
  interno: "bg-white rounded-lg shadow-lg w-full max-w-7xl mx-4 p-6 relative flex flex-col",
  
  header: "flex justify-between items-center mb-4",
  titulo: "text-xl font-bold text-blue-700",
  botonCerrar: "h-5 w-5 text-white",

  scrollContenido: "flex-1 max-h-[70vh] overflow-y-auto space-y-4 pr-2",
  footer: "mt-6 border-t pt-4 flex justify-end gap-2"
};

// Variantes Motion para animaciones
export const modalGeneralAnimaciones = {
  externo: {
    initial: { opacity: 0, scale: 0.95 },
    animate: { opacity: 1, scale: 1, transition: { duration: 0.25, ease: "easeOut" } },
    exit: { opacity: 0, scale: 0.95, transition: { duration: 0.2, ease: "easeIn" } }
  },
  boton: {
    whileHover: { scale: 1.1 },
    whileTap: { scale: 0.95 }
  }
};

// Formularios institucionales (integrados aquí)
export const form = "space-y-6"; 
export const formGrid = "grid grid-cols-1 md:grid-cols-2 gap-4";