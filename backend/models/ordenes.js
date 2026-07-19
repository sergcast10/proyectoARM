const mongoose = require('mongoose');
 
 const servicioCliente = new mongoose.Schema({

   cliente: { type: String, required: true },
   medico: { type: String, required: true },
   precio: { type: Number, required: true },
   iva: { type: Number, required: true, enum: [0,8,16] },
   total: { type: Number, required: true },
   
 });
 
const ordenesSchema = new mongoose.Schema({

    servicio:{
        type: String,
        required: true
    },
    grupoServicio: [
        servicioCliente
    ],
 
        fechaCreacion: {
        type: Date,
        default: Date.now
    },
    fechaActualizacion: {
        type: Date,
        default: Date.now    
    },
},{
    timestamps: true
});
    

module.exports = mongoose.model('ordenes', ordenesSchema);