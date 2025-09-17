// server.js
require('module-alias/register');
require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app'); // ✅ Importa la instancia ya configurada

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB conectado'))
  .catch((err) => console.error(err));

app.listen(3000, () => {
  console.log('🚀 Servidor backend corriendo en el puerto 3000');
});