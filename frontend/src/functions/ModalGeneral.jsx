import { UI } from '@/components/ui/UI';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { useEffect } from 'react';
import { UIClasses } from '../../src/styles/UIClasses';

export default function ModalGeneral({
  titulo,
  mostrar,
  children,
  onClose,
  setMostrar,
  footer,
  onSubmit,
  formId = "modalForm",
  useForm = false,
  scrollable = true,
  tamano = "5xl" // md, lg, xl, 2xl, 3xl, 4xl, 5xl, 6xl, 7xl, full
}) {
  /* Fallback por si no se pasa onClose */
  const handleClose = () => {
    if (onClose) onClose();
    else if (setMostrar) setMostrar(false);
  };

  // 🔒 Bloquear scroll del fondo cuando el modal está abierto
  useEffect(() => {
    if (mostrar) {
      const originalBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      
      const mainElement = document.querySelector('main');
      let originalMainOverflow = '';
      if (mainElement) {
        originalMainOverflow = mainElement.style.overflow;
        mainElement.style.overflow = 'hidden';
      }

      return () => {
        document.body.style.overflow = originalBodyOverflow;
        if (mainElement) {
          mainElement.style.overflow = originalMainOverflow;
        }
      };
    }
  }, [mostrar]);

  return (
        <UI.AnimatePresence>
          {mostrar && (
            <UI.AnimatedBox animation="none" key="modal-backdrop" transition={{ duration: 0.15, ease: "linear" }}
              className={UIClasses.modals.overlay} onClick={handleClose}>
              {/* Replaced native div with CardGen + Motion, but since CardGen has 'animated' prop, we can simplify */}
              <UI.AnimatedBox animation="none" key="modal-card" onClick={(e) => e.stopPropagation()}
                className={`${UIClasses.modals.container} ${tamano === 'full' ? 'max-w-[95vw]' : `max-w-${tamano}`} max-h-[90vh]`}
                initial={{ opacity: 0, scale: 0.98, y: 8 }} animate={{  opacity: 1, scale: 1,  y: 0,
                transition: { type: "spring", stiffness: 500, damping: 35, mass: 0.5 } }} 
                exit={{ opacity: 0, scale: 0.98, y: 5, transition: { duration: 0.1 } }}
                style={{ willChange: "transform, opacity", transformOrigin: "center center" }}
              >
            {/* Encabezado */}
            <div className={UIClasses.modals.header}>
              <h2 className={UIClasses.modals.title}>{titulo}</h2>
              <UI.Btn 
                variant="danger" 
                onClick={handleClose} 
                className={UIClasses.buttons.close || "!bg-red-50 !text-red-500 hover:!bg-red-100 !p-2 !rounded-full transition-colors"}
                size="sm"
              >
                <XMarkIcon className="w-5 h-5" />
              </UI.Btn>
            </div>

            {/* Contenido - scroll controlado por prop */}
            <div className={`flex-1 flex flex-col ${scrollable ? UIClasses.modals.content : 'overflow-hidden p-6 pt-0'}`}>
              {useForm ? (
                <form id={formId} onSubmit={onSubmit} className="h-full flex flex-col space-y-4">
                  {children}
                </form>
              ) : (children)
              }
            </div>

            {/* Footer fijo */}
            {footer && (
              <div className={UIClasses.modals.footer}>
                {footer}
              </div>
            )}
          </UI.AnimatedBox>
        </UI.AnimatedBox>
      )}
    </UI.AnimatePresence>
  );
}
