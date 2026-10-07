const AppError = require('../utils/AppError');

const handleCastErrorDB = (err) => {
  const message = `Inválido ${err.path}: ${err.value}.`;
  return new AppError(message, 400);
};

const handleDuplicateFieldsDB = (err) => {
  let campo = 'registro';
  let valor = '';
  
  if (err.keyValue && Object.keys(err.keyValue).length > 0) {
    campo = Object.keys(err.keyValue)[0];
    valor = err.keyValue[campo];
  } else if (err.errmsg) {
    const match = err.errmsg.match(/(["'])(\\?.)*?\1/);
    if (match) valor = match[0].replace(/['"]/g, '');
  }

  const nombresAmigables = {
    curp: 'CURP',
    rfc: 'RFC',
    email: 'Correo Electrónico',
    cedulaProfesional: 'Cédula Profesional',
    cedulaEspecialidad: 'Cédula de Especialidad',
    nickname: 'Nombre de Usuario',
    folio: 'Folio',
    clienteNumero: 'Número de Cliente',
    telefono: 'Teléfono'
  };

  const campoLegible = nombresAmigables[campo] || campo;
  const message = valor 
    ? `El ${campoLegible} "${valor}" ya se encuentra registrado. Por favor use un valor diferente.`
    : `El campo ${campoLegible} ya cuenta con un registro en la base de datos.`;

  return new AppError(message, 400);
};

const handleValidationErrorDB = (err) => {
  const errors = Object.values(err.errors).map((el) => el.message);
  const message = `Datos de entrada inválidos. ${errors.join('. ')}`;
  return new AppError(message, 400);
};

const handleJWTError = () =>
  new AppError('Token inválido. Por favor inicie sesión de nuevo.', 401);

const handleJWTExpiredError = () =>
  new AppError('Su sesión ha expirado. Por favor inicie sesión de nuevo.', 401);

const sendErrorDev = (err, res) => {
  res.status(err.statusCode).json({
    status: err.status,
    error: err,
    message: err.message,
    stack: err.stack,
  });
};

const sendErrorProd = (err, res) => {
  // Operational, trusted error: send message to client
  if (err.isOperational) {
    res.status(err.statusCode).json({
      status: err.status,
      message: err.message,
    });

    // Programming or other unknown error: don't leak error details
  } else {
    // 1) Log error
    console.error('ERROR 💥', err);

    // 2) Send generic message
    res.status(500).json({
      status: 'error',
      message: 'Algo salió muy mal!',
    });
  }
};

module.exports = (err, req, res, next) => {
  // Asegurar cabeceras CORS en respuestas de error para evitar que el navegador oculte el error real
  const origin = req.headers.origin;
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }

  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  if (process.env.NODE_ENV === 'development') {
    let error = Object.assign(err);
    if (err.name === 'ValidationError') {
      err.statusCode = 400;
      const errors = Object.values(err.errors).map((el) => el.message);
      err.message = `Error de validación: ${errors.join('. ')}`;
    } else if (err.code === 11000) {
      const dupError = handleDuplicateFieldsDB(err);
      err.statusCode = dupError.statusCode;
      err.message = dupError.message;
    }

    console.error('🔥 Error en el Backend [DEV]:', err);
    sendErrorDev(err, res);
  } else if (process.env.NODE_ENV === 'production') {
    let error = Object.assign(err);

    if (error.name === 'CastError') error = handleCastErrorDB(error);
    if (error.code === 11000) error = handleDuplicateFieldsDB(error);
    if (error.name === 'ValidationError') error = handleValidationErrorDB(error);
    if (error.name === 'JsonWebTokenError') error = handleJWTError();
    if (error.name === 'TokenExpiredError') error = handleJWTExpiredError();

    sendErrorProd(error, res);
  }
};
