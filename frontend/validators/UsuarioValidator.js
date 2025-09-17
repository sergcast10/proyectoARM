 
import { z } from 'zod';

export const usuarioSchema = z.object({
   
  nombre: z.string().min(1, 'Nombre es obligatorio'),
  nickname: z.string().min(1, 'Nickname es obligatorio'),
  email: z.string().email('Correo inválido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
  repetirPassword: z.string().min(6, 'Repetir contraseña es obligatorio'),
  rol: z.enum(['admin', 'cliente'], {
    errorMap: () => ({ message: 'Selecciona un rol válido' })
  }),
  activo : z.boolean().optional().default(true)
}).refine((data) => data.password === data.repetirPassword, {
  message: 'Las contraseñas no coinciden',
  path: ['repetirPassword']
});
