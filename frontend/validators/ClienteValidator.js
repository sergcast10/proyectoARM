import { z } from 'zod';

export const clienteSchema = z.object({
  nombre: z.string().trim().min(1, 'El nombre es obligatorio'),
  email: z.string().trim().email('Correo electrónico inválido'),
  telefono: z.string().trim().min(7, 'Teléfono inválido'),
  direccion:  z.string().trim().min(1, 'La dirección es obligatoria'),
  tipoPago: z.string().trim().min(1, 'El tipo de pago es obligatorio'),
  rfc: z.string().trim().min(1, 'El RFC es obligatorio'),
  ocultarTicket: z.boolean().optional(),
  metodoEnvio: z.string().trim().min(1, 'El método de envío es obligatorio')
});