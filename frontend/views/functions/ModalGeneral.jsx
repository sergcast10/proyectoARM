import { XMarkIcon } from '@heroicons/react/24/outline';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { form, modalGeneralAnimaciones, modalGeneralStyles } from '../../public/TailwindModalGeneral';

export default function ModalGeneral({
  titulo,
  mostrar,
  children,
  onClose,              // ✅ callback de cierre
  setMostrar,           // ✅ opcional: para fallback si no hay onClose
  footer,
  onSubmit,
  formId = "modalForm",
  useForm = false
}) {
  // Circunstancia: si no hay onClose, usa setMostrar(false)
  const handleClose = () => {
    if (onClose) 
    {
      onClose();
    } 
    else if (setMostrar) 
    {
      setMostrar(false);
    }
  };

  return (
    <AnimatePresence>
      {mostrar && (
        <Motion.div key="modal" initial="initial" animate="animate" exit="exit" variants={modalGeneralAnimaciones.externo} className={modalGeneralStyles.externo}>
          <div className={modalGeneralStyles.interno}>
            {/* Encabezado */}
            <div className={modalGeneralStyles.header}>
              <h2 className={modalGeneralStyles.titulo}>{titulo}</h2>
              <Motion.button type="button" onClick={handleClose} className="bg-red-600 p-2 rounded-full" whileHover={modalGeneralAnimaciones.boton.whileHover} whileTap={modalGeneralAnimaciones.boton.whileTap}>
                <XMarkIcon className={modalGeneralStyles.botonCerrar} />
              </Motion.button>
            </div>

            {/* Contenido con scroll */}
            <div className={modalGeneralStyles.scrollContenido}>
              {useForm ? (
                <form id={formId} onSubmit={onSubmit} className={form}>
                  {children}
                </form>
              ) : (children)
              }
            </div>

            {/* Footer fijo */}
            {footer && <div className={modalGeneralStyles.footer}>{footer}</div>}
          </div>
        </Motion.div>
      )}
    </AnimatePresence>
  );
}