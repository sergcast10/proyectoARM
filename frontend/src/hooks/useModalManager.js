import { useState, useCallback } from 'react';

/**
 * 🔲 useModalManager
 * Hook universal para gestionar múltiples modales en una sola vista,
 * controlando la apertura, cierre y payload de datos asociado.
 * 
 * @example
 * const modal = useModalManager();
 * modal.open('form', paciente);
 * <PacienteModal isOpen={modal.isOpen('form')} paciente={modal.payload} onClose={modal.close} />
 */
export function useModalManager(defaultModal = null) {
  const [activeModal, setActiveModal] = useState(defaultModal);
  const [payload, setPayload] = useState(null);

  const open = useCallback((modalName, data = null) => {
    setPayload(data);
    setActiveModal(modalName);
  }, []);

  const close = useCallback(() => {
    setActiveModal(null);
    setPayload(null);
  }, []);

  const isOpen = useCallback((modalName) => activeModal === modalName, [activeModal]);

  return {
    activeModal,
    payload,
    open,
    close,
    isOpen
  };
}

export default useModalManager;
