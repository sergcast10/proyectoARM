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
    enum: ['superadmin', 'admin', 'medico', 'contador', 'cliente', 'paciente'], 
    default: 'paciente' 
  },
  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organizacion',
    required: function() { return this.rol !== 'superadmin'; },
    index: true
  },
  referenciaId: 
  {
    type: mongoose.Schema.Types.ObjectId, // Guardará el _id del 'medico', 'paciente' o 'cliente' (empresa) según el rol
    required: false
  },
  telefono: {
    type: String,
    trim: true,
    default: ''
  },
  activo: 
  { 
      type: Boolean,
      default: true 
  },
  twoFactorEnabled: {
    type: Boolean,
    default: false
  },
  twoFactorSecret: {
    type: String,
    default: null
  },
  twoFactorBackupCodes: [{
    codigoHash: { type: String, required: true },
    usado: { type: Boolean, default: false },
    fechaUso: { type: Date, default: null }
  }],
  twoFactorChannelOTP: {
    codigoHash: { type: String, default: null },
    canal: { type: String, enum: ['email', 'whatsapp', null], default: null },
    expira: { type: Date, default: null }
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
