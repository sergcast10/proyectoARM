import { z } from 'zod';
 
export const facturaValidator = z.object({
  clienteNumero: z.string().trim().min(1, 'El número de cliente es obligatorio'),

  rfc: z
    .string()
    .trim()
    .regex(/^[A-Z&Ñ]{3,4}\d{6}[A-Z0-9]{3}$/, 'RFC inválido'),

  descripcionServicio: z.string().trim().min(1, 'La descripción del servicio es obligatoria'),

  regimenFiscal: z.string().trim().min(1, 'El régimen fiscal es obligatorio'),

  direccionFiscal: z.string().trim().min(1, 'La dirección fiscal es obligatoria'),

  serie: z.string().trim().min(1, 'La serie es obligatoria'),

  folio: z.string().trim().min(1, 'El folio es obligatorio'),

  lugarExpedicion: z.string().trim().min(1, 'El lugar de expedición es obligatorio'),

  fechaEmision: z.coerce.date().refine(date => date <= new Date(), {
    message: 'La fecha de emisión no puede ser futura'
  }),

  fechaCertificacion: z.coerce.date().refine(date => date <= new Date(), {
    message: 'La fecha de certificación no puede ser futura'
  }),

  noCertificado: z.string().trim().min(1, 'El número de certificado es obligatorio'),

  noCertificadoSAT: z.string().trim().min(1, 'El número de certificado SAT es obligatorio'),

  pdf: z
  .object({
    data: z.any(), // o z.instanceof(Uint8Array) si lo necesitas
    contentType: z.string()
  })
  .optional(),
  
  excel: z.any().optional()
 
});