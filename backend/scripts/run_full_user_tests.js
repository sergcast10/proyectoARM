const http = require('http');
require('../config/env');
const { desencriptarSecreto } = require('../utils/twoFactorService');
const { generateSync } = require('otplib');
const mongoose = require('mongoose');

// Helper para peticiones HTTP
async function apiCall(endpoint, method = 'GET', body = null, token = null, extraHeaders = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(endpoint, 'http://localhost:3000');
    const headers = { ...extraHeaders };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (body) headers['Content-Type'] = 'application/json';

    const req = http.request(url, { method, headers }, (res) => {
      let raw = '';
      res.on('data', chunk => raw += chunk);
      res.on('end', () => {
        let parsed = raw;
        try { parsed = JSON.parse(raw); } catch (e) {}
        resolve({ status: res.statusCode, headers: res.headers, data: parsed });
      });
    });

    req.on('error', reject);
    if (body) req.write(typeof body === 'string' ? body : JSON.stringify(body));
    req.end();
  });
}

// Registro de resultados
const results = [];
function report(section, action, success, detail, data = null) {
  const symbol = success ? '✅' : '❌';
  console.log(`${symbol} [${section}] ${action}: ${detail}`);
  results.push({ section, action, success, detail, data });
}

async function waitForServer(maxAttempts = 15, delayMs = 1000) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const res = await apiCall('/');
      if (res.status === 200) return true;
    } catch (e) {}
    await new Promise(r => setTimeout(r, delayMs));
  }
  return false;
}

