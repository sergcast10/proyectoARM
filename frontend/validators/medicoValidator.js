import { z } from 'zod';

export const medicoValidator = z.object({
  nombre: z.string().trim().min(1, 'Nombre requerido'),
  especialidad: z.string().trim().min(1, 'Especialidad requerida'),
  cedulaProfesional: z.string().trim().optional().or(z.literal('')),
  
  telefono: z.string().trim().optional().or(z.literal('')),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  direccionConsultorio: z.string().trim().optional().or(z.literal('')),
  
  porcentajeComision: z.coerce.number().min(0).max(100).optional().default(0)
});