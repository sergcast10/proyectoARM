import { describe, it, expect } from 'vitest';
import { pacienteSchema } from './PacienteValidator';

describe('pacienteSchema (Zod)', () => {
  const pacienteValido = {
    nombre: 'Juan',
    apellidoPaterno: 'Pérez',
    genero: 'Masculino',
    fechaNacimiento: '1995-05-15'
  };

  it('acepta un paciente válido con campos mínimos obligatorios', () => {
    const res = pacienteSchema.safeParse(pacienteValido);
    expect(res.success).toBe(true);
  });

  it('acepta teléfono de 10 dígitos y CURP de 18 caracteres', () => {
    const res = pacienteSchema.safeParse({
      ...pacienteValido,
      telefono: '5512345678',
      curp: 'PEPJ950515HDFRRL09',
      email: 'juan@ejemplo.com'
    });
    expect(res.success).toBe(true);
  });

  it('rechaza fecha de nacimiento futura', () => {
    const res = pacienteSchema.safeParse({
      ...pacienteValido,
      fechaNacimiento: '2099-01-01'
    });
    expect(res.success).toBe(false);
  });

  it('rechaza teléfono que no tenga 10 dígitos', () => {
    const res = pacienteSchema.safeParse({
      ...pacienteValido,
      telefono: '12345'
    });
    expect(res.success).toBe(false);
  });

  it('rechaza género no permitido', () => {
    const res = pacienteSchema.safeParse({
      ...pacienteValido,
      genero: 'Desconocido'
    });
    expect(res.success).toBe(false);
  });
});
