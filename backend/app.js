const express = require('express');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const rutas = require('./routes/Routes');
const cors = require('cors');

require('dotenv').config();

const app = express();

// ✅ Middleware base
app.use(express.json());
app.use(cookieParser());

// ✅ Sesión
app.use(session({
  secret: process.env.JWT_SECRET || 'clave_defensiva',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false, // en dev no usamos HTTPS
    httpOnly: true,
    sameSite: 'lax'
  }
}));

// ✅ CORS defensivo
const allowedOrigins = [
  process.env.FRONTEND_DEVELOPMENT_ORIGIN,
  process.env.FRONTEND_PRODUCTION_ORIGIN
].filter(Boolean);

app.use(cors({
  origin: 'http://localhost:5000',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-requested-by'],
  credentials: true
}));


app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (allowedOrigins.includes(origin)) {
    res.header('Access-Control-Allow-Origin', origin);
    res.header('Access-Control-Allow-Credentials', 'true');
  }
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

app.get('/cors-check', (req, res) => {
  res.json({ mensaje: 'CORS funcionando' });
});
// ✅ Healthcheck
app.get('/health', (req, res) => {
  res.status(200).send('🩺 Backend operativo');
});

// ✅ Rutas bajo /api
app.use('/api', rutas);

module.exports = app;