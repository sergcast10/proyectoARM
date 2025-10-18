// Fondo oscuro y centrado
export const modalOverlay = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';

// Contenedor del modal
export const modalContainer = 'bg-white dark:bg-gray-900 rounded-lg shadow-lg w-full max-w-4xl mx-4 overflow-hidden';

// Contenido interno con padding
export const modalContent = 'p-6 text-gray-800 dark:text-gray-100';

// Botón de cierre (esquina superior derecha)
export const buttonClose = 'bg-red-600 p-2 rounded-full hover:bg-red-700 transition';

// Animación institucional con Framer Motion
export const variantModal = {
  initial: { opacity: 0, scale: 0.95 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.95 },
  transition: { duration: 0.3 }
};