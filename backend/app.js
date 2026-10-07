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
app.set('trust proxy', 1);

// ✅ 1. CORS ROBUSTO (Manejo integral de peticiones y preflights)
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5000',
  'http://localhost:5200',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5000',
  'http://127.0.0.1:5200',
  'http://clinica.local:5200',
  'http://hispro.local:5200',
  process.env.FRONTEND_PRODUCTION_ORIGIN,
  process.env.FRONTEND_URL
].filter(Boolean);

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    
    // Permitir cualquier localhost, 127.0.0.1, IPs de red local, dominios .local y túneles Cloudflare (trycloudflare.com)
    const esPermitido = /^https?:\/\/(localhost|127\.0\.0\.1|([a-zA-Z0-9-]+\.)*local|([a-zA-Z0-9-]+\.)*trycloudflare\.com|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2[0-9]|3[0-1])\.\d+\.\d+)(:\d+)?$/.test(origin);

    if (
      esPermitido || 
      allowedOrigins.includes(origin) || 
      process.env.NODE_ENV !== 'production'
    ) {
      return callback(null, true);
    }
    
    // Denegar pacíficamente sin lanzar excepción no controlada
    callback(null, false);
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  credentials: true
};

app.use(cors(corsOptions));

// ✅ 2. SEGURIDAD BÁSICA Y COMPRESIÓN
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      frameAncestors: [
        "'self'",
        "http://localhost:*",
        "http://127.0.0.1:*",
        "http://*.local:*",
        "https://*.trycloudflare.com"
      ],
      imgSrc: ["'self'", "data:", "blob:", "*"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      connectSrc: ["'self'", "*"]
    }
  },
  crossOriginResourcePolicy: { policy: "cross-origin" },
  crossOriginEmbedderPolicy: false
}));
app.use(compression());
app.use(hpp());
app.disable('x-powered-by');

// ✅ 3. PARSEO DE BODY (Soporte para audios Base64, PDFs e imágenes)
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));
app.use(cookieParser());

// 🧹 Limpieza de cookies de sesión obsoletas para prevenir cabeceras infladas (error 431)
app.use((req, res, next) => {
  if (req.cookies && req.cookies['connect.sid']) {
    res.clearCookie('connect.sid', { path: '/' });
    res.clearCookie('connect.sid', { path: '/', domain: 'localhost' });
  }
  next();
});

// ✅ 4. RATE LIMITING (Soporte flexible para dev/prod)
const isDev = process.env.NODE_ENV !== 'production';

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: isDev ? 5000 : 500,
  message: { error: 'Demasiadas peticiones desde esta IP, intente de nuevo más tarde' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => isDev || req.method === 'OPTIONS'
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 1000 : 30,
  message: { error: 'Demasiados intentos de acceso, intente de nuevo en 15 minutos' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => isDev || req.method === 'OPTIONS'
});

app.use('/api', globalLimiter);
app.use('/api/login', authLimiter);

// ✅ 5. ARQUITECTURA STATELESS (JWT via Headers sin cookies de sesión que hinchen cabeceras)
// app.use(session) removido: la autenticación es 100% token Bearer en cabecera Authorization

// ✅ 6. RUTAS
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    name: 'LabSysPro API Server',
    version: '2.5.0',
    timestamp: new Date().toISOString(),
    endpoints: '/api'
  });
});

app.get('/favicon.ico', (req, res) => res.status(204).end());

app.use('/api', rutas);

// ✅ Manejo de rutas no encontradas (404)
app.use((req, res, next) => {
  next(new AppError(`No se pudo encontrar ${req.originalUrl} en este servidor!`, 404));
});

// ✅ Global Error Handling Middleware
app.use(globalErrorHandler);

module.exports = app;