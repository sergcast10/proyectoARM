const mongoose = require('mongoose');

const ordenesSchema = new mongoose.Schema({
    idOrden: {
        type: String,
        required: true
    },
    clave: {
        type: String,
        required: true,
        unique: true
    },
    cliente: {
        type: String,
        required: true
    },
    paciente: {
        type: mongoose.Schema.Types.ObjectId, ref: 'paciente',
        required: true
    },    
    medico: {
        type: String,
        required: true
    },
    tarifa: {
        type: Number,
        required: true
    },
    direccion: {
        type: String,
        required: true
    },
    email :{
        type: String,
        required: true
    },
    padreTutor: {
        type: String,
        required: true
    },
        fechaCreacion: {
        type: Date,
        default: Date.now
    },
    fechaActualizacion: {
        type: Date,
        default: Date.now    
    },
});
    

module.exports = mongoose.model('ordenes', ordenesSchema);