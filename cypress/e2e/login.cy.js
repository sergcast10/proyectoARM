describe('Login', () => {
  it('Debería loguearse con credenciales válidas', () => {
    cy.visit('http://localhost:5000/login'); // Ajusta la ruta según tu frontend

    // Completar formulario
    cy.get('input[name="nickname"]').type('sergio_2');
    cy.get('input[name="password"]').type('1234567');

    // Enviar formulario
    cy.get('button[type="submit"]').click();

    // Validar redirección o token en localStorage
    cy.url().should('include', '/dashboard');
    cy.window().then((win) => {
      const token = win.localStorage.getItem('token');
      expect(token).to.exist;
    });
  });
});