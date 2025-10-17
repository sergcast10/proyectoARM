// scripts/migrarClientesEnPacientes.js
const mongoose = require('mongoose');
const Cliente = require('./models/Cliente');
const Paciente = require('./models/Paciente');

async function migrar() {
  await mongoose.connect('mongodb://localhost:27017/dashboardDB');

  const pacientes = await Paciente.find({});

  for (const paciente of pacientes) 
  {
    if (typeof paciente.cliente === 'string') 
    {
      // cliente guardado como nombre
      paciente.cliente = { nombre: paciente.cliente };
    } 
    else if (mongoose.Types.ObjectId.isValid(paciente.cliente)) 
    {
      // cliente guardado como ID
      const cliente = await Cliente.findById(paciente.cliente);
      if (cliente) 
      {
        paciente.cliente = {id: cliente._id, nombre: cliente.nombre};
      }
    }

    await paciente.save();
  }

  console.log('Migración completada');
  mongoose.disconnect();
}

migrar();