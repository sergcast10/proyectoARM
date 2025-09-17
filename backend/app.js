// app.js
const express = require('express');
const cors = require('cors');
const rutas = require('./routes/Routes');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const app = express();
app.use(express.json());
app.use(cookieParser());

// ✅ Configura el middleware de sesión
app.use(session({
  secret: 'tu_clave_secreta',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false, // true si usas HTTPS
    httpOnly: true,
    sameSite: 'lax'
  }
}));

// ✅ Ahora tus rutas pueden usar req.session
 
// ✅ Aplica CORS correctamente
app.use(cors());
// ✅ Configura el middleware de CORS antes de las rutas
app.use(cookieParser());
//
app.use(express.json());
app.use('/api', rutas);

 
module.exports = app;