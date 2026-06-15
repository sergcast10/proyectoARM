const mongoose = require('mongoose');
const Paciente = require('./backend/models/paciente');

const testMongoose = async () => {
  try {
    await mongoose.connect('mongodb://localhost:27017/tu_bd_nombre_aqui_o_usa_env'); // Necesito la uri, la sacaré del .env
  } catch (e) {
    console.error(e);
  }
};
