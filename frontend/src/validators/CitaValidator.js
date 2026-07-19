import { z } from 'zod';

export const citaSchema = z.object({
  fechaHora: z.string().min(1, 'La fecha y hora son obligatorias').refine((val) => {
    const selectedDate = new Date(val);
    const now = new Date();
    return selectedDate > now;
  }, { message: 'La fecha y hora de la cita debe ser futura' }),
  motivoVisita: z.string().trim().min(5, 'El motivo de la visita debe tener al menos 5 caracteres').max(500, 'El motivo de la visita no debe exceder los 500 caracteres'),
});
