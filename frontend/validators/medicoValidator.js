// schemas/medicoSchema.js
import { z } from 'zod';

export const medicoSchema = z.object({
  nombre: z.string().min(1, 'Nombre requerido'),
  especialidad: z.string().optional(),
  telefono: z.string().optional(),
  email: z.string().email('Email inválido').optional(),
  precios: z.array(
    z.object({
      servicio: z.string().min(1, 'Servicio requerido'),
      precio: z.number().min(0, 'Precio inválido')
    })
  )
});