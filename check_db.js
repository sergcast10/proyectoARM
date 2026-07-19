const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

const envPath = path.resolve(__dirname, 'backend/.env.development');
if (fs.existsSync(envPath)) {
    require('dotenv').config({ path: envPath });
}

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/dashboardDB';

const ResultadoSchema = new mongoose.Schema({
  folioOrden: String,
  resultados: Array,
  rawOutput: String
}, { timestamps: true });

const Resultado = mongoose.model('Resultado', ResultadoSchema);

async function check() {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('Connected to DB');
        const last = await Resultado.findOne({ folioOrden: 'VERIF-002' }).sort({ createdAt: -1 });
        if (last) {
            console.log('--- LATEST RESULT ---');
            console.log('Folio:', last.folioOrden);
            console.log('Parsed Results:', JSON.stringify(last.resultados, null, 2));
            console.log('Raw Output:', last.rawOutput);
        } else {
            console.log('Result not found for VERIF-002');
        }
    } catch (err) {
        console.error(err);
    } finally {
        await mongoose.disconnect();
    }
}

check();
