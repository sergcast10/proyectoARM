import { z } from 'zod';
export const cotizacionValidator = z.object({
  fechaCotizacion: z.coerce.date({ required_error: 'La fecha es obligatoria' }),
  cliente: z.string().min(1, 'El cliente es obligatorio'),
  paciente: z.string().min(1, 'El paciente es obligatorio'),
  medico: z.string().min(1, 'El médico es obligatorio'),

  productos: z.array(z.object({
    servicio: z.string().min(1, 'Servicio requerido'),
    precioUnitario: z.number().min(0, 'Precio inválido'),
    total: z.number().min(0, 'Total inválido')
  })).min(1, 'Debe incluir al menos un producto'),

  subtotales: z.number().min(0, 'Subtotal inválido'),
  iva: z.number().min(0, 'IVA inválido'),
  total: z.number().min(0, 'Total inválido'),

  activo: z.boolean(),
  fechaCreacion: z.coerce.date().optional(),
  fechaActualizacion: z.coerce.date().optional(),
  fechaEliminacion: z.coerce.date().nullable().optional(),

pdf: z.object({
  data: z.any().optional(), // o z.unknown().optional()
  contentType: z.string().optional()
}).optional(),
  ticket: z.string().optional()
});