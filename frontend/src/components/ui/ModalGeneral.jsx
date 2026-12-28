import React, { useEffect } from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { AnimatePresence, motion } from 'framer-motion';
import { UIClasses } from '@/styles/UIClasses';

/**
 * 🔲 ModalGeneral
 * Componente modal universal del sistema con bloqueo de scroll, overlay animado,
 * soporte para formularios, iconos de cabecera, subtítulos y tamaños responsivos.
 */
export default function ModalGeneral({
  title, titulo = title,
  subtitle, subtitulo = subtitle,
  isOpen, mostrar = isOpen,
  onClose, setMostrar,
  icon: Icon,
  size, tamano = size || "5xl", maxWidth,
  children,
  footer,
  onSubmit,
  formId = "modalForm",
  useForm = false,
  scrollable = true,
  showClose = true,
  className = "",
  contentClassName = ""
}) {
  const isVisible = mostrar;
  const displayTitle = titulo;
  const displaySubtitle = subtitulo;

  /* Manejador unificado de cierre */
  const handleClose = () => (onClose ? onClose() : setMostrar?.(false));

  // 🔒 Bloquear scroll del fondo cuando el modal está abierto
  useEffect(() => {
    if (isVisible) {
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
  }, [isVisible]);

  const sizeMap = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    '3xl': 'max-w-3xl',
    '4xl': 'max-w-4xl',
    '5xl': 'max-w-5xl',
    '6xl': 'max-w-6xl',
    '7xl': 'max-w-7xl',
    full: 'max-w-[96vw] w-[96vw]',
    auto: 'max-w-fit'
  };

  const selectedSize = maxWidth || sizeMap[tamano] || 'max-w-4xl';

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div 
          key="modal-backdrop" 
          transition={{ duration: 0.15, ease: "linear" }}
          className={UIClasses.modals.overlay} 
          onClick={handleClose}
        >
          <motion.div 
            key="modal-card" 
            onClick={(e) => e.stopPropagation()}
            className={`${UIClasses.modals.container} w-full max-w-[95vw] ${selectedSize} max-h-[92vh] ${className}`}
            initial={{ opacity: 0, scale: 0.98, y: 8 }} 
            animate={{ 
              opacity: 1, 
              scale: 1, 
              y: 0,
              transition: { type: "spring", stiffness: 500, damping: 35, mass: 0.5 } 
            }} 
            exit={{ opacity: 0, scale: 0.98, y: 5, transition: { duration: 0.1 } }}
            style={{ willChange: "transform, opacity", transformOrigin: "center center" }}
          >
            {/* Encabezado */}
            <div className={UIClasses.modals.header}>
              <div className="flex items-center gap-3.5">
                {Icon && (
                  <div className={UIClasses.modals.headerIconWrapper || "w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shadow-sm"}>
                    <Icon className="w-5 h-5" />
                  </div>
                )}
                <div>
                  <h2 className={UIClasses.modals.title}>{displayTitle}</h2>
                  {displaySubtitle && (
                    <p className={UIClasses.modals.subtitle || "text-xs text-slate-400 font-medium mt-0.5"}>{displaySubtitle}</p>
                  )}
                </div>
              </div>
              
              {showClose && (
                <button 
                  type="button" 
                  onClick={handleClose} 
                  className={UIClasses.modals.closeButton || UIClasses.buttons.close}
                  title="Cerrar modal"
                >
                  <XMarkIcon className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Contenido - scroll controlado por prop */}
            {useForm ? (
              <form 
                id={formId} 
                onSubmit={onSubmit} 
                className={`flex-1 min-h-0 ${contentClassName || 'p-6 space-y-5 bg-white'} ${scrollable ? 'overflow-y-auto max-h-[calc(92vh-140px)] custom-scrollbar' : ''}`}
              >
                {children}
              </form>
            ) : (
              <div 
                className={`flex-1 min-h-0 ${contentClassName || 'p-6 space-y-5 bg-white'} ${scrollable ? 'overflow-y-auto max-h-[calc(92vh-140px)] custom-scrollbar' : ''}`}
              >
                {children}
              </div>
            )}

            {/* Pie del modal si existe */}
            {footer && (
              <div className={UIClasses.modals.footer}>
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
