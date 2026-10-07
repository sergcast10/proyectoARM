import { z } from 'zod';
 
export const facturaValidator = z.object({
  clienteNumero: z.string().trim().min(1, 'El número de cliente es obligatorio'),

  rfc: z
    .string()
    .trim()
    .regex(/^[A-Z&Ñ]{3,4}\d{6}[A-Z0-9]{3}$/, 'RFC inválido (Debe ser en MAYÚSCULAS)'),

  descripcionServicio: z.string().trim().optional(),

  conceptos: z.array(z.object({
    id: z.any().optional(),
    servicio: z.string().min(1, 'El nombre del servicio es obligatorio'),
    cantidad: z.number().min(1),
    precioUnitario: z.number().min(0),
    iva: z.number().default(16),
    total: z.number(),
    claveProdServ: z.string().min(1, 'La clave de producto/servicio es obligatoria'),
    claveUnidad: z.string().min(1, 'La clave de unidad es obligatoria'),
    objetoImp: z.string().min(2, 'El objeto de impuesto es obligatorio')
  })).min(1, 'Debe agregar al menos un concepto'),

  subtotal: z.number().min(0),
  ivaTotal: z.number().min(0),
  totalFactura: z.number().min(0),

  regimenFiscal: z.string().trim().min(1, 'El régimen fiscal es obligatorio'),
  usoCFDI: z.string().trim().min(1, 'El uso de CFDI es obligatorio'),

  direccionFiscal: z.string().trim().optional(),

  serie: z.string().trim().min(1, 'La serie es obligatoria'),
  folio: z.string().trim().min(1, 'El folio es obligatorio'),
  lugarExpedicion: z.string().trim().min(1, 'El lugar de expedición es obligatorio'),

  fechaEmision: z.coerce.date(),
  fechaCertificacion: z.coerce.date(),

  noCertificado: z.string().trim().min(1, 'El número de certificado es obligatorio'),
  noCertificadoSAT: z.string().trim().min(1, 'El número de certificado SAT es obligatorio'),

  // Campos adicionales requeridos por el backend
  cliente: z.string().min(1, 'El cliente es obligatorio'),
  oficina: z.string().min(1),
  regimen: z.string().min(1),
  metodoPago: z.string().min(1),
  formaPago: z.string().min(1, 'La forma de pago es obligatoria'),
  Moneda: z.string().min(1),
  cveExportacion: z.string().min(1),
  comentarios: z.string().optional(),
  TipoRelacion: z.string().min(1),
  cveConfirmacion: z.string().min(1),
  Tipo: z.string().min(1),
  Plazo_vencimiento: z.string().min(1),
  TipoCambio: z.string().min(1),
  Nombre: z.string().min(1),
  CFDI: z.string().min(1),
  CuentasBancarias: z.string().optional(),
  Calle: z.string().min(1),
  Colonia: z.string().min(1),
  Ciudad: z.string().min(1),
  Estado: z.string().min(1),
  Pais: z.string().min(1),
  correo: z.string().min(1, 'El correo es obligatorio').refine(val => {
    return val.split(',').every(email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()));
  }, { message: 'Debe ser un correo válido o varios separados por coma' }),
  corresponsal: z.string().optional(),
  CodigoPostal: z.string().trim().min(5, 'El CP debe tener 5 dígitos'),
  cotizacionId: z.string().nullable().optional(),

  pdf: z.any().optional(),
  excel: z.any().optional()
});