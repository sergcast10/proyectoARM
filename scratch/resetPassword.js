const mongoose = require('mongoose');
const argon2 = require('argon2');

async function resetPassword() {
    try {
        await mongoose.connect('mongodb://localhost:27017/dashboardDB');
        console.log("Conectado a dashboardDB");
        
        const hash = await argon2.hash('Admin2026!');
        
        // El modelo se llama 'usuario' (según models/usuario.js)
        const db = mongoose.connection.db;
        const result = await db.collection('usuarios').updateOne(
            { nickname: 'admin' },
            { $set: { password: hash } }
        );
        
        if (result.modifiedCount > 0) {
            console.log("✅ Contraseña de 'admin' restablecida a: Admin2026!");
        } else {
            console.log("❌ No se encontró el usuario 'admin' o la contraseña ya era esa.");
        }
        
    } catch (err) {
        console.error("Error:", err);
    } finally {
        await mongoose.disconnect();
    }
}

resetPassword();
