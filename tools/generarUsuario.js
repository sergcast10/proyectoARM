// generarUsuario.js
const readline = require('readline');
const argon2 = require('argon2');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const preguntar = (texto) => new Promise((resolve) => rl.question(texto, resolve));

(async () => {
  console.log('🧪 Generador de usuario para Mongo Express\n');

  const nombre = (await preguntar('Nombre completo (por defecto: Administrador Maestro): ')) || 'Administrador Maestro';
  const nickname = (await preguntar('Nickname único (por defecto: admin): ')) || 'admin';
  const email = (await preguntar('Email (por defecto: admin@hospital.com): ')) || 'admin@hospital.com';
  const passwordPlano = (await preguntar('Contraseña en texto plano (por defecto: Admin1234!): ')) || 'Admin1234!';
  const rol = (await preguntar('Rol (admin/cliente, por defecto: admin): ')) || 'admin';
  const activo = (await preguntar('¿Activo? (true/false, por defecto: true): ')) || 'true';

  const hash = await argon2.hash(passwordPlano);

  const fechaISO = new Date().toISOString();

  const usuario = {
    nombre,
    nickname,
    email,
    password: hash,
    rol: rol === 'admin' ? 'admin' : 'cliente',
    activo: activo === 'true',
    createdAt: fechaISO,
    updatedAt: fechaISO
  };

  console.log('\n✅ JSON listo para Mongo Express:\n');
  console.log(JSON.stringify(usuario, null, 2));

  rl.close();
})();