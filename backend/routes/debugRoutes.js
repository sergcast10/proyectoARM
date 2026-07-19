const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

router.get('/diag', (req, res) => {
    res.json({
        env: {
            NODE_ENV: process.env.NODE_ENV,
            MACHINE_API_KEY: !!process.env.MACHINE_API_KEY,
            JWT_SECRET: !!process.env.JWT_SECRET,
            MONGO_URI: process.env.MONGO_URI ? 'REDACTED' : 'MISSING'
        },
        db: {
            status: mongoose.connection.readyState,
            name: mongoose.connection.name,
            host: mongoose.connection.host
        },
        models: Object.keys(mongoose.models)
    });
});

module.exports = router;
