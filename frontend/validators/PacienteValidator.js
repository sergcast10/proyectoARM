import { z } from 'zod';

export const pacienteSchema = z.object({
  clienteId: z.string().length(24, 'Debes seleccionar un cliente válido'),
  
  nombre: z.string().min(1, 'Nombre es obligatorio'),
  apellido: z.string().min(1, 'Apellido es obligatorio'),

  genero: z.enum(['Masculino', 'Femenino', 'Otro'], {
    errorMap: () => ({ message: 'Selecciona un género válido' })
  }),

  fechaNacimiento: z.string().refine(val => {
    const fecha = new Date(val);
    return !isNaN(fecha.getTime()) && fecha <= new Date();
  }, {
    message: 'La fecha de nacimiento no puede ser futura ni inválida'
  }),

  telefono: z.string().regex(/^\d{10}$/, 'Teléfono debe tener 10 dígitos'),

  direccion: z.string().min(1, 'Dirección es obligatoria'),

  email: z.string().email('Correo inválido'),

  padreTutor: z.string().min(1, 'Padre/Tutor es obligatorio'),

  comentarios: z.string().max(1000, 'Comentarios demasiado extensos').optional(),

  ofertas: z.boolean().optional()
});