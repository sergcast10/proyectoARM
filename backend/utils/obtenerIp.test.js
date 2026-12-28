const obtenerIp = require('./obtenerIp');

describe('obtenerIp', () => {
  it('extrae la primera IP de x-forwarded-for si existe', () => {
    const req = {
      headers: { 'x-forwarded-for': '187.10.20.30, 10.0.0.1' },
      ip: '127.0.0.1'
    };
    expect(obtenerIp(req)).toBe('187.10.20.30');
  });

  it('usa req.ip cuando no hay x-forwarded-for', () => {
    const req = { headers: {}, ip: '192.168.1.50' };
    expect(obtenerIp(req)).toBe('192.168.1.50');
  });

  it('retorna N/A si req es undefined o no tiene IP', () => {
    expect(obtenerIp(undefined)).toBe('N/A');
    expect(obtenerIp({})).toBe('N/A');
  });
});
