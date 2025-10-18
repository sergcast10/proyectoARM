import { z } from 'zod';
export const cotizacionValidator = z.object({
  fechaCotizacion: z.coerce.date({ required_error: 'La fecha es obligatoria' }),
  cliente: z.string().min(1, 'El cliente es obligatorio'),
  paciente: z.string().min(1, 'El paciente es obligatorio'),
  medico: z.string().min(1, 'El médico es obligatorio'),

  productos: z.array(z.object({
    cliente: z.string().min(1),
    paciente: z.string().min(1),
    medico: z.string().min(1),
    servicio: z.string().min(1),
    precioUnitario: z.number().min(0),
    total: z.number().min(0),
    iva: z.number().min(0)
  })).min(1, 'Debe incluir al menos un producto'),

  subtotales: z.number().min(0, 'Subtotal inválido'),
  iva: z.number().optional(), // ✅ puede ser opcional
  ivaPorcentaje: z.number().refine(val => [0, 8, 16].includes(val), {
    message: 'El IVA debe ser 0, 8 o 16'
  }),
  total: z.number().min(0, 'Total inválido'),

  fechaCreacion: z.coerce.date().optional(),
  fechaActualizacion: z.coerce.date().optional(),
  fechaEliminacion: z.coerce.date().nullable().optional(),

  pdf: z.object({
    data: z.any().optional(),
    contentType: z.string().optional()
  }).optional(),

  ticket: z.string().optional()
});