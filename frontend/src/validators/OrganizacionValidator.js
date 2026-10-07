import { z } from 'zod';

export const organizacionSchema = z.object({
  nombre: z.string().min(3, 'El nombre debe tener al menos 3 caracteres'),
  slug: z.string().min(3, 'El slug debe tener al menos 3 caracteres').regex(/^[a-z0-9-]+$/, 'Solo letras minúsculas, números y guiones'),
  razonSocial: z.string().optional().nullable(),
  rfc: z.string().optional().nullable(),
  telefono: z.string().optional().nullable(),
  email: z.string().email('Correo electrónico no válido').optional().or(z.literal('')),
  direccion: z.string().optional().nullable(),
  plan: z.enum(['demo', 'basico', 'profesional', 'enterprise'], {
    errorMap: () => ({ message: 'Selecciona un plan SaaS válido' })
  }),
  adminNombre: z.string().min(3, 'El nombre del administrador es obligatorio'),
  adminNickname: z.string().min(3, 'El nickname debe tener al menos 3 caracteres'),
  adminEmail: z.string().email('Correo del administrador no válido'),
  adminPassword: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres')
});
