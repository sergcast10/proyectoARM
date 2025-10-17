// schemas/medicoSchema.js
import { z } from 'zod';

export const medicoValidator = z.object({
  nombre: z.string().min(1, 'Nombre requerido'),
  especialidad: z.string().min(1, 'Especialidad requerida'),
  telefono: z.string().min(1, 'Teléfono requerido'),
  email: z.string().email('Email inválido').min(1, 'Email requerido')

});