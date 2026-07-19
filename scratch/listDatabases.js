const { MongoClient } = require('mongodb');

async function listDBs() {
    const uri = "mongodb://localhost:27017";
    const client = new MongoClient(uri);

    try {
        await client.connect();
        console.log("Conectado a MongoDB");
        
        const admin = client.db().admin();
        const dbs = await admin.listDatabases();
        
        console.log("Bases de Datos disponibles:");
        dbs.databases.forEach(db => console.log(` - ${db.name}`));
        
    } catch (e) {
        console.error("Error conectando a MongoDB:", e);
    } finally {
        await client.close();
    }
}

listDBs();
