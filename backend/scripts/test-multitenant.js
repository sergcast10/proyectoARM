/**
 * Script de prueba automatizada para verificar el aislamiento multi-tenant
 */
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

const envPath = path.resolve(__dirname, '../../.env.development');
if (fs.existsSync(envPath)) {
  require('dotenv').config({ path: envPath });
} else {
  require('dotenv').config();
}

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/dashboardDB';

const Organizacion = require('../models/Organizacion');
const Paciente = require('../models/paciente');
const { runWithTenant } = require('../utils/tenantContext');

async function testIsolation() {
  console.log('🧪 Iniciando prueba de aislamiento Multi-Tenant...');
  await mongoose.connect(MONGO_URI);

  try {
    const orgPrincipal = await Organizacion.findOne({ slug: 'clinica-principal' });
    console.log(`✅ Organización Principal: ${orgPrincipal.nombre} (${orgPrincipal._id})`);

    // 1. Crear organización secundaria temporal para pruebas de aislamiento
    let orgTest = await Organizacion.findOne({ slug: 'clinica-prueba-aislamiento' });
    if (!orgTest) {
      orgTest = await Organizacion.create({
        nombre: 'Clínica de Pruebas Aislamiento',
        slug: 'clinica-prueba-aislamiento',
        rfc: 'XAXX010101000'
      });
    }
    console.log(`✅ Organización de Prueba: ${orgTest.nombre} (${orgTest._id})`);

    // 2. Probar consulta de pacientes en contexto de Clínica Principal
    await runWithTenant(orgPrincipal._id, async () => {
      const pacientesOrg1 = await Paciente.find();
      console.log(`🔹 Pacientes visibles para ${orgPrincipal.nombre}: ${pacientesOrg1.length}`);
      pacientesOrg1.forEach(p => {
        if (!p.tenantId.equals(orgPrincipal._id)) {
          throw new Error(`VIOLACIÓN DE AISLAMIENTO: Paciente ${p._id} no pertenece a ${orgPrincipal.nombre}`);
        }
      });
    });

    // 3. Probar consulta de pacientes en contexto de Clínica de Prueba (debe estar vacía)
    await runWithTenant(orgTest._id, async () => {
      const pacientesOrgTest = await Paciente.find();
      console.log(`🔹 Pacientes visibles para ${orgTest.nombre}: ${pacientesOrgTest.length}`);
      if (pacientesOrgTest.length !== 0) {
        throw new Error(`VIOLACIÓN DE AISLAMIENTO: La clínica de prueba ve pacientes de otra clínica!`);
      }

      // Crear paciente en Clínica de Prueba
      const nuevoPaciente = new Paciente({
        nombre: 'Paciente',
        apellidoPaterno: 'Aislado',
        genero: 'Masculino',
        fechaNacimiento: new Date('1990-01-01')
      });
      await nuevoPaciente.save();
      console.log(`✅ Paciente creado en contexto de ${orgTest.nombre}: ${nuevoPaciente.nombre} (${nuevoPaciente._id})`);
      console.log(`   tenantId asignado automáticamente: ${nuevoPaciente.tenantId}`);

      if (!nuevoPaciente.tenantId.equals(orgTest._id)) {
        throw new Error('El plugin no inyectó automáticamente el tenantId correcto!');
      }

      // Limpiar paciente de prueba
      await Paciente.deleteOne({ _id: nuevoPaciente._id });
    });

    // 4. Limpiar organización de prueba
    await Organizacion.deleteOne({ _id: orgTest._id });
    console.log('🧹 Limpieza de datos de prueba completada.');

    console.log('\n🎉 ¡TODAS LAS PRUEBAS DE AISLAMIENTO MULTI-TENANT PASARON EXITOSAMENTE!');
  } catch (error) {
    console.error('❌ Error en prueba de aislamiento:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Desconectado de la base de datos.');
  }
}

testIsolation();