async function run() {
  console.log('='.repeat(70));
  console.log('🧪 INICIANDO BATERÍA DE PRUEBAS INTEGRALES DE USUARIO EN LA API');
  console.log('='.repeat(70));

  const isReady = await waitForServer();
  if (!isReady) {
    console.error('❌ El servidor no respondió a tiempo.');
    process.exit(1);
  }

  // =========================================================================
  // 0. AUTENTICACIÓN COMO USUARIO ADMINISTRADOR
  // =========================================================================
  console.log('\n--- 0. AUTENTICACIÓN ---');
  let token = null;
  try {
    const loginStep1 = await apiCall('/api/login', 'POST', {
      nickname: 'admin',
      password: 'Admin1234!'
    });

    if (loginStep1.status === 200 && loginStep1.data.tempToken) {
      await mongoose.connect(process.env.MONGO_URI);
      const u = await mongoose.connection.db.collection('usuarios').findOne({ nickname: 'admin' });
      const secret = desencriptarSecreto(u.twoFactorSecret);
      const totp = generateSync({ secret });
      await mongoose.disconnect();

      const loginStep2 = await apiCall('/api/login-2fa', 'POST', {
        tempToken: loginStep1.data.tempToken,
        token2FA: totp
      });

      if (loginStep2.status === 200 && loginStep2.data.token) {
        token = loginStep2.data.token;
        report('Autenticación', 'Login 2FA', true, 'Usuario admin autenticado y token JWT obtenido');
      } else {
        report('Autenticación', 'Login 2FA', false, `Fallo en paso 2: ${JSON.stringify(loginStep2.data)}`);
      }
    } else {
      report('Autenticación', 'Login Paso 1', false, `Fallo en credenciales: ${JSON.stringify(loginStep1.data)}`);
    }
  } catch (err) {
    console.error('Error completo auth:', err);
    report('Autenticación', 'Login', false, `Excepción: ${err.message}`);
  }

  if (!token) {
    console.error('⛔ No se pudo autenticar. Abortando pruebas.');
    process.exit(1);
  }

  // =========================================================================
  // 1. SECCIÓN: PACIENTES
  // =========================================================================
  console.log('\n--- 1. PACIENTES ---');
  let pacienteId = null;
  try {
    // A. Crear Paciente
    const testPaciente = {
      nombre: 'Carlos',
      apellidoPaterno: 'Mendoza',
      apellidoMaterno: 'Ramírez',
      curp: 'MERC850101HDFRMN01',
      genero: 'Masculino',
      fechaNacimiento: '1985-05-12',
      telefono: '5512345678',
      email: 'carlos.mendoza.test@example.com',
      direccion: 'Av. Insurgentes Sur 1234',
      municipio: 'Benito Juárez',
      entidadFederativa: 'Ciudad de México',
      tipoSangre: 'O+',
      alergias: 'Penicilina',
      comentarios: 'Paciente para pruebas automatizadas'
    };

    const resCrearP = await apiCall('/api/pacientes', 'POST', testPaciente, token);
    if (resCrearP.status === 201 || (resCrearP.status === 200 && resCrearP.data._id)) {
      pacienteId = resCrearP.data._id;
      report('Pacientes', 'Crear Paciente', true, `Creado con ID: ${pacienteId}`);
    } else {
      report('Pacientes', 'Crear Paciente', false, `Status ${resCrearP.status}: ${JSON.stringify(resCrearP.data)}`);
    }

    // B. Obtener Paciente por ID
    if (pacienteId) {
      const resGetP = await apiCall(`/api/pacientes/${pacienteId}`, 'GET', null, token);
      if (resGetP.status === 200 && resGetP.data.nombre === 'Carlos') {
        report('Pacientes', 'Consultar Paciente', true, 'Paciente verificado correctamente');
      } else {
        report('Pacientes', 'Consultar Paciente', false, `Status ${resGetP.status}: ${JSON.stringify(resGetP.data)}`);
      }

      // C. Actualizar Paciente
      const resPutP = await apiCall(`/api/pacientes/${pacienteId}`, 'PUT', {
        nombre: 'Carlos Alberto',
        apellidoPaterno: 'Mendoza',
        alergias: 'Penicilina y Sulfas'
      }, token);
      if (resPutP.status === 200) {
        report('Pacientes', 'Actualizar Paciente', true, 'Datos actualizados con éxito');
      } else {
        report('Pacientes', 'Actualizar Paciente', false, `Status ${resPutP.status}: ${JSON.stringify(resPutP.data)}`);
      }
    }

    // D. Listar Pacientes
    const resListP = await apiCall('/api/pacientes?campo=nombre&valor=Carlos', 'GET', null, token);
    if (resListP.status === 200 && Array.isArray(resListP.data.pacientes || resListP.data)) {
      report('Pacientes', 'Listar con Filtro', true, `Búsqueda exitosa`);
    } else {
      report('Pacientes', 'Listar con Filtro', false, `Status ${resListP.status}: ${JSON.stringify(resListP.data)}`);
    }
  } catch (err) {
    report('Pacientes', 'Flujo Paciente', false, `Error: ${err.message}`);
  }

  // =========================================================================
  // 2. SECCIÓN: MÉDICOS
  // =========================================================================
  console.log('\n--- 2. MÉDICOS ---');
  let medicoId = null;
  try {
    const testMedico = {
      nombre: 'Roberto',
      apellidoPaterno: 'Gómez',
      apellidoMaterno: 'Bolaños',
      especialidad: 'Medicina General',
      cedulaProfesional: '12345678',
      telefono: '5598765432',
      email: 'dr.roberto.test@hospital.com',
      porcentajeComision: 15
    };

    // A. Crear Médico
    const resCrearM = await apiCall('/api/medicos', 'POST', testMedico, token);
    if (resCrearM.status === 201 || (resCrearM.status === 200 && resCrearM.data._id)) {
      medicoId = resCrearM.data._id;
      report('Médicos', 'Crear Médico', true, `Médico registrado con ID: ${medicoId}`);
    } else {
      report('Médicos', 'Crear Médico', false, `Status ${resCrearM.status}: ${JSON.stringify(resCrearM.data)}`);
    }

    // B. Listar Médicos
    const resListM = await apiCall('/api/medicos', 'GET', null, token);
    if (resListM.status === 200 && Array.isArray(resListM.data)) {
      report('Médicos', 'Listar Médicos', true, `Obtenidos ${resListM.data.length} médicos`);
    } else {
      report('Médicos', 'Listar Médicos', false, `Status ${resListM.status}: ${JSON.stringify(resListM.data)}`);
    }

    // C. Actualizar Médico
    if (medicoId) {
      const resPutM = await apiCall(`/api/medicos/${medicoId}`, 'PUT', {
        nombre: 'Roberto',
        apellidoPaterno: 'Gómez',
        especialidad: 'Medicina Interna',
        porcentajeComision: 20
      }, token);
      if (resPutM.status === 200) {
        report('Médicos', 'Actualizar Médico', true, 'Médico modificado exitosamente');
      } else {
        report('Médicos', 'Actualizar Médico', false, `Status ${resPutM.status}: ${JSON.stringify(resPutM.data)}`);
      }
    }
  } catch (err) {
    report('Médicos', 'Flujo Médico', false, `Error: ${err.message}`);
  }

  // =========================================================================
  // 3. SECCIÓN: CITAS
  // =========================================================================
  console.log('\n--- 3. CITAS ---');
  let citaId = null;
  try {
    if (pacienteId && medicoId) {
      const manana = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      const testCita = {
        paciente: String(pacienteId),
        medico: String(medicoId),
        fechaHora: manana,
        motivoVisita: 'Revisión periódica y chequeo general',
        observaciones: 'Paciente en ayunas'
      };

      // A. Crear Cita
      const resCrearC = await apiCall('/api/citas', 'POST', testCita, token);
      const citaData = resCrearC.data.data || resCrearC.data.cita || resCrearC.data;
      if (resCrearC.status === 201 && citaData && citaData._id) {
        citaId = citaData._id;
        report('Citas', 'Crear Cita', true, `Cita agendada con ID: ${citaId}`);
      } else {
        report('Citas', 'Crear Cita', false, `Status ${resCrearC.status}: ${JSON.stringify(resCrearC.data)}`);
      }

      // B. Cambiar Estado Cita
      if (citaId) {
        const resEstadoC = await apiCall(`/api/citas/${citaId}/estado`, 'PUT', {
          estado: 'confirmada',
          observaciones: 'Confirmada por llamada'
        }, token);
        if (resEstadoC.status === 200) {
          report('Citas', 'Cambiar Estado', true, 'Estado actualizado a confirmada');
        } else {
          report('Citas', 'Cambiar Estado', false, `Status ${resEstadoC.status}: ${JSON.stringify(resEstadoC.data)}`);
        }
      }

      // C. Listar Citas
      const resListC = await apiCall('/api/citas', 'GET', null, token);
      if (resListC.status === 200) {
        report('Citas', 'Listar Citas', true, 'Lista de citas consultada con éxito');
      } else {
        report('Citas', 'Listar Citas', false, `Status ${resListC.status}: ${JSON.stringify(resListC.data)}`);
      }
    } else {
      report('Citas', 'Crear Cita', false, 'Saltado por falta de paciente o médico');
    }
  } catch (err) {
    report('Citas', 'Flujo Citas', false, `Error: ${err.message}`);
  }

  // =========================================================================
  // 4. SECCIÓN: TURNOS Y TICKETS
  // =========================================================================
  console.log('\n--- 4. TURNOS ---');
  let turnoId = null;
  let numeroTurno = null;
  try {
    const testTurno = {
      nombrePaciente: 'Carlos Mendoza',
      paciente: pacienteId ? String(pacienteId) : undefined,
      medico: medicoId ? String(medicoId) : undefined,
      servicio: 'Consulta General',
      prioridad: 'normal',
      consultorio: 'Consultorio 2',
      motivo: 'Fiebre y dolor de cabeza'
    };

    // A. Crear Turno
    const resCrearT = await apiCall('/api/turnos', 'POST', testTurno, token);
    const turnoData = resCrearT.data.data || resCrearT.data.turno || resCrearT.data;
    if (resCrearT.status === 201 && turnoData && turnoData._id) {
      turnoId = turnoData._id;
      numeroTurno = turnoData.numero;
      report('Turnos', 'Crear Turno', true, `Turno generado #${numeroTurno} (ID: ${turnoId})`);
    } else {
      report('Turnos', 'Crear Turno', false, `Status ${resCrearT.status}: ${JSON.stringify(resCrearT.data)}`);
    }

    // B. Consultar Turno Público (Ticket Digital sin token)
    if (numeroTurno) {
      const resPubT = await apiCall(`/api/turnos/publico/${numeroTurno}`, 'GET');
      if (resPubT.status === 200 && (resPubT.data.success || resPubT.data.status === 'success')) {
        report('Turnos', 'Consulta Pública Ticket', true, `Ticket verificado públicamente`);
      } else {
        report('Turnos', 'Consulta Pública Ticket', false, `Status ${resPubT.status}: ${JSON.stringify(resPubT.data)}`);
      }
    }

    // C. Cambiar Estado Turno
    if (turnoId) {
      const resEstT = await apiCall(`/api/turnos/${turnoId}/estado`, 'PUT', {
        estado: 'llamando',
        consultorio: 'Consultorio 2'
      }, token);
      if (resEstT.status === 200) {
        report('Turnos', 'Cambiar Estado', true, 'Turno cambiado a llamando');
      } else {
        report('Turnos', 'Cambiar Estado', false, `Status ${resEstT.status}: ${JSON.stringify(resEstT.data)}`);
      }
    }

    // D. Resumen de Turnos
    const resResumenT = await apiCall('/api/turnos/resumen', 'GET', null, token);
    if (resResumenT.status === 200) {
      report('Turnos', 'Resumen de Turnos', true, 'Resumen obtenido exitosamente');
    } else {
      report('Turnos', 'Resumen de Turnos', false, `Status ${resResumenT.status}: ${JSON.stringify(resResumenT.data)}`);
    }

    // E. 🔒 SEGURIDAD DE KIOSCO / TABLETAS AUTORIZADAS
    console.log('\n--- 4.1 SEGURIDAD DE KIOSCO Y TABLETAS ---');
    // 1. Intento de emisión anónima sin token (debe ser bloqueado con 403)
    const resBloqueoAnonimo = await apiCall('/api/turnos', 'POST', {
      nombrePaciente: 'Intruso No Autorizado',
      servicio: 'Consulta General'
    });
    report('Seguridad Kiosco', 'Bloqueo Intruso sin Token', resBloqueoAnonimo.status === 403, 'Rechazo correcto 403 Forbidden a dispositivo no registrado');

    // 2. Activación con PIN erróneo (debe ser rechazado con 401)
    const resPinInvalido = await apiCall('/api/turnos/kiosco/activar', 'POST', {
      pin: '9999',
      nombre: 'Tableta Falsa'
    });
    report('Seguridad Kiosco', 'Rechazo PIN Incorrecto', resPinInvalido.status === 401, 'Rechazo correcto 401 Unauthorized con PIN inválido');

    // 3. Activación con PIN correcto (1234)
    let testKioscoToken = null;
    let testKioscoId = null;
    const resActivarKiosco = await apiCall('/api/turnos/kiosco/activar', 'POST', {
      pin: '1234',
      nombre: 'Tableta Sala de Espera Automatizada'
    });
    if (resActivarKiosco.status === 200 && resActivarKiosco.data?.data?.token) {
      testKioscoToken = resActivarKiosco.data.data.token;
      testKioscoId = resActivarKiosco.data.data.id;
      report('Seguridad Kiosco', 'Activación con PIN Correcto', true, `Tableta registrada y token emitido (${resActivarKiosco.data.data.nombre})`);
    } else {
      report('Seguridad Kiosco', 'Activación con PIN Correcto', false, `Status ${resActivarKiosco.status}: ${JSON.stringify(resActivarKiosco.data)}`);
    }

    // 4. Verificación de tableta registrada usando su token
    if (testKioscoToken) {
      const resVerif = await apiCall('/api/turnos/kiosco/verificar', 'GET', null, null, {
        'X-Kiosco-Token': testKioscoToken
      });
      report('Seguridad Kiosco', 'Verificación Dispositivo Activo', resVerif.status === 200 && resVerif.data?.autorizado === true, 'Dispositivo verificado y autorizado');

      // 5. Emisión de ticket autoservicio desde tableta registrada (sin usuario logueado)
      const resTurnoKiosco = await apiCall('/api/turnos', 'POST', {
        nombrePaciente: 'Paciente Autoservicio Kiosco',
        servicio: 'Laboratorio'
      }, null, { 'X-Kiosco-Token': testKioscoToken });

      const kioscoTurnoData = resTurnoKiosco.data?.data;
      if (resTurnoKiosco.status === 201 && kioscoTurnoData?._id) {
        report('Seguridad Kiosco', 'Emisión Ticket desde Tableta', true, `Ticket #${kioscoTurnoData.numero} generado exitosamente desde tableta`);
      } else {
        report('Seguridad Kiosco', 'Emisión Ticket desde Tableta', false, `Status ${resTurnoKiosco.status}: ${JSON.stringify(resTurnoKiosco.data)}`);
      }

      // 6. Revocación de tableta registrada (desde consola admin)
      if (testKioscoId) {
        const resRevocar = await apiCall(`/api/turnos/kiosco/dispositivos/${testKioscoId}`, 'DELETE', null, token);
        report('Seguridad Kiosco', 'Revocación de Tableta', resRevocar.status === 200, 'Tableta revocada exitosamente');

        // 7. Verificación posterior a la revocación (debe responder no autorizado)
        const resVerifRevocada = await apiCall('/api/turnos/kiosco/verificar', 'GET', null, null, {
          'X-Kiosco-Token': testKioscoToken
        });
        report('Seguridad Kiosco', 'Bloqueo Tableta Revocada', resVerifRevocada.data?.autorizado === false, 'Tableta revocada bloqueada correctamente');
      }
    }
  } catch (err) {
    report('Turnos', 'Flujo Turnos', false, `Error: ${err.message}`);
  }

  // =========================================================================
  // 5. SECCIÓN: CLIENTES / EMPRESAS
  // =========================================================================
  console.log('\n--- 5. CLIENTES ---');
  let clienteId = null;
  try {
    const testCliente = {
      nombre: 'Laboratorios Biomédicos del Norte SA',
      email: 'contacto@biomedicosnorte.com',
      telefono: '8112345678',
      calle: 'Av. Constitución 500',
      codigoPostal: '64000',
      tipoPago: 'Transferencia',
      rfc: 'LBN200101ABC',
      metodoEnvio: 'correo'
    };

    // A. Crear Cliente
    const resCrearCl = await apiCall('/api/clientes', 'POST', testCliente, token);
    if (resCrearCl.status === 201 || (resCrearCl.status === 200 && resCrearCl.data._id)) {
      clienteId = resCrearCl.data._id;
      report('Clientes', 'Crear Cliente', true, `Cliente registrado con ID: ${clienteId}`);
    } else {
      report('Clientes', 'Crear Cliente', false, `Status ${resCrearCl.status}: ${JSON.stringify(resCrearCl.data)}`);
    }

    // B. Listar Clientes
    const resListCl = await apiCall('/api/clientes', 'GET', null, token);
    if (resListCl.status === 200 && Array.isArray(resListCl.data)) {
      report('Clientes', 'Listar Clientes', true, `Obtenidos ${resListCl.data.length} clientes`);
    } else {
      report('Clientes', 'Listar Clientes', false, `Status ${resListCl.status}: ${JSON.stringify(resListCl.data)}`);
    }

    // C. Actualizar Cliente
    if (clienteId) {
      const resPutCl = await apiCall(`/api/clientes/${clienteId}`, 'PUT', {
        ...testCliente,
        nombre: 'Laboratorios Biomédicos del Norte S.A. de C.V.',
        telefono: '8187654321'
      }, token);
      if (resPutCl.status === 200) {
        report('Clientes', 'Actualizar Cliente', true, 'Cliente modificado con éxito');
      } else {
        report('Clientes', 'Actualizar Cliente', false, `Status ${resPutCl.status}: ${JSON.stringify(resPutCl.data)}`);
      }
    }
  } catch (err) {
    report('Clientes', 'Flujo Clientes', false, `Error: ${err.message}`);
  }

  // =========================================================================
  // 6. SECCIÓN: FÁRMACOS Y FARMACIA
  // =========================================================================
  console.log('\n--- 6. FÁRMACOS ---');
  let farmacoId = null;
  try {
    const testFarmaco = {
      nombreComercial: 'Amoxicilina Test 500mg',
      nombreGenerico: 'Amoxicilina',
      presentacion: 'Caja con 12 cápsulas',
      categoria: 'antibioticos',
      fraccionControl: 'antibiotico',
      precioCosto: 45.0,
      precioVenta: 95.0,
      stockActual: 0,
      stockMinimo: 10,
      puntoReorden: 20,
      enFarmacia: true
    };

    // A. Crear Fármaco
    const resCrearF = await apiCall('/api/farmacos', 'POST', testFarmaco, token);
    const farmacoData = resCrearF.data.data || resCrearF.data.farmaco || resCrearF.data;
    if (resCrearF.status === 201 && farmacoData && farmacoData._id) {
      farmacoId = farmacoData._id;
      report('Fármacos', 'Crear Fármaco', true, `Fármaco registrado con ID: ${farmacoId}`);
    } else {
      report('Fármacos', 'Crear Fármaco', false, `Status ${resCrearF.status}: ${JSON.stringify(resCrearF.data)}`);
    }

    // B. Registrar Lote
    if (farmacoId) {
      const caducidad = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
      const resLote = await apiCall(`/api/farmacos/${farmacoId}/lotes`, 'POST', {
        numeroLote: 'LOT-2026-X1',
        fechaCaducidad: caducidad,
        cantidad: 50,
        precioCompra: 45.0
      }, token);
      if (resLote.status === 200 || resLote.status === 201) {
        report('Fármacos', 'Registrar Lote', true, 'Lote agregado (+50 stock)');
      } else {
        report('Fármacos', 'Registrar Lote', false, `Status ${resLote.status}: ${JSON.stringify(resLote.data)}`);
      }

      // C. Ajuste de Stock
      const resAjuste = await apiCall(`/api/farmacos/${farmacoId}/ajuste-stock`, 'POST', {
        tipoMovimiento: 'entrada',
        cantidad: 10,
        motivo: 'Inventario inicial de prueba'
      }, token);
      if (resAjuste.status === 200) {
        report('Fármacos', 'Ajuste de Stock', true, 'Ajuste de stock registrado');
      } else {
        report('Fármacos', 'Ajuste de Stock', false, `Status ${resAjuste.status}: ${JSON.stringify(resAjuste.data)}`);
      }

      // D. Consultar Kardex
      const resKardex = await apiCall(`/api/farmacos/${farmacoId}/kardex`, 'GET', null, token);
      if (resKardex.status === 200) {
        report('Fármacos', 'Consultar Kardex', true, 'Movimientos de kardex verificados');
      } else {
        report('Fármacos', 'Consultar Kardex', false, `Status ${resKardex.status}: ${JSON.stringify(resKardex.data)}`);
      }
    }

    // E. Listar Fármacos
    const resListF = await apiCall('/api/farmacos', 'GET', null, token);
    if (resListF.status === 200) {
      report('Fármacos', 'Listar Fármacos', true, 'Catálogo de fármacos listado');
    } else {
      report('Fármacos', 'Listar Fármacos', false, `Status ${resListF.status}: ${JSON.stringify(resListF.data)}`);
    }
  } catch (err) {
    report('Fármacos', 'Flujo Fármacos', false, `Error: ${err.message}`);
  }

  // =========================================================================
  // 7. SECCIÓN: ESTUDIOS CLÍNICOS (LABORATORIO)
  // =========================================================================
  console.log('\n--- 7. ESTUDIOS CLÍNICOS ---');
  let estudioId = null;
  try {
    const testEstudio = {
      codigoEstudio: 'BH-001-TEST',
      nombreAnalisis: 'Biometría Hemática Completa Automatizada',
      pacienteNombre: 'Carlos Mendoza Ramírez',
      pacienteId: pacienteId,
      precio: 250.0,
      iva: 0.0
    };

    // A. Crear Estudio
    const resCrearE = await apiCall('/api/estudios-clinicos', 'POST', testEstudio, token);
    if (resCrearE.status === 201 || (resCrearE.status === 200 && resCrearE.data._id)) {
      estudioId = resCrearE.data._id;
      report('Estudios Clínicos', 'Crear Estudio', true, `Estudio creado con ID: ${estudioId}`);
    } else {
      report('Estudios Clínicos', 'Crear Estudio', false, `Status ${resCrearE.status}: ${JSON.stringify(resCrearE.data)}`);
    }

    // B. Listar Estudios
    const resListE = await apiCall('/api/estudios-clinicos', 'GET', null, token);
    if (resListE.status === 200 && Array.isArray(resListE.data)) {
      report('Estudios Clínicos', 'Listar Estudios', true, `Obtenidos ${resListE.data.length} estudios`);
    } else {
      report('Estudios Clínicos', 'Listar Estudios', false, `Status ${resListE.status}: ${JSON.stringify(resListE.data)}`);
    }

    // C. Actualizar Estudio
    if (estudioId) {
      const resPutE = await apiCall(`/api/estudios-clinicos/${estudioId}`, 'PUT', {
        codigoEstudio: 'BH-001-TEST',
        nombreAnalisis: 'Biometría Hemática Completa Automatizada 5DIFF',
        pacienteNombre: 'Carlos Mendoza Ramírez',
        pacienteId: pacienteId,
        precio: 280.0,
        iva: 0.0
      }, token);
      if (resPutE.status === 200) {
        report('Estudios Clínicos', 'Actualizar Estudio', true, 'Estudio clínico modificado exitosamente');
      } else {
        report('Estudios Clínicos', 'Actualizar Estudio', false, `Status ${resPutE.status}: ${JSON.stringify(resPutE.data)}`);
      }
    }
  } catch (err) {
    report('Estudios Clínicos', 'Flujo Estudios', false, `Error: ${err.message}`);
  }

  // =========================================================================
  // 8. SECCIÓN: RECETAS MÉDICAS
  // =========================================================================
  console.log('\n--- 8. RECETAS MÉDICAS ---');
  let recetaId = null;
  try {
    if (pacienteId && medicoId) {
      const testReceta = {
        paciente: String(pacienteId),
        medico: String(medicoId),
        diagnostico: 'Faringoamigdalitis aguda bacteriana',
        medicamentos: [
          {
            nombre: 'Amoxicilina Test 500mg',
            dosis: '1 cápsula cada 8 horas',
            frecuencia: 'Cada 8 horas',
            duracion: '7 días',
            indicaciones: 'Tomar con alimentos'
          }
        ]
      };

      // A. Crear Receta
      const resCrearR = await apiCall('/api/recetas', 'POST', testReceta, token);
      const recetaData = resCrearR.data.data || resCrearR.data.receta || resCrearR.data;
      if (resCrearR.status === 201 && recetaData && recetaData._id) {
        recetaId = recetaData._id;
        report('Recetas', 'Crear Receta', true, `Receta emitida con ID: ${recetaId}`);
      } else {
        report('Recetas', 'Crear Receta', false, `Status ${resCrearR.status}: ${JSON.stringify(resCrearR.data)}`);
      }

      // B. Exportar FHIR
      if (recetaId) {
        const resFhir = await apiCall(`/api/recetas/${recetaId}/fhir`, 'GET', null, token);
        const fhirData = resFhir.data.data || resFhir.data;
        if (resFhir.status === 200 && (fhirData.resourceType === 'Bundle' || fhirData.resourceType === 'MedicationRequest')) {
          report('Recetas', 'Exportar FHIR R4', true, 'Receta interoperable FHIR generada exitosamente');
        } else {
          report('Recetas', 'Exportar FHIR R4', false, `Status ${resFhir.status}: ${JSON.stringify(resFhir.data)}`);
        }
      }

      // C. Listar Recetas
      const resListR = await apiCall('/api/recetas', 'GET', null, token);
      if (resListR.status === 200) {
        report('Recetas', 'Listar Recetas', true, 'Recetas listadas correctamente');
      } else {
        report('Recetas', 'Listar Recetas', false, `Status ${resListR.status}: ${JSON.stringify(resListR.data)}`);
      }
    } else {
      report('Recetas', 'Crear Receta', false, 'Falta paciente o médico para emitir receta');
    }
  } catch (err) {
    report('Recetas', 'Flujo Recetas', false, `Error: ${err.message}`);
  }

  // =========================================================================
  // 9. SECCIÓN: COTIZACIONES
  // =========================================================================
  console.log('\n--- 9. COTIZACIONES ---');
  let cotizacionId = null;
  try {
    const testCotizacion = {
      fechaCotizacion: new Date().toISOString(),
      cliente: 'Público en General',
      modoCaptura: 'cantidad',
      productos: [
        {
          medico: 'Dr. Roberto Gómez',
          servicio: 'Biometría Hemática Completa',
          precioUnitario: 280,
          cantidad: 1,
          total: 280
        }
      ],
      subtotales: 280,
      iva: 0,
      ivaPorcentaje: 0,
      total: 280,
      observaciones: 'Cotización de prueba automatizada'
    };

    // A. Crear Cotización
    const resCrearCot = await apiCall('/api/cotizaciones', 'POST', testCotizacion, token);
    if (resCrearCot.status === 201 || (resCrearCot.status === 200 && resCrearCot.data.id)) {
      cotizacionId = resCrearCot.data.id || resCrearCot.data._id;
      report('Cotizaciones', 'Crear Cotización', true, `Cotización creada ID: ${cotizacionId}`);
    } else {
      report('Cotizaciones', 'Crear Cotización', false, `Status ${resCrearCot.status}: ${JSON.stringify(resCrearCot.data)}`);
    }

    // B. Listar Cotizaciones
    const resListCot = await apiCall('/api/cotizaciones', 'GET', null, token);
    if (resListCot.status === 200) {
      report('Cotizaciones', 'Listar Cotizaciones', true, 'Lista de cotizaciones obtenida');
    } else {
      report('Cotizaciones', 'Listar Cotizaciones', false, `Status ${resListCot.status}: ${JSON.stringify(resListCot.data)}`);
    }
  } catch (err) {
    report('Cotizaciones', 'Flujo Cotizaciones', false, `Error: ${err.message}`);
  }

  // =========================================================================
  // 10. SECCIÓN: ÓRDENES DE LABORATORIO
  // =========================================================================
  console.log('\n--- 10. ÓRDENES DE LABORATORIO ---');
  let ordenId = null;
  try {
    const testOrden = {
      paciente: 'Carlos Mendoza',
      medico: 'Dr. Roberto Gómez',
      cliente: 'Público en General',
      servicios: [
        {
          nombre: 'Biometría Hemática',
          precio: 280
        }
      ],
      total: 280,
      estado: 'pendiente'
    };

    // A. Crear Orden
    const resCrearOrd = await apiCall('/api/ordenes', 'POST', testOrden, token);
    if (resCrearOrd.status === 201 || (resCrearOrd.status === 200 && resCrearOrd.data._id)) {
      ordenId = resCrearOrd.data._id;
      report('Órdenes', 'Crear Orden', true, `Orden generada ID: ${ordenId}`);
    } else {
      report('Órdenes', 'Crear Orden', false, `Status ${resCrearOrd.status}: ${JSON.stringify(resCrearOrd.data)}`);
    }

    // B. Actualizar Estado Orden
    if (ordenId) {
      const resActOrd = await apiCall(`/api/ordenes/${ordenId}/estado`, 'PATCH', {
        estado: 'en_proceso'
      }, token);
      if (resActOrd.status === 200) {
        report('Órdenes', 'Actualizar Estado', true, 'Estado de la orden actualizado a en_proceso');
      } else {
        report('Órdenes', 'Actualizar Estado', false, `Status ${resActOrd.status}: ${JSON.stringify(resActOrd.data)}`);
      }
    }

    // C. Listar Órdenes
    const resListOrd = await apiCall('/api/ordenes', 'GET', null, token);
    if (resListOrd.status === 200) {
      report('Órdenes', 'Listar Órdenes', true, 'Órdenes obtenidas con éxito');
    } else {
      report('Órdenes', 'Listar Órdenes', false, `Status ${resListOrd.status}: ${JSON.stringify(resListOrd.data)}`);
    }
  } catch (err) {
    report('Órdenes', 'Flujo Órdenes', false, `Error: ${err.message}`);
  }

  // =========================================================================
  // 11. SECCIÓN: ORGANIZACIÓN, CONFIGURACIÓN Y SUSCRIPCIÓN
  // =========================================================================
  console.log('\n--- 11. ORGANIZACIÓN, CONFIGURACIÓN Y SUSCRIPCIÓN ---');
  try {
    // A. Mi Clínica / Organización
    const resOrg = await apiCall('/api/organizaciones/mi-clinica', 'GET', null, token);
    if (resOrg.status === 200) {
      report('Organización', 'Consultar Mi Clínica', true, `Clínica: ${resOrg.data.nombre || 'OK'}`);
    } else {
      report('Organización', 'Consultar Mi Clínica', false, `Status ${resOrg.status}: ${JSON.stringify(resOrg.data)}`);
    }

    // B. Configuración Global
    const resCfg = await apiCall('/api/configuracion', 'GET', null, token);
    if (resCfg.status === 200) {
      report('Configuración', 'Consultar Configuración', true, 'Configuración del sistema accesible');
    } else {
      report('Configuración', 'Consultar Configuración', false, `Status ${resCfg.status}: ${JSON.stringify(resCfg.data)}`);
    }

    // C. Suscripción SaaS
    const resSusc = await apiCall('/api/suscripcion/estado', 'GET', null, token);
    if (resSusc.status === 200) {
      report('Suscripción', 'Consultar Suscripción', true, `Plan: ${resSusc.data.plan || 'OK'}`);
    } else {
      report('Suscripción', 'Consultar Suscripción', false, `Status ${resSusc.status}: ${JSON.stringify(resSusc.data)}`);
    }
  } catch (err) {
    report('Sistema', 'Consultas Generales', false, `Error: ${err.message}`);
  }

  // =========================================================================
  // 12. SECCIÓN: GESTIÓN DE USUARIOS
  // =========================================================================
  console.log('\n--- 12. USUARIOS ---');
  let testUserId = null;
  const testNickname = 'usuario_test_' + Date.now().toString().slice(-4);
  try {
    const testUser = {
      nombre: 'Usuario Prueba Temporal',
      nickname: testNickname,
      email: `${testNickname}@hospital.com`,
      password: 'Password123!',
      rol: 'medico',
      telefono: '5500001111',
      activo: true
    };

    // A. Crear Usuario
    const resCrearU = await apiCall('/api/usuarios', 'POST', testUser, token);
    if (resCrearU.status === 201 || (resCrearU.status === 200 && resCrearU.data._id)) {
      testUserId = resCrearU.data._id;
      report('Usuarios', 'Crear Usuario', true, `Usuario creado (${testNickname}) ID: ${testUserId}`);
    } else {
      report('Usuarios', 'Crear Usuario', false, `Status ${resCrearU.status}: ${JSON.stringify(resCrearU.data)}`);
    }

    // B. Listar Usuarios
    const resListU = await apiCall('/api/usuarios', 'GET', null, token);
    if (resListU.status === 200 && Array.isArray(resListU.data)) {
      report('Usuarios', 'Listar Usuarios', true, `Usuarios listados (${resListU.data.length})`);
    } else {
      report('Usuarios', 'Listar Usuarios', false, `Status ${resListU.status}: ${JSON.stringify(resListU.data)}`);
    }

    // C. Actualizar Usuario
    if (testUserId) {
      const resPutU = await apiCall(`/api/usuarios/${testUserId}`, 'PUT', {
        nombre: 'Usuario Prueba Modificado'
      }, token);
      if (resPutU.status === 200) {
        report('Usuarios', 'Actualizar Usuario', true, 'Nombre de usuario actualizado');
      } else {
        report('Usuarios', 'Actualizar Usuario', false, `Status ${resPutU.status}: ${JSON.stringify(resPutU.data)}`);
      }
    }
  } catch (err) {
    report('Usuarios', 'Flujo Usuarios', false, `Error: ${err.message}`);
  }

  // =========================================================================
  // 13. LIMPIEZA / ELIMINACIÓN DE REGISTROS DE PRUEBA (ROLLBACK / CLEANUP)
  // =========================================================================
  console.log('\n--- 13. LIMPIEZA DE DATOS DE PRUEBA (ELIMINACIÓN) ---');
  
  // Eliminar Usuario de prueba
  if (testUserId) {
    const resDelU = await apiCall(`/api/usuarios/${testUserId}`, 'DELETE', null, token);
    report('Limpieza', 'Eliminar Usuario', resDelU.status === 200 || resDelU.status === 204, `Eliminado usuario temporal ID ${testUserId}`);
  }

  // Eliminar Orden de prueba
  if (ordenId) {
    const resDelOrd = await apiCall(`/api/ordenes/${ordenId}`, 'DELETE', null, token);
    report('Limpieza', 'Eliminar Orden', resDelOrd.status === 200 || resDelOrd.status === 204, `Eliminada orden ID ${ordenId}`);
  }

  // Eliminar Cotización de prueba
  if (cotizacionId) {
    const resDelCot = await apiCall(`/api/cotizaciones/${cotizacionId}`, 'DELETE', null, token);
    report('Limpieza', 'Eliminar Cotización', resDelCot.status === 200 || resDelCot.status === 204, `Eliminada cotización ID ${cotizacionId}`);
  }

  // Eliminar Estudio Clínico de prueba
  if (estudioId) {
    const resDelE = await apiCall(`/api/estudios-clinicos/${estudioId}`, 'DELETE', null, token);
    report('Limpieza', 'Eliminar Estudio', resDelE.status === 200 || resDelE.status === 204, `Eliminado estudio ID ${estudioId}`);
  }

  // Eliminar Fármaco de prueba
  if (farmacoId) {
    const resDelF = await apiCall(`/api/farmacos/${farmacoId}`, 'DELETE', null, token);
    report('Limpieza', 'Eliminar Fármaco', resDelF.status === 200 || resDelF.status === 204, `Eliminado fármaco ID ${farmacoId}`);
  }

  // Eliminar Cliente de prueba
  if (clienteId) {
    const resDelCl = await apiCall(`/api/clientes/${clienteId}`, 'DELETE', null, token);
    report('Limpieza', 'Eliminar Cliente', resDelCl.status === 200 || resDelCl.status === 204, `Eliminado cliente ID ${clienteId}`);
  }

  // Eliminar Médico de prueba
  if (medicoId) {
    const resDelM = await apiCall(`/api/medicos/${medicoId}`, 'DELETE', null, token);
    report('Limpieza', 'Eliminar Médico', resDelM.status === 200 || resDelM.status === 204, `Eliminado médico ID ${medicoId}`);
  }

  // Eliminar Paciente de prueba
  if (pacienteId) {
    const resDelP = await apiCall(`/api/pacientes/${pacienteId}`, 'DELETE', null, token);
    report('Limpieza', 'Eliminar Paciente', resDelP.status === 200 || resDelP.status === 204, `Eliminado paciente ID ${pacienteId}`);
  }

  // Limpiar Cita de prueba directamente de la BD
  if (citaId) {
    await mongoose.connect(process.env.MONGO_URI);
    await mongoose.connection.db.collection('citas').deleteOne({ _id: new mongoose.Types.ObjectId(citaId) });
    report('Limpieza', 'Eliminar Cita', true, `Limpia cita de prueba ID ${citaId}`);
    
    // Limpiar Turno de prueba directamente de la BD
    if (turnoId) {
      await mongoose.connection.db.collection('turnos').deleteOne({ _id: new mongoose.Types.ObjectId(turnoId) });
      report('Limpieza', 'Eliminar Turno', true, `Limpio turno de prueba ID ${turnoId}`);
    }

    // Limpiar Receta de prueba directamente de la BD
    if (recetaId) {
      await mongoose.connection.db.collection('recetas').deleteOne({ _id: new mongoose.Types.ObjectId(recetaId) });
      report('Limpieza', 'Eliminar Receta', true, `Limpia receta de prueba ID ${recetaId}`);
    }
    await mongoose.disconnect();
  }

  // =========================================================================
  // RESUMEN FINAL
  // =========================================================================
  console.log('\n' + '='.repeat(70));
  const exitosos = results.filter(r => r.success).length;
  const fallidos = results.filter(r => !r.success).length;
  console.log(`📊 TOTAL PRUEBAS: ${results.length} | ✅ EXITOSAS: ${exitosos} | ❌ FALLIDAS: ${fallidos}`);
  console.log('='.repeat(70));
}

run().catch(console.error);
