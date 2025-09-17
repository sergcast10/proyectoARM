const mongoose = require('mongoose');
const EstudioClinicoSchema = new mongoose.Schema({
    _id: {
        type: String,
        required: true
      },
      codigoEstudio: {
        type: String,
        required: true
      },
        nombreAnalisis: {
            type: String,    
            required: true
        },
        precio: {
            type: Number,
            required: true
        },
        iva: {
            type: Number,
            required: true
        },
        fechaCreacion: {
            type: Date,
            default: Date.now
        },
        fechaActualizacion: {
            type: Date,
            default: Date.now    
        }
        }
    , {
    timestamps: true, // Agrega createdAt y updatedAt automáticamente
    toJSON: { getters: true } // Incluye getters al convertir a JSON
    });

module.exports = mongoose.model('EstudioClinico', EstudioClinicoSchema);