const mongoose = require('mongoose');
const Usuario = require('../models/usuario');

async function testPassword() {
  const uri = 'mongodb://127.0.0.1:27017/dashboardDB';
  try {
    await mongoose.connect(uri);
    const adminUser = await Usuario.findOne({ nickname: 'admin' });
    if (adminUser) {
      const p1 = await adminUser.compararPassword('Admin1234!');
      const p2 = await adminUser.compararPassword('admin');
      const p3 = await adminUser.compararPassword('admin123');
      console.log('Resultados para usuario "admin":');
      console.log('- Con "Admin1234!":', p1);
      console.log('- Con "admin":', p2);
      console.log('- Con "admin123":', p3);
    }

    const sergioUser = await Usuario.findOne({ nickname: 'sergio' });
    if (sergioUser) {
      const s1 = await sergioUser.compararPassword('Admin1234!');
      const s2 = await sergioUser.compararPassword('123456');
      console.log('Resultados para usuario "sergio":');
      console.log('- Con "Admin1234!":', s1);
      console.log('- Con "123456":', s2);
    }
  } catch (err) {
    console.error(err);
  } finally {
    await mongoose.disconnect();
  }
}

testPassword();
