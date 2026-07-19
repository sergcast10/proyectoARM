import React, { useEffect } from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { UIClasses } from '../../styles/UIClasses';

/**
 * ModalShell
 * Una carcasa premium para todos los modales del sistema.
 * Maneja el fondo con desenfoque, las animaciones de Framer Motion 
 * y la estructura de Header/Body/Footer.
 */
export const ModalShell = ({ 
  isOpen, 
  onClose, 
  title, 
  subtitle, 
  footer, 
  children,
  maxWidth = "max-w-4xl",
  icon: Icon,
  showClose = true
}) => {
  // 🔒 Bloquear scroll cuando el modal está abierto
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
    return () => { document.body.style.overflow = 'auto'; };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className={UIClasses.modals.overlay}>
          {/* Overlay / Backdrop */}
          <Motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className={UIClasses.modals.backdrop}
          />

          {/* Modal Container */}
          <Motion.div 
            {...UIClasses.motion.modal}
            className={`${UIClasses.modals.container} ${maxWidth}`}
          >
            {/* 📋 Header */}
            <div className={UIClasses.modals.header}>
              <div className="flex items-center gap-4">
                {Icon && (
                   <div className={UIClasses.modals.headerIconWrapper}>
                      <Icon className={UIClasses.utils.iconMd} />
                   </div>
                )}
                <div>
                  <h2 className={UIClasses.modals.title}>
                    {title}
                  </h2>
                  <p className={UIClasses.modals.subtitle}>{subtitle}</p>
                </div>
              </div>
              
              {showClose && (
                <button 
                  onClick={onClose} 
                  className={UIClasses.modals.closeButton}
                >
                  <XMarkIcon className={UIClasses.modals.closeIcon} />
                </button>
              )}
            </div>

            {/* 🧱 Body (Scrollable) */}
            <div className={UIClasses.modals.content}>
              {children}
            </div>

            {/* 🛠️ Footer (Opcional) */}
            {footer && (
              <div className={UIClasses.modals.footer}>
                {footer}
              </div>
            )}
          </Motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
