const axios = require('axios');

async function testMachineIntegration() {
  console.log('🧪 Iniciando Simulador de Máquina de Laboratorio (HL7/JSON)...');

  // URL del endpoint protegido (con API Key)
  const endpoint = 'http://localhost:3000/api/resultados/maquina';

  // Opcional: El servidor en DEV nos permite pasar sin API Key si no está configurada,
  // pero la enviaremos por si acaso el entorno la tiene activada.
  const headers = {
    'Content-Type': 'application/json',
    'x-api-key': 'test-api-key' // O el valor que esté en MACHINE_API_KEY
  };

  // Payload simulando resultados de una máquina Mindray/Sysmex
  const payload = {
    folioOrden: 'ORD-TEST-999',
    idMaquina: 'SYSMEX-XN1000',
    pacienteNombre: 'Paciente Critico Prueba',
    resultados: [
      {
        codigoPrueba: 'GLU',
        nombrePrueba: 'Glucosa',
        valor: '650.5', // VALOR PÁNICO (> 400)
        unidades: 'mg/dL',
        rangoReferencia: '70-100'
      },
      {
        codigoPrueba: 'HB',
        nombrePrueba: 'Hemoglobina',
        valor: '5.2', // VALOR PÁNICO (< 7)
        unidades: 'g/dL',
        rangoReferencia: '12-16'
      },
      {
        codigoPrueba: 'COL',
        nombrePrueba: 'Colesterol Total',
        valor: '190', // Normal
        unidades: 'mg/dL',
        rangoReferencia: '120-200'
      }
    ],
    rawOutput: 'MSH|^~\\&|SYSMEX|LAB|HIS|HOSPITAL|202310240900||ORU^R01|12345|P|2.3\nPID|1||PID999||Paciente Critico Prueba||19800101|M\nOBR|1|ORD-TEST-999|||202310240900\nOBX|1|NM|GLU^Glucosa|1|650.5|mg/dL|70-100|H|||F\nOBX|2|NM|HB^Hemoglobina|1|5.2|g/dL|12-16|L|||F'
  };

  try {
    console.log(`📡 Enviando resultados de paciente al servidor...`);
    console.log(`🩸 Valores inyectados: Glucosa: 650.5 (Pánico), Hemoglobina: 5.2 (Pánico)`);
    
    const response = await axios.post(endpoint, payload, { headers });
    
    console.log('\n✅ ¡ÉXITO!');
    console.log('📥 Respuesta del servidor:', response.data);
    console.log('Revisa el Dashboard de Resultados. El registro debería aparecer como ALERTA_CRITICA y con flag PANIC.');
  } catch (error) {
    console.error('\n❌ ERROR al conectar con el servidor:');
    if (error.response) {
      console.error(`Status: ${error.response.status}`);
      console.error('Data:', error.response.data);
    } else {
      console.error(error.message);
    }
  }
}

testMachineIntegration();
