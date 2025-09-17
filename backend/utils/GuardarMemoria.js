const multer = require('multer');

// Guardar en memoria (útil si vas a subir a MongoDB o S3)
const storage = multer.memoryStorage();
const upload = multer({ storage });

// O guardar en disco
// const storage = multer.diskStorage({
//   destination: (req, file, cb) => cb(null, 'uploads/'),
//   filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
// });

module.exports = upload;