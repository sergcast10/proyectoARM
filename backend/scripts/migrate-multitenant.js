/**
 * Script de migración Multi-tenant para LabSysPro / HIS PRO
 * Asigna la organización por defecto a todos los registros existentes sin tenantId.
 * Idempotente y seguro para ejecutar múltiples veces.
 */
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

// Cargar variables de entorno
const envPath = path.resolve(__dirname, '../../.env.development');
if (fs.existsSync(envPath)) {
  require('dotenv').config({ path: envPath });
} else {
  require('dotenv').config();
}

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/dashboardDB';

const Organizacion = require('../models/Organizacion');
const Configuracion = require('../models/configuracion');

async function migrar() {
  console.log('🚀 Iniciando migración de datos a arquitectura Multi-tenant...');
  console.log(`📡 Conectando a MongoDB: ${MONGO_URI}`);

  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Conexión establecida con MongoDB');

    // 1. Obtener o crear la Organización Principal predeterminada
    let orgPrincipal = await Organizacion.findOne({ slug: 'clinica-principal' });
    
    if (!orgPrincipal) {
      console.log('🏢 No se encontró organización principal. Obteniendo datos de Configuración existente...');
      const configActual = await Configuracion.findOne().lean();

      orgPrincipal = await Organizacion.create({
        nombre: configActual?.nombreClinica || 'UNIDAD DE DIAGNOSTICO SALUD+PLUS',
        slug: 'clinica-principal',
        razonSocial: configActual?.razonSocial || 'UNIDAD DE DIAGNOSTICO SALUD+PLUS',
        rfc: configActual?.rfc || 'XAXX010101000',
        direccion: configActual?.direccion || 'Guerrero #2750 INT. 2, Juarez, Nuevo Laredo, TAM, MEX',
        telefono: configActual?.telefono || '',
        email: configActual?.correo || '',
        logo: configActual?.logo || undefined,
        seriePredeterminada: configActual?.seriePredeterminada || 'A',
        folioInicial: configActual?.folioInicial || 1,
        noCertificado: configActual?.noCertificado || '00001000000504465028',
        noCertificadoSAT: configActual?.noCertificadoSAT || '00001000000504204441',
        lugarExpedicion: configActual?.lugarExpedicion || '88000',
        regimenFiscalPredeterminado: configActual?.regimenFiscalPredeterminado || '601',
        modoImpresion: configActual?.modoImpresion || 'navegador',
        ipImpresora: configActual?.ipImpresora || '192.168.1.200',
        puertoImpresora: configActual?.puertoImpresora || 9100,
        anchoPapel: configActual?.anchoPapel || '80mm',
        autoImprimirKiosco: configActual?.autoImprimirKiosco !== false,
        activo: true,
        plan: 'enterprise',
        limiteUsuarios: 100
      });
      console.log(`✅ Organización Principal creada exitosamente con ID: ${orgPrincipal._id}`);
    } else {
      console.log(`ℹ️ Organización Principal ya existe: "${orgPrincipal.nombre}" (${orgPrincipal._id})`);
    }

    const tenantId = orgPrincipal._id;

    // 2. Colecciones a migrar
    const colecciones = [
      { nombre: 'usuarios', model: 'usuario' },
      { nombre: 'pacientes', model: 'Paciente' },
      { nombre: 'citas', model: 'Cita' },
      { nombre: 'turnos', model: 'Turno' },
      { nombre: 'facturas', model: 'factura' },
      { nombre: 'cotizaciones', model: 'cotizaciones' },
      { nombre: 'ordenes', model: 'ordenes' },
      { nombre: 'medicos', model: 'medico' },
      { nombre: 'clientes', model: 'Cliente' },
      { nombre: 'recetas', model: 'Receta' },
      { nombre: 'reporteslaboratorios', model: 'ReporteLaboratorio' },
      { nombre: 'estudiosclinicos', model: 'EstudioClinico' },
      { nombre: 'farmacos', model: 'Farmaco' },
      { nombre: 'insumos', model: 'Insumo' },
      { nombre: 'procesomaquinas', model: 'ProcesoMaquina' },
      { nombre: 'resultados', model: 'Resultado' },
      { nombre: 'expedienteclinicos', model: 'ExpedienteClinico' },
      { nombre: 'whatsappconfigs', model: 'WhatsAppConfig' },
      { nombre: 'whatsappmensajes', model: 'WhatsAppMensaje' },
      { nombre: 'auditlogs', model: 'AuditLog' },
      { nombre: 'logs', model: 'log' }
    ];

    console.log('\n📦 Actualizando documentos sin tenantId en las colecciones...');

    for (const col of colecciones) {
      try {
        const collection = mongoose.connection.collection(col.nombre);
        const countSinTenant = await collection.countDocuments({
          $or: [{ tenantId: { $exists: false } }, { tenantId: null }]
        });

        if (countSinTenant > 0) {
          const resultado = await collection.updateMany(
            { $or: [{ tenantId: { $exists: false } }, { tenantId: null }] },
            { $set: { tenantId: tenantId } }
          );
          console.log(`  🔹 ${col.nombre.padEnd(22)}: ${resultado.modifiedCount} documentos asociados a la clínica.`);
        } else {
          console.log(`  ✓  ${col.nombre.padEnd(22)}: Ya estaban migrados o sin registros pendientes.`);
        }
      } catch (colErr) {
        console.warn(`  ⚠️ No se pudo procesar colección ${col.nombre}:`, colErr.message);
      }
    }

    console.log('\n🎉 ¡MIGRACIÓN MULTI-TENANT FINALIZADA CON ÉXITO!');
  } catch (error) {
    console.error('\n❌ Error fatal durante la migración:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Desconectado de MongoDB');
  }
}

migrar();
