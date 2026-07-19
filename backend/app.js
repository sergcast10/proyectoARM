const express = require('express');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const rutas = require('./routes/Routes');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const hpp = require('hpp');
const AppError = require('./utils/AppError');
const globalErrorHandler = require('./middleware/errorMiddleware');

// La configuración de dotenv se maneja en server.js para mayor control del entorno

const app = express();

// ✅ 1. CORS ROBÚSTO (Debe ir al principio para manejar preflights)
const allowedOrigins = [
  'http://localhost:5173', // Vite default en dev
  'http://localhost:5000', // Preview/Build local
  process.env.FRONTEND_PRODUCTION_ORIGIN
].filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1 || process.env.NODE_ENV !== 'production') {
      callback(null, true);
    } else {
      callback(new Error('No permitido por CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Requested-By'],
  credentials: true
}));

// ✅ 2. SEGURIDAD BÁSICA Y COMPRESIÓN
app.use(helmet());
app.use(compression());
app.use(hpp());
app.disable('x-powered-by');

// ✅ 3. PARSEO DE BODY (Limitado)
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// ✅ 4. RATE LIMITING (Después de CORS para evitar errores opacos)
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 200, // Aumentado para evitar falsos positivos en navegación rápida
  message: 'Demasiadas peticiones desde esta IP, intente de nuevo más tarde',
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 30 * 60 * 1000,
  max: 15, // Un poco más laxo para evitar bloqueos accidentales
  message: 'Demasiados intentos de acceso, intente de nuevo en 30 minutos',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api', globalLimiter);
app.use('/api/login', authLimiter);

// ✅ 5. SESIÓN SEGURA
app.use(session({
  secret: process.env.SESSION_SECRET || 'clave_secreta_pro_backend',
  resave: false,
  saveUninitialized: false,
  name: 'ls_session',
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000
  }
}));

// ✅ 6. RUTAS
app.use('/api', rutas);

// ✅ Manejo de rutas no encontradas (404)
app.use((req, res, next) => {
  next(new AppError(`No se pudo encontrar ${req.originalUrl} en este servidor!`, 404));
});

// ✅ Global Error Handling Middleware
app.use(globalErrorHandler);

module.exports = app;