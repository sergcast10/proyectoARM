import { z } from 'zod';

export const farmacoSchema = z.object({
  nombreComercial: z.string().min(2, 'El nombre comercial es obligatorio'),
  nombreGenerico: z.string().min(2, 'El nombre genérico es obligatorio'),
  presentacion: z.string().min(1, 'La presentación es obligatoria'),
  categoria: z.string().default('otros'),
  fraccionControl: z.string().default('libre_venta'),
  precioCosto: z.coerce.number().min(0, 'El precio de costo no puede ser negativo').default(0),
  precioVenta: z.coerce.number().min(0, 'El precio de venta no puede ser negativo').default(0),
  stockMinimo: z.coerce.number().min(0, 'El stock mínimo no puede ser negativo').default(5),
  puntoReorden: z.coerce.number().min(0).default(10),
  ubicacionAlmacen: z.string().optional().default('Estante Principal'),
  codigoBarras: z.string().optional().nullable(),
  claveInsumo: z.string().optional().nullable(),
  descripcion: z.string().optional().nullable(),
  activo: z.boolean().default(true),
  requiereReceta: z.boolean().default(false),
  enFarmacia: z.boolean().default(true)
});
