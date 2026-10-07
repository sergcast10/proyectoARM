const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');

// Cargar variables de entorno si existen
try {
  require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
} catch (e) {}

const defaultPort = parseInt(process.env.PORT_FRONTEND || process.env.VITE_PORT || '5200', 10);

async function detectarPuertoActivo(puertos = [5200, 5000, 5173]) {
  for (const p of puertos) {
    const activo = await new Promise((resolve) => {
      const req = http.get(`http://localhost:${p}`, (res) => resolve(true));
      req.on('error', () => resolve(false));
      req.setTimeout(800, () => {
        req.destroy();
        resolve(false);
      });
    });
    if (activo) return p;
  }
  return null;
}

async function iniciarTunel() {
  console.log('\n⏳ [Cloudflare Tunnel] Esperando a que el servidor Vite esté listo...');
  
  let port = null;
  // Reintentar hasta 15 segundos hasta que Vite esté respondiendo
  for (let i = 0; i < 15; i++) {
    port = await detectarPuertoActivo();
    if (port) break;
    await new Promise((r) => setTimeout(r, 1000));
  }

  if (!port) {
    port = parseInt(process.env.PORT_FRONTEND || '5200', 10);
  }

  console.log(`🚀 [Cloudflare Tunnel] Servidor detectado en :${port}. Conectando túnel público...`);

  const outputFile = path.resolve(__dirname, '../scratch/tunnel_url.txt');
  try {
    fs.mkdirSync(path.dirname(outputFile), { recursive: true });
  } catch (e) {}

  // Leer configuración de modo y correos autorizados
  let tunnelMode = 'protegido';
  let allowedEmails = [];

  try {
    const allowedFile = path.resolve(__dirname, '../scratch/allowed_emails.json');
    if (fs.existsSync(allowedFile)) {
      const parsed = JSON.parse(fs.readFileSync(allowedFile, 'utf8'));
      if (parsed.modo) tunnelMode = parsed.modo;
      if (Array.isArray(parsed.correos)) allowedEmails = parsed.correos;
    }
  } catch (e) {}

  if (process.env.CLOUDFLARE_ALLOWED_EMAILS) {
    const envList = process.env.CLOUDFLARE_ALLOWED_EMAILS.split(',').map(e => e.trim().toLowerCase()).filter(Boolean);
    allowedEmails = [...new Set([...allowedEmails, ...envList])];
  }

  let emailFlag = '';
  if (tunnelMode === 'protegido' && allowedEmails.length > 0) {
    emailFlag = ` --allowed-mail ${allowedEmails.join(',')}`;
    console.log(`🔒 [Seguridad Zero Trust] Acceso restringido a: ${allowedEmails.join(', ')}`);
  } else {
    console.log(`🌐 [Modo Kiosco / Abierto] El túnel no requiere PIN de correo.`);
  }

  const command = `npx -y cloudflared tunnel --url http://localhost:${port}${emailFlag}`;

  const child = spawn(command, {
    shell: true,
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let tunnelFound = false;

  function processOutput(data) {
    const text = data.toString();

    const match = text.match(/https:\/\/[a-zA-Z0-9-]+\.trycloudflare\.com/);
    if (match && !tunnelFound) {
      tunnelFound = true;
      const url = match[0];
      try {
        fs.writeFileSync(outputFile, url, 'utf8');
      } catch (e) {}

      console.log(`\n╔═══════════════════════════════════════════════════════════════════════════════════╗`);
      console.log(`║                  🌐 ¡TÚNEL PÚBLICO CLOUDFLARE ACTIVO!                            ║`);
      console.log(`╠═══════════════════════════════════════════════════════════════════════════════════╣`);
      console.log(`║                                                                                   ║`);
      console.log(`║  👉 ENLACE PÚBLICO HTTPS:                                                         ║`);
      console.log(`║     ${url.padEnd(74, ' ')}║`);
      console.log(`║                                                                                   ║`);
      if (tunnelMode === 'protegido' && allowedEmails.length > 0) {
        console.log(`║  🔒 SEGURIDAD ZERO TRUST (PIN POR CORREO):                                        ║`);
        console.log(`║     Solo usuarios autorizados recibirán el PIN de acceso.                        ║`);
        console.log(`║     Correos: ${allowedEmails.slice(0, 3).join(', ').padEnd(68, ' ')}║`);
      } else {
        console.log(`║  📱 PANTALLA KIOSCO (TABLET / IPAD):                                              ║`);
        console.log(`║     Abre en el navegador de la tablet:                                            ║`);
        console.log(`║     ${(`${url}/turnos-kiosco`).padEnd(74, ' ')}║`);
        console.log(`║                                                                                   ║`);
        console.log(`║  📲 CELULARES DE PACIENTES (4G/5G / WiFi):                                        ║`);
        console.log(`║     Al escanear el QR del Kiosco, abrirán su Ticket Digital automáticamente.     ║`);
      }
      console.log(`║  🔒 Certificado SSL HTTPS y WebSockets en tiempo real habilitados                 ║`);
      console.log(`║                                                                                   ║`);
      console.log(`╚═══════════════════════════════════════════════════════════════════════════════════╝\n`);
    }
  }

  child.stdout.on('data', processOutput);
  child.stderr.on('data', processOutput);

  child.on('exit', (code) => {
    console.log(`\n[Cloudflare Tunnel] Túnel finalizado (código ${code})`);
    try {
      if (fs.existsSync(outputFile)) fs.unlinkSync(outputFile);
    } catch (e) {}
  });

  process.on('SIGINT', () => {
    try {
      if (fs.existsSync(outputFile)) fs.unlinkSync(outputFile);
    } catch (e) {}
    child.kill();
    process.exit();
  });
}

iniciarTunel();
