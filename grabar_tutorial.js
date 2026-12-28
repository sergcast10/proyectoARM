const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const args = process.argv.slice(2);
  const nombrePersonalizado = args[0] ? args[0].replace(/[^a-zA-Z0-9_-]/g, '') : null;
  const videoDir = path.resolve(__dirname, 'frontend/public/tutoriales');
  if (!fs.existsSync(videoDir)) fs.mkdirSync(videoDir, { recursive: true });

  console.log('\n======================================================');
  console.log('🎥  GRABADOR DE TUTORIALES EN ALTA DEFINICIÓN (PLAYWRIGHT)');
  console.log('======================================================');
  console.log('🌐 Conectando a: http://localhost:5000');
  console.log('⚡ Autenticando sesión automáticamente con test_admin...\n');

  const browser = await chromium.launch({
    headless: false,
    args: ['--start-maximized']
  });

  const context = await browser.newContext({
    viewport: null, // Permite que la página ocupe el 100% de la pantalla maximizada
    recordVideo: {
      dir: videoDir
    }
  });

  const page = await context.newPage();
  
  // 1. Ir a login e iniciar sesión de forma automática
  await page.goto('http://localhost:5000/login', { waitUntil: 'networkidle' });
  
  try {
    const inputNick = await page.$('input[name="nickname"]');
    if (inputNick) {
      await page.fill('input[name="nickname"]', 'test_admin');
      await page.fill('input[name="password"]', 'Admin1234!');
      await page.click('button[type="submit"]');
      await page.waitForURL('**/home', { timeout: 7000 }).catch(() => {});
      console.log('✅ ¡Sesión iniciada con éxito! Ya estás en el panel principal.');
    }
  } catch (e) {
    console.log('ℹ️ Pantalla lista.');
  }

  console.log('\n📌 INSTRUCCIONES:');
  console.log('   1. Navega por el sistema con tu ratón, abre modales y úsalo normalmente.');
  console.log('   2. Cuando termines, solo CIERRA la ventana de Chrome (con la X).');
  console.log('   3. El video se guardará automáticamente en alta fidelidad.\n');

  // Esperar a que el usuario termine y cierre la ventana
  await new Promise((resolve) => {
    page.on('close', resolve);
    browser.on('disconnected', resolve);
  });

  console.log('⏳ Guardando y procesando archivo de video...');
  
  const videoObj = page.video();
  await context.close();
  await browser.close();

  if (videoObj) {
    const videoPath = await videoObj.path();
    if (nombrePersonalizado) {
      const finalPath = path.join(videoDir, `video_${nombrePersonalizado}.webm`);
      fs.copyFileSync(videoPath, finalPath);
      console.log(`\n🎉 ¡Video guardado con éxito como:`);
      console.log(`📁 frontend/public/tutoriales/video_${nombrePersonalizado}.webm`);
    } else {
      const basename = path.basename(videoPath);
      console.log(`\n🎉 ¡Video guardado con éxito en:`);
      console.log(`📁 frontend/public/tutoriales/${basename}`);
    }
  }

  console.log('\n✨ ¡Grabación finalizada y lista para la Guía!\n');
})();
