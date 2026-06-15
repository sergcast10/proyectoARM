const axios = require('axios');

async function test() {
    console.log('--- SECURITY VERIFICATION ---');
    
    // 1. Test API Key - Should fail
    try {
        await axios.post('http://localhost:3000/api/resultados/maquina', { folioOrden: 'TEST' });
        console.log('🔴 FAIL: Machine results accepted without API Key');
    } catch (err) {
        if (err.response?.status === 401) {
            console.log('✅ PASS: Machine results rejected without API Key (401)');
        } else {
            console.log('❓ UNEXPECTED: Machine results returned status', err.response?.status);
        }
    }

    // 2. Test API Key - Should succeed
    try {
        await axios.post('http://localhost:3000/api/resultados/maquina', 
            { folioOrden: 'TEST', rawOutput: 'test' }, 
            { headers: { 'X-API-KEY': 'MI_CLAVE_SECRETA_123' } }
        );
        console.log('✅ PASS: Machine results accepted with valid API Key');
    } catch (err) {
        console.log('🔴 FAIL: Machine results rejected even with valid API Key', err.response?.status);
    }

    // 3. Test Generic Login Error
    try {
        await axios.post('http://localhost:3000/api/login', { nickname: 'nonexistent_user_xyz', password: '123' });
    } catch (err) {
        if (err.response?.data?.error === 'Usuario o contraseña incorrectos') {
            console.log('✅ PASS: Login returned generic error message');
        } else {
            console.log('🔴 FAIL: Login returned specific error:', err.response?.data?.error);
        }
    }

    console.log('--- VERIFICATION COMPLETE ---');
}

test();
