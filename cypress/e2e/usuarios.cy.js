describe('Usuarios', () => {
  beforeEach(() => {
    // Simular login guardando token en localStorage
    window.localStorage.setItem('token', 'TOKEN_DE_PRUEBA');
  });

  it('Debería listar usuarios', () => {
    cy.visit('http://localhost:5173/usuarios'); // Ajusta la ruta

    // Validar que la tabla de usuarios se renderiza
    cy.contains('Usuarios Registrados');
    cy.get('table').should('exist');
    cy.get('table tbody tr').should('have.length.greaterThan', 0);
  });

  it('Debería crear un nuevo usuario', () => {
    cy.visit('http://localhost:5000/usuarios');

    // Abrir modal o formulario
    cy.get('button#crear-usuario').click();

    // Completar formulario
    cy.get('input[name="nombre"]').type('Juan Pérez');
    cy.get('input[name="email"]').type('juan.perez@empresa.com');
    cy.get('input[name="password"]').type('1234567');
    cy.get('select[name="rol"]').select('admin');

    // Enviar
    cy.get('button[type="submit"]').click();

    // Validar que aparece en la lista
    cy.contains('juan.perez@empresa.com');
  });
});