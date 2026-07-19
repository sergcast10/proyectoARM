const mongoose = require('mongoose');
const argon2 = require('argon2');

const usuarioSchema  = new mongoose.Schema({
  idUsuario: 
  {
    type: mongoose.Schema.Types.ObjectId,
    auto: true
  }
  ,
  nombre: 
  { 
    type: String, 
    required: true 
  },
  nickname:
  { 
    type: String, 
    required: true, 
    unique: true 
  },
  email: 
  { 
    type: String, 
    required: true, 
    unique: true 
  },
  password: 
  { 
    type: String, 
    required: true 
  },
  rol: 
  { type: String, 
    enum: ['admin', 'medico', 'paciente'], 
    default: 'paciente' 
  },
  referenciaId: 
  {
    type: mongoose.Schema.Types.ObjectId, // Guardará el _id del 'medico' o del 'paciente' según el rol
    required: false
  },
    activo: 
    { 
        type: Boolean,
         default: true 
   }
},
 
{
  timestamps: true
});


// Este middleware se ejecuta antes de guardar el usuario
usuarioSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  try 
  {
    this.password = await argon2.hash(this.password);
    next();
  } 
  catch (error) 
  {
    next(error);
  }
});

 // Método para comparar la contraseña ingresada con la almacenada

usuarioSchema.methods.compararPassword = async function (passwordPlano) {
  return await argon2.verify(this.password, passwordPlano);
};

const auditPlugin = require('../utils/auditPlugin');
usuarioSchema.plugin(auditPlugin);

module.exports = mongoose.model('usuario', usuarioSchema);
