import { z } from 'zod';

export const cotizacionValidator = z.object({
  fechaCotizacion: z.coerce.date({ required_error: 'La fecha es obligatoria' }),
  cliente: z.string().min(1, 'El cliente es obligatorio'),
  medico: z.string().optional(),
  modoCaptura: z.enum(['paciente', 'cantidad']),
  productos: z.array(z.object({
    paciente: z.string().optional(), // 👈 opcional aquí
    medico: z.string().min(1, 'El médico es obligatorio'),
    servicio: z.string().min(1, 'El servicio es obligatorio'),
    precioUnitario: z.number().min(0, 'El precio unitario debe ser mayor o igual a 0'),
    cantidad: z.number().min(1, 'La cantidad debe ser al menos 1').optional(), // 👈 opcional aquí
    total: z.number().min(0, 'El total debe ser mayor o igual a 0'),
    iva: z.number().min(0).optional()
  })).min(1, 'Debe incluir al menos un producto'),

  subtotales: z.number().min(0),
  iva: z.number().min(0),
  ivaPorcentaje: z.number().refine(val => [0, 8, 16].includes(val), {
    message: 'El IVA debe ser 0, 8 o 16%'
  }),
  total: z.number().min(0),
  activo: z.boolean(),
  fechaCreacion: z.coerce.date().optional(),
  fechaActualizacion: z.coerce.date().optional(),
  fechaEliminacion: z.coerce.date().nullable().optional(),
  pdf: z.object({
    data: z.any().optional(),
    contentType: z.string().optional()
  }).optional(),
  ticket: z.string().optional()
}).superRefine((data, ctx) => {
  if (data.modoCaptura === 'paciente') {
    data.productos.forEach((p, i) => {
      if (!p.paciente || p.paciente.trim() === '') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['productos', i, 'paciente'],
          message: 'Cada producto debe tener paciente asignado'
        });
      }
      if (!p.cantidad || p.cantidad < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['productos', i, 'cantidad'],
          message: 'La cantidad debe ser al menos 1'
        });
      }
    });
  }

  if (data.modoCaptura === 'cantidad') {
    data.productos.forEach((p, i) => {
      if (!p.cantidad || p.cantidad < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['productos', i, 'cantidad'],
          message: 'Debes ingresar una cantidad válida'
        });
      }
      // paciente puede ir vacío en este modo
    });
  }
});