const mongoose = require('mongoose');

async function explore() {
    try {
        await mongoose.connect('mongodb://localhost:27017');
        console.log("Conectado a MongoDB");
        
        const admin = mongoose.connection.db.admin();
        const dbs = await admin.listDatabases();
        
        console.log("DATABASES:");
        dbs.databases.forEach(db => console.log(` - ${db.name}`));
        
    } catch (err) {
        console.error("Error:", err);
    } finally {
        await mongoose.disconnect();
    }
}

explore();
