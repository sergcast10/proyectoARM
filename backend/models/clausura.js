const mongoose = require('mongoose');

const clausuraSchema = new mongoose.Schema({
    idClausura: {
        type: mongoose.Schema.Types.ObjectId,
        auto: true
    },
    clausura: {
        type: Date,
        required: true
    },
    Descripcion: {
        type: String,
        required: true
    },
    default: {
        type: Boolean,
        required: true
    },
});

module.exports = mongoose.model('clausura', clausuraSchema);