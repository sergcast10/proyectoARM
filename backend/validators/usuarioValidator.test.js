const usuarioSchema = require('./usuarioValidator');

describe('usuarioValidator (Joi)', () => {
  const payloadValido = {
    nombre: 'Carlos',
    nickname: 'carlos.dev',
    password: 'Password123',
    email: 'carlos@hispro.com'
  };

  it('valida usuario correcto y asigna defaults (rol cliente, activo true)', () => {
    const { error, value } = usuarioSchema.validate(payloadValido);
    expect(error).toBeUndefined();
    expect(value.rol).toBe('cliente');
    expect(value.activo).toBe(true);
  });

  it('rechaza email con formato inválido', () => {
    const { error } = usuarioSchema.validate({
      ...payloadValido,
      email: 'correo-no-valido'
    });
    expect(error).toBeDefined();
  });

  it('rechaza contraseña menor a 6 caracteres', () => {
    const { error } = usuarioSchema.validate({
      ...payloadValido,
      password: '123'
    });
    expect(error).toBeDefined();
  });

  it('rechaza un rol fuera de la lista permitida', () => {
    const { error } = usuarioSchema.validate({
      ...payloadValido,
      rol: 'visitante'
    });
    expect(error).toBeDefined();
  });
});
