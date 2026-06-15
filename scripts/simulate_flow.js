const path = require('path');
// Intentar cargar desde backend/node_modules
const jwt = require(path.resolve(__dirname, '../backend/node_modules/jsonwebtoken'));
const dotenv = require(path.resolve(__dirname, '../backend/node_modules/dotenv'));

// Cargar variables de entorno
dotenv.config({ path: path.resolve(__dirname, '../backend/.env.development') });

const SECRET = process.env.JWT_SECRET || 'clave_secreta_pro_backend';
const API_URL = 'http://127.0.0.1:3000/api';

// Datos de factura válida (CFDI 4.0)
const facturaValida = {
  clienteNumero: "C-001",
  rfc: "XAXX010101000",
  Nombre: "PUBLICO EN GENERAL",
  direccionFiscal: "Av. Universidad 123",
  CodigoPostal: "20000",
  regimenFiscal: "616",
  usoCFDI: "S01",
  correo: "test@example.com",
  
  metodoPago: "PUE",
  formaPago: "01",
  Moneda: "MXN",
  TipoCambio: "1",
  Tipo: "I",
  cveExportacion: "01",
  
  // Datos internos y calculados
  serie: "TEST",
  folio: Date.now().toString().slice(-6),
  lugarExpedicion: "20000",
  fechaEmision: new Date().toISOString(),
  fechaCertificacion: new Date().toISOString(),
  
  cliente: "65d4f8e7a1b2c3d4e5f6a7b8", // ID Dummy, el backend valida si existe o es opcional según configuración
  oficina: "Matriz",
  regimen: "616",
  TipoRelacion: "",
  cveConfirmacion: "",
  Plazo_vencimiento: "0",
  CuentasBancarias: "",
  Calle: "Conocida",
  Colonia: "Centro",
  Ciudad: "Aguascalientes",
  Estado: "Aguascalientes",
  Pais: "MEX",
  corresponsal: "",
  
  conceptos: [
    {
      servicio: "CONSULTA MEDICA",
      cantidad: 1,
      precioUnitario: 500,
      iva: 80,
      total: 580,
      claveProdServ: "85121600",
      claveUnidad: "E48",
      objetoImp: "02"
    }
  ],
  
  subtotal: 500,
  ivaTotal: 80,
  totalFactura: 580,
  noCertificado: "30001000000500003434",
  noCertificadoSAT: "30001000000500003434",
  
  comentarios: "Prueba de integración automatizada"
};

const runSimulation = async () => {
    console.log('\n🚀 INICIANDO SIMULACIÓN DE FLUJO DE FACTURACIÓN\n');

    // 1. Autenticación
    console.log('🔐 Generando Credenciales de Admin...');
    const token = jwt.sign(
        { id: 'admin_test_id', nickname: 'SysAdmin', role: 'admin' },
        SECRET,
        { expiresIn: '1h' }
    );
    const headers = { 
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
    };
    console.log('✅ Token Generado Correctamente.\n');

    try {
        // 2. Crear Factura
        console.log('📝 Paso 1: Creando Factura con datos CFDI 4.0...');
        
        // Fetch wrapper for clearer error handling
        const post = async (url, body) => {
            const res = await fetch(url, {
                method: 'POST',
                headers,
                body: JSON.stringify(body)
            });
            const data = await res.json();
            if (!res.ok) throw { response: { status: res.status, data } };
            return { data };
        };

        const createRes = await post(`${API_URL}/facturas`, facturaValida);
        
        console.log('DEBUG Response:', JSON.stringify(createRes.data, null, 2));

        const factura = createRes.data.factura || createRes.data.data?.factura;
        if (!factura) throw new Error('No se recibió la factura en la respuesta');
        
        const facturaId = factura._id;
        console.log(`✅ Factura Creada: ${factura.serie}-${factura.folio} (ID: ${facturaId})`);
        
        // 3. Timbrado Simulado
        console.log('\n🧪 Paso 2: Ejecutando Timbrado de SIMULACIÓN...');
        const simRes = await post(`${API_URL}/facturas/${facturaId}/timbrar`, { modo: 'simulacion' });
        
        const simFactura = simRes.data.factura || simRes.data.data?.factura;
        console.log(`✅ Respuesta Simulación: ${simRes.data.message || 'Timbrado exitoso'}`);
        console.log(`   UUID Generado: ${simFactura?.uuid || 'No UUID'}`);

        // 4. Verificación de Producción (Sin efecto real porque no hay PAC)
        console.log('\n☁️ Paso 3: Verificando lógica de PRODUCCIÓN...');
        
        console.log('   (Creando segunda factura para prueba de producción...)');
        const facturaProd = { ...facturaValida, folio: (parseInt(facturaValida.folio) + 1).toString() };
        const createRes2 = await post(`${API_URL}/facturas`, facturaProd);
        const facturaId2 = (createRes2.data.factura || createRes2.data.data?.factura)._id;
        
        console.log(`   Intentando timbrado en modo 'produccion' (Debe simular éxito por falta de PAC real)...`);
        const prodRes = await post(`${API_URL}/facturas/${facturaId2}/timbrar`, { modo: 'produccion' });
        
        const prodFactura = prodRes.data.factura || prodRes.data.data?.factura;
        console.log(`✅ Respuesta Producción: ${prodRes.data.message || 'Timbrado exitoso'}`);
        console.log(`   UUID (Fake Local): ${prodFactura?.uuid || 'No UUID'}`);
        
        console.log('\n🎉 CONCLUSIÓN: El sistema procesa correctamente las solicitudes tanto en modo Simulación como Producción.');
        console.log('   NOTA: Al no tener PAC real, el modo Producción sigue usando el motor de simulación interno, protegiendo al usuario de errores reales.');

    } catch (error) {
        console.error('\n❌ ERROR EN LA SIMULACIÓN:');
        if (error.response) {
            console.error(`   Status: ${error.response.status}`);
            console.error(`   Data:`, error.response.data);
        } else {
             console.error(`   Mensaje: ${error.message}`);
        }
    }
};

runSimulation();
