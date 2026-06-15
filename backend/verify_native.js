const http = require('http');

function request(options, data) {
    return new Promise((resolve, reject) => {
        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => resolve({ status: res.statusCode, body: body }));
        });
        req.on('error', reject);
        if (data) req.write(JSON.stringify(data));
        req.end();
    });
}

async function test() {
    console.log('--- FINAL SECURITY VERIFICATION ---');
    
    const API_URL = 'localhost';
    const PORT = 3000;

    // 1. API Key - Missing
    const res1 = await request({
        hostname: API_URL, port: PORT, path: '/api/resultados/maquina', method: 'POST',
        headers: { 'Content-Type': 'application/json' }
    }, { folioOrden: 'TEST', idMaquina: 'TEST-M' });
    console.log(res1.status === 401 ? '✅ API Key Missing -> 401' : '❌ API Key Missing -> ' + res1.status);

    // 2. API Key - Valid + Full Payload
    const res2 = await request({
        hostname: API_URL, port: PORT, path: '/api/resultados/maquina', method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-API-KEY': 'MI_CLAVE_SECRETA_123' }
    }, { folioOrden: 'SEC-TEST-V', idMaquina: 'TEST-M', rawOutput: 'test' });
    
    if (res2.status === 201) {
        console.log('✅ Valid API Key + Full Payload -> 201');
    } else {
        console.log('❌ Valid API Key + Full Payload -> ' + res2.status + '. Body: ' + res2.body);
    }

    // 3. Login - Wrong password
    const res3 = await request({
        hostname: API_URL, port: PORT, path: '/api/login', method: 'POST',
        headers: { 'Content-Type': 'application/json' }
    }, { nickname: 'admin', password: 'password_incorrecto_largo' });
    
    const body3 = JSON.parse(res3.body);
    if (res3.status === 401 && body3.error === 'Usuario o contraseña incorrectos') {
        console.log('✅ Login Wrong Password -> 401 + Generic Error');
    } else {
        console.log('❌ Login Wrong Password -> Status ' + res3.status + ' Error: ' + body3.error);
    }

    console.log('--- VERIFICATION COMPLETE ---');
}

test();
