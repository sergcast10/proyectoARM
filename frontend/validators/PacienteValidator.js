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

  curp: z.string().trim().length(18, 'El CURP debe tener 18 caracteres').optional().or(z.literal('')),
  
  telefono: z.string().regex(/^\d{10}$/, 'Teléfono debe tener 10 dígitos').optional().or(z.literal('')),

  direccion: z.string().trim().optional().or(z.literal('')),

  email: z.string().email('Correo inválido').optional().or(z.literal('')),

  padreTutor: z.string().trim().optional().or(z.literal('')),

  tipoSangre: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'N/A']).optional(),
  alergias: z.string().trim().optional(),
  avisosMedicos: z.string().trim().optional(),

  comentarios: z.string().max(1000, 'Comentarios demasiado extensos').optional(),

  ofertas: z.boolean().optional()
});