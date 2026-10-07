import { z } from 'zod';

export const usuarioSchema = z.object({
  nombre: z.string().min(1, 'El nombre es obligatorio'),
  apellido: z.string().optional().nullable(),
  nickname: z.string().min(2, 'El nickname debe tener al menos 2 caracteres'),
  email: z.string().email('Correo electrónico inválido'),
  telefono: z.string().optional().nullable(),
  password: z.string().optional().nullable(),
  repetirPassword: z.string().optional().nullable(),
  rol: z.enum(['admin', 'medico', 'contador', 'cliente', 'paciente'], {
    errorMap: () => ({ message: 'Selecciona un rol válido' })
  }),
  referenciaId: z.string().optional().nullable(),
  activo: z.boolean().optional().default(true)
}).superRefine((data, ctx) => {
  // Si se ingresa contraseña, debe tener al menos 6 caracteres y coincidir
  if (data.password && data.password.trim().length > 0) {
    if (data.password.length < 6) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'La contraseña debe tener al menos 6 caracteres',
        path: ['password']
      });
    }
    if (data.password !== data.repetirPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Las contraseñas no coinciden',
        path: ['repetirPassword']
      });
    }
  }
});
