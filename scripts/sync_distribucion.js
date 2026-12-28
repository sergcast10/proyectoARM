const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'DISTRIBUCION_PRODUCCION_DOCKER');

console.log('\n============================================================');
console.log('🚀 SINCRONIZACIÓN INTEGRAL DE DISTRIBUCION_PRODUCCION_DOCKER');
console.log('============================================================\n');

function copyRecursiveSync(src, dest, exclude = []) {
  if (!fs.existsSync(src)) return;
  const stats = fs.statSync(src);
  if (stats.isDirectory()) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    fs.readdirSync(src).forEach(childItemName => {
      if (exclude.includes(childItemName)) return;
      copyRecursiveSync(
        path.join(src, childItemName),
        path.join(dest, childItemName),
        exclude
      );
    });
  } else {
    fs.copyFileSync(src, dest);
  }
}

// 1. Sincronizar frontend/dist
console.log('📦 1. Sincronizando frontend/dist (código optimizado y videos)...');
const frontendDistSrc = path.join(rootDir, 'frontend', 'dist');
const frontendDistDest = path.join(distDir, 'frontend', 'dist');
if (fs.existsSync(frontendDistDest)) {
  fs.rmSync(frontendDistDest, { recursive: true, force: true });
}
copyRecursiveSync(frontendDistSrc, frontendDistDest);

// Copiar Dockerfile y nginx.conf de frontend
const frontendNginx = path.join(rootDir, 'frontend', 'nginx.conf');
const frontendDocker = path.join(rootDir, 'frontend', 'Dockerfile');
if (fs.existsSync(frontendNginx)) fs.copyFileSync(frontendNginx, path.join(distDir, 'frontend', 'nginx.conf'));
if (fs.existsSync(frontendDocker)) fs.copyFileSync(frontendDocker, path.join(distDir, 'frontend', 'Dockerfile'));
console.log('   ✅ Frontend distribuible actualizado.');

// 2. Sincronizar backend completo
console.log('⚙️  2. Sincronizando backend (controladores, modelos, rutas, servicios)...');
const backendSrc = path.join(rootDir, 'backend');
const backendDest = path.join(distDir, 'backend');

const backendFolders = [
  'config', 'controllers', 'middleware', 'models', 'routes',
  'services', 'utils', 'validators', 'socketHandlers', 'images', 'uploads', 'backups'
];

backendFolders.forEach(folder => {
  const src = path.join(backendSrc, folder);
  const dest = path.join(backendDest, folder);
  copyRecursiveSync(src, dest);
});

// Archivos raíz de backend
['server.js', 'app.js', 'swagger.js', 'package.json', 'package-lock.json', 'Dockerfile', '.dockerignore'].forEach(file => {
  const src = path.join(backendSrc, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(backendDest, file));
  }
});
console.log('   ✅ Backend distribuible actualizado al 100%.');

// 3. Sincronizar infra
console.log('🏗️  3. Sincronizando infraestructura y certificados...');
const infraSrc = path.join(rootDir, 'infra');
const infraDest = path.join(distDir, 'infra');
if (fs.existsSync(infraSrc)) {
  copyRecursiveSync(infraSrc, infraDest);
  console.log('   ✅ Infraestructura sincronizada.');
}

// 4. Copiar y sincronizar .env (.env.production prioritario)
console.log('🔑 4. Sincronizando variables de entorno (.env)...');
const envProdPath = path.join(rootDir, '.env.production');
const envRootPath = path.join(rootDir, '.env');
const targetEnv = fs.existsSync(envProdPath) ? envProdPath : envRootPath;

if (fs.existsSync(targetEnv)) {
  fs.copyFileSync(targetEnv, path.join(distDir, '.env'));
  fs.copyFileSync(targetEnv, path.join(distDir, 'backend', '.env'));
  console.log(`   ✅ Variables .env sincronizadas (desde ${path.basename(targetEnv)}) en raíz y backend.`);
}
if (fs.existsSync(path.join(rootDir, '.env.example'))) {
  fs.copyFileSync(path.join(rootDir, '.env.example'), path.join(distDir, '.env.example'));
}

// 5. Documentación legal y guías
console.log('📄 5. Sincronizando licencias y documentación...');
['TERMINOS_Y_LICENCIA.md', 'LEEME_INSTALACION.txt', 'DOCUMENTACION.md'].forEach(doc => {
  const src = path.join(rootDir, doc);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(distDir, doc));
  }
});

