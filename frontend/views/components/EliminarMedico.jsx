import { motion as Motion } from 'framer-motion';

export default function ConfirmarEliminacionModal({ isOpen, onClose, onConfirm, medico }) {
  if (!isOpen || !medico) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50">
      {/* Overlay detrás */}
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm z-0"></div>

      {/* Caja del modal delante */}
      <Motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }} className="relative z-10 bg-white dark:bg-zinc-900 shadow rounded-lg border border-gray-200 p-6 w-full max-w-md">
        <h2 className="text-xl font-bold mb-4 text-red-600">¿Eliminar médico?</h2>
        <p className="mb-2">Estás a punto de eliminar:</p>
        <ul className="mb-4 text-sm">
          <li><strong>Nombre:</strong> {medico.nombre}</li>
          <li><strong>Especialidad:</strong> {medico.especialidad}</li>
          <li><strong>Email:</strong> {medico.email}</li>
          <li><strong>Teléfono:</strong> {medico.telefono}</li>
        </ul>
        <div className="flex justify-end gap-2">
          <button  onClick={onClose}  className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400 dark:bg-gray-700 dark:hover:bg-gray-600">
            Cancelar
          </button>
          <button onClick={() => onConfirm(medico._id)} className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700">
            Eliminar
          </button>
        </div>
      </Motion.div>
    </div>
  );
}