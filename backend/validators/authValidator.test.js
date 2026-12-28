const authValidator = require('./authValidator');

describe('authValidator (Joi)', () => {
  it('valida login correcto', () => {
    const { error, value } = authValidator.login({
      nickname: 'admin',
      password: 'Password123'
    });
    expect(error).toBeUndefined();
    expect(value.nickname).toBe('admin');
  });

  it('rechaza login sin contraseña', () => {
    const { error } = authValidator.login({ nickname: 'admin' });
    expect(error).toBeDefined();
    expect(error.details[0].message).toBe('La contraseña es obligatoria');
  });

  it('valida login2FA con esCodigoRespaldo por defecto en false', () => {
    const { error, value } = authValidator.login2FA({
      tempToken: 'token-temporal',
      token2FA: '123456'
    });
    expect(error).toBeUndefined();
    expect(value.esCodigoRespaldo).toBe(false);
  });

  it('rechaza solicitarCodigoCanal con canal no permitido', () => {
    const { error } = authValidator.solicitarCodigoCanal({
      tempToken: 'token-temporal',
      canal: 'sms'
    });
    expect(error).toBeDefined();
    expect(error.details[0].message).toBe('El canal debe ser "email" o "whatsapp"');
  });
});
