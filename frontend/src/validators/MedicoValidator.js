import { z } from 'zod';

export const medicoValidator = z.object({
  nombre: z.string().trim().min(1, 'Nombre requerido'),
  apellidoPaterno: z.string().trim().min(1, 'Apellido paterno requerido'),
  apellidoMaterno: z.string().trim().optional().or(z.literal('')),
  curp: z.string().trim().length(18, 'CURP debe tener 18 caracteres').optional().or(z.literal('')),
  rfc: z.string().trim().optional().or(z.literal('')),
  especialidad: z.string().trim().min(1, 'Especialidad requerida'),
  especialidadCustom: z.string().optional().or(z.literal('')),
  cedulaProfesional: z.string().trim().optional().or(z.literal('')),
  cedulaEspecialidad: z.string().trim().optional().or(z.literal('')),
  
  telefono: z.string().trim().optional().or(z.literal('')),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  direccionConsultorio: z.string().trim().optional().or(z.literal('')),
  calle: z.string().optional().or(z.literal('')),
  numeroExterior: z.string().optional().or(z.literal('')),
  numeroInterior: z.string().optional().or(z.literal('')),
  colonia: z.string().optional().or(z.literal('')),
  codigoPostal: z.string().optional().or(z.literal('')),
  claveEntidadFederativa: z.string().optional().or(z.literal('')),
  
  porcentajeComision: z.coerce.number().min(0).max(100).optional().default(0)
}).passthrough();