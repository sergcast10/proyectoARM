import { XMarkIcon } from '@heroicons/react/24/outline';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import {
  buttonDelete,
  divModalExterno,
  divModalInterno,
  variantButton,
  VariantModalCompletoExterno
} from '../../public/TailwindsTablas';

export default function ModalGeneral({
  titulo,
  mostrar,
  setMostrar,
  children,
  onClose,
  footer
}) {
  return (
    <AnimatePresence>
      {mostrar && (
        <Motion.div key={titulo} initial="initial" animate="animate" exit="exit" variants={VariantModalCompletoExterno} className={divModalExterno}>
          <div className={divModalExterno}>
            <div className={divModalInterno}>
              {/* Encabezado */}
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-blue-700">{titulo}</h2>
                <Motion.button type="button" onClick={onClose || (() => setMostrar(false))} className={buttonDelete} whileHover="whileHover" whileTap="whileTap" variants={variantButton}>
                  <XMarkIcon className="h-5 w-5 text-white" />
                </Motion.button>
              </div>

              {/* Contenido dinámico */}
              <div className="space-y-4">{children}</div>

              {/* Footer opcional */}
              {footer && <div className="mt-6">{footer}</div>}
            </div>
          </div>
        </Motion.div>
      )}
    </AnimatePresence>
  );
}