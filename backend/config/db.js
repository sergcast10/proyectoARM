const mongoose = require('mongoose');

const connectDB = async (uri) => {
  if (!uri) {
    console.error('❌ ERROR: MONGO_URI no definido');
    process.exit(1);
  }

  console.log(`🔌 Conectando a MongoDB: ${uri.replace(/:[^:]*@/, ':****@')}`);

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });

    console.log('✅ MongoDB conectado exitosamente');
    console.log(`📊 Base de datos: ${conn.connection.db.databaseName}`);
    return conn;
  } catch (error) {
    console.error('\n❌ ERROR al conectar a MongoDB:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
