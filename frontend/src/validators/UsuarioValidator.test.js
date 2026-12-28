import { describe, it, expect } from 'vitest';
import { usuarioSchema } from './UsuarioValidator';

describe('usuarioSchema (Zod)', () => {
  const usuarioValido = {
    nombre: 'Ana',
    nickname: 'ana.med',
    email: 'ana@clinica.com',
    rol: 'medico'
  };

  it('acepta un usuario válido sin contraseña (edición)', () => {
    const res = usuarioSchema.safeParse(usuarioValido);
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.activo).toBe(true);
    }
  });

  it('acepta contraseña válida cuando coincide con repetirPassword', () => {
    const res = usuarioSchema.safeParse({
      ...usuarioValido,
      password: 'Password123',
      repetirPassword: 'Password123'
    });
    expect(res.success).toBe(true);
  });

  it('rechaza contraseña menor a 6 caracteres', () => {
    const res = usuarioSchema.safeParse({
      ...usuarioValido,
      password: '123',
      repetirPassword: '123'
    });
    expect(res.success).toBe(false);
  });

  it('rechaza cuando las contraseñas no coinciden', () => {
    const res = usuarioSchema.safeParse({
      ...usuarioValido,
      password: 'Password123',
      repetirPassword: 'OtraPassword'
    });
    expect(res.success).toBe(false);
  });

  it('rechaza un rol inválido', () => {
    const res = usuarioSchema.safeParse({
      ...usuarioValido,
      rol: 'invitado'
    });
    expect(res.success).toBe(false);
  });
});
