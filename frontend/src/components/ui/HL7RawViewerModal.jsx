import { UI } from '@/components/ui/UI';

const HL7RawViewerModal = ({ isOpen, onClose, resultado }) => {
  return (
    <UI.ModalGeneral
      titulo={`Documento HL7 Original - ${resultado?.folioOrden || 'S/F'}`}
      mostrar={isOpen}
      onClose={onClose}
      tamano="4xl"
      footer={
        <div className="flex justify-end w-full">
          <UI.Btn variant="secondary" onClick={onClose}>
            Cerrar Visor
          </UI.Btn>
        </div>
      }
    >
      <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 max-h-[60vh] overflow-y-auto font-mono">
        <pre className="text-xs text-emerald-400 font-mono leading-relaxed whitespace-pre-wrap">
          {resultado?.rawOutput || 'No hay trama HL7 cruda disponible para este registro.'}
        </pre>
      </div>
    </UI.ModalGeneral>
  );
};

export default HL7RawViewerModal;
