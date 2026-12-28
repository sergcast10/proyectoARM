const { MongoClient } = require('../backend/node_modules/mongodb');

async function syncMongo() {
  console.log('🔄 Conectando a MongoDB Local (127.0.0.1) y MongoDB Docker ([::1])...');

  const sourceClient = new MongoClient('mongodb://127.0.0.1:27017');
  const destClient = new MongoClient('mongodb://[::1]:27017');

  try {
    await sourceClient.connect();
    console.log('✅ Conectado a MongoDB Local (Origen)');

    await destClient.connect();
    console.log('✅ Conectado a MongoDB Docker (Destino)');

    const sourceDb = sourceClient.db('dashboardDB');
    const destDb = destClient.db('dashboardDB');

    const collections = await sourceDb.listCollections().toArray();
    console.log(`\n📦 Encontradas ${collections.length} colecciones para sincronizar:\n`);

    for (const colInfo of collections) {
      const name = colInfo.name;
      if (name.startsWith('system.')) continue;

      const countSource = await sourceDb.collection(name).countDocuments();
      if (countSource === 0) continue;

      const docs = await sourceDb.collection(name).find({}).toArray();

      // Dropear colección e índices en destino para evitar conflictos de esquemas previos
      await destDb.collection(name).drop().catch(() => {});
      
      if (docs.length > 0) {
        await destDb.collection(name).insertMany(docs, { ordered: false }).catch(err => {
          console.warn(`   ⚠️ Advertencia en '${name}':`, err.message);
        });
      }

      // Replicar índices de origen
      try {
        const indexes = await sourceDb.collection(name).indexes();
        for (const idx of indexes) {
          if (idx.name === '_id_') continue;
          const { key, name: idxName, ...options } = idx;
          await destDb.collection(name).createIndex(key, { ...options, name: idxName }).catch(() => {});
        }
      } catch (e) {}

      const countDest = await destDb.collection(name).countDocuments();
      console.log(`   ✔️  Colección '${name}': ${countDest} documentos migrados con éxito.`);
    }

    console.log('\n🎉 ¡SINCRONIZACIÓN DE BASE DE DATOS A DOCKER COMPLETADA EXITOSAMENTE!');

    // Comprobación final
    const pacientesEnDocker = await destDb.collection('pacientes').countDocuments();
    const medicosEnDocker = await destDb.collection('medicos').countDocuments();
    const usuariosEnDocker = await destDb.collection('usuarios').countDocuments();
    const facturasEnDocker = await destDb.collection('facturas').countDocuments();
    console.log(`📊 Pacientes en Docker: ${pacientesEnDocker}`);
    console.log(`📊 Médicos en Docker:   ${medicosEnDocker}`);
    console.log(`📊 Usuarios en Docker:  ${usuariosEnDocker}`);
    console.log(`📊 Facturas en Docker:  ${facturasEnDocker}`);

  } catch (err) {
    console.error('❌ Error durante la sincronización:', err);
  } finally {
    await sourceClient.close();
    await destClient.close();
  }
}

syncMongo();
