const mongoose = require('mongoose');
 
 const servicioCliente = new mongoose.Schema({

   cliente: { type: String, required: true },
   medico: { type: String, required: true },
   precio: { type: Number, required: true },
   iva: { type: Number, required: true, enum: [0, 7, 8, 16] },
   total: { type: Number, required: true },
   
 });
 
const ordenesSchema = new mongoose.Schema({
    folio: {
        type: String,
        index: true,
        trim: true
    },
    servicio: {
        type: String,
        required: true
    },
    paciente: {
        _id: { type: mongoose.Schema.Types.ObjectId, ref: 'paciente', default: null },
        nombre: { type: String, default: '' },
        telefono: { type: String, default: '' },
        email: { type: String, default: '' }
    },
    estado: {
        type: String,
        enum: ['pendiente', 'en_proceso', 'resultados_listos', 'validada', 'cancelada'],
        default: 'pendiente',
        index: true
    },
    resultadoId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Resultado',
        default: null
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

// Generar folio automático antes de guardar si no viene provisto
ordenesSchema.pre('save', function(next) {
    if (!this.folio) {
        const rand = Math.floor(1000 + Math.random() * 9000);
        const hoy = new Date();
        const yy = String(hoy.getFullYear()).slice(-2);
        const mm = String(hoy.getMonth() + 1).padStart(2, '0');
        this.folio = `LAB-${yy}${mm}-${rand}`;
    }
    this.fechaActualizacion = new Date();
    next();
});
    

const tenantPlugin = require('../utils/tenantPlugin');
ordenesSchema.plugin(tenantPlugin);

module.exports = mongoose.model('ordenes', ordenesSchema);