// 6. Scripts ejecutables de producción (.bat y docker-compose)
console.log('🚀 6. Sincronizando docker-compose y ejecutables...');
if (fs.existsSync(path.join(rootDir, 'docker-compose.yml'))) {
  fs.copyFileSync(path.join(rootDir, 'docker-compose.yml'), path.join(distDir, 'docker-compose.yml'));
}
['INICIAR_CON_TUNEL.bat', 'INSTALADOR_AUTOMATICO_PC.bat', 'INSTALADOR_AUTOMATICO_PODMAN.bat', 'iniciar_sistema.bat', 'detener_sistema.bat'].forEach(bat => {
  const src = path.join(rootDir, bat);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(distDir, bat));
  }
});

const scriptsDir = path.join(distDir, 'scripts');
if (!fs.existsSync(scriptsDir)) fs.mkdirSync(scriptsDir, { recursive: true });
if (fs.existsSync(path.join(rootDir, 'scripts', 'iniciar_tunel.js'))) {
  fs.copyFileSync(path.join(rootDir, 'scripts', 'iniciar_tunel.js'), path.join(scriptsDir, 'iniciar_tunel.js'));
}
console.log('   ✅ docker-compose y ejecutables listos.');

// 7. Detección Inteligente de Docker / Podman y generación de .tar
const verificarDocker = process.argv.includes('--con-docker') || process.argv.includes('--docker') || process.argv.includes('--podman');

if (verificarDocker) {
  console.log('\n🐳 7. Verificando estado de Docker / Podman...');
  let motor = null;
  try {
    execSync('podman info', { stdio: 'ignore', timeout: 6000 });
    motor = 'podman';
  } catch (_) {
    try {
      execSync('docker info', { stdio: 'ignore', timeout: 6000 });
      motor = 'docker';
    } catch (_) {}
  }

  if (motor) {
    console.log(`   ✅ Motor de contenedores detectado: ${motor.toUpperCase()}.`);
    try {
      console.log('   ⏳ Reconstruyendo imágenes de producción (dashboard-frontend, dashboard-backend, dashboard-mongo)...');
      execSync(`${motor} compose build frontend backend mongo`, { cwd: rootDir, stdio: 'inherit' });

      console.log('   ⏳ Exportando imágenes al paquete dashboard-images.tar...');
      const tarDistPath = path.join(distDir, 'dashboard-images.tar');
      const tarRootPath = path.join(rootDir, 'dashboard-images.tar');

      const imagenesCandidatas = [
        'dashboard-frontend:latest',
        'dashboard-backend:latest',
        'dashboard-mongo:latest',
        'mongo-express:latest',
        'cloudflare/cloudflared:latest'
      ];
      const imagenesDisponibles = [];
      for (const img of imagenesCandidatas) {
        try {
          execSync(`${motor} image inspect ${img}`, { stdio: 'ignore' });
          imagenesDisponibles.push(img);
        } catch (_) {}
      }

      console.log(`   📦 Empaquetando imágenes para portabilidad: ${imagenesDisponibles.join(', ')}`);
      execSync(`${motor} save -o "${tarDistPath}" ${imagenesDisponibles.join(' ')}`, { cwd: rootDir, stdio: 'inherit' });
      
      try {
        fs.copyFileSync(tarDistPath, tarRootPath);
      } catch (errCopy) {}

      console.log('   🎉 ¡dashboard-images.tar exportado exitosamente!');
    } catch (errMotor) {
      console.warn(`   ⚠️ Error durante la exportación con ${motor}:`, errMotor.message);
    }
  } else {
    console.log('   ℹ️  Ni Podman ni Docker Desktop están en ejecución.');
    console.log('   💡 Se actualizaron todos los archivos de Backend, Frontend compilado y .env.');
    console.log('   (Nota: Si deseas regenerar el archivo monolítico dashboard-images.tar, inicia Podman o Docker y vuelve a ejecutar este script).');
  }
}

console.log('\n============================================================');
console.log('🎉 SINCRONIZACIÓN FINALIZADA CON ÉXITO');
console.log(`📅 Fecha/Hora: ${new Date().toLocaleString()}`);
console.log('============================================================\n');
