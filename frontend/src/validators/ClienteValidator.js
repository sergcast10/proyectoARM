import { z } from 'zod';

export const clienteSchema = z.object({
  nombre: z.string().trim().min(1, 'El nombre es obligatorio'),
  email: z.string().trim().min(1, 'El correo es obligatorio').refine(val => {
    return val.split(',').every(email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()));
  }, { message: 'Debe ser un correo válido o varios separados por coma' }),
  telefono: z.string().trim().regex(/^\d{10}$/, 'Teléfono debe tener 10 dígitos'),
  
  calle: z.string().trim().min(1, 'La calle es obligatoria'),
  colonia: z.string().trim().optional(),
  ciudad: z.string().trim().optional(),
  estado: z.string().trim().optional(),
  pais: z.string().trim().optional(),
  codigoPostal: z.string().trim().min(5, 'El código postal debe tener al menos 5 dígitos'),

  tipoPago: z.string().trim().min(1, 'El tipo de pago es obligatorio'),
  rfc: z.string().trim().regex(/^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/, 'RFC inválido'),

  regimenFiscal: z.string().trim().min(1, 'El régimen fiscal es obligatorio'),
  usoCFDI: z.string().trim().min(1, 'El uso de CFDI es obligatorio'),
  
  cuentasBancarias: z.array(z.object({
    tipo: z.enum(['Cuenta', 'Tarjeta Débito', 'Tarjeta Crédito']),
    banco: z.string().trim().min(1, 'El banco es obligatorio'),
    numero: z.string().trim().min(1, 'El número es obligatorio')
  })).optional(),

  cfdi: z.string().trim().optional(),
  ticket: z.string().trim().optional(),

  ocultarTicket: z.boolean().optional(),
  activo: z.boolean().optional(),
  metodoEnvio: z.string().trim().min(1, 'El método de envío es obligatorio'),
  clienteNumero: z.string().trim().optional(),

  servicios: z.array(z.object({
    servicio_id: z.string().length(24, 'ID inválido'),
    nombre: z.string().trim().min(1, 'Nombre del servicio obligatorio'),
    precio: z.number().min(0.01, 'Precio debe ser mayor a 0'),
    entidad: z.string().trim().optional()
  })).optional()
});