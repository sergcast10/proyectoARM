// tools/verificarDocker.js
const fs = require('fs');
const path = require('path');

console.log('🔍 INICIANDO VERIFICACIÓN DE DOCKERFILES Y CONFIGURACIÓN DOCKER...\n');

let issuesFound = 0;
let warningsFound = 0;

function reportError(message) {
  console.log(`❌ ERROR: ${message}`);
  issuesFound++;
}

function reportWarning(message) {
  console.log(`⚠️  ADVERTENCIA: ${message}`);
  warningsFound++;
}

function reportOk(message) {
  console.log(`✅ OK: ${message}`);
}

// 1. Verificar backend/Dockerfile
const backendDockerPath = path.resolve(__dirname, '../backend/Dockerfile');
if (!fs.existsSync(backendDockerPath)) {
  reportError('No se encontró el Dockerfile del backend en backend/Dockerfile');
} else {
  console.log('--- Analizando backend/Dockerfile ---');
  const content = fs.readFileSync(backendDockerPath, 'utf8');
  
  // A. Comprobar imagen base
  const fromMatch = content.match(/^FROM\s+(.+)$/m);
  if (fromMatch) {
    const baseImage = fromMatch[1].trim();
    reportOk(`Imagen base del backend es: ${baseImage}`);
    if (baseImage.includes(':latest') || !baseImage.includes(':')) {
      reportWarning('La imagen base no especifica una versión fija o usa :latest. Se recomienda una versión fija (ej. node:22-alpine).');
    }
  }

  // B. Comprobar credenciales en código duro en variables de entorno (ENV)
  const lines = content.split(/\r?\n/);
  let inEnv = false;
  const sensitiveKeys = ['SECRET', 'KEY', 'PASSWORD', 'CLIENT_ID', 'CLIENT_SECRET', 'TOKEN'];

  lines.forEach((line, index) => {
    let trimmed = line.trim();
    if (trimmed.startsWith('ENV ')) {
      inEnv = true;
      trimmed = trimmed.substring(4).trim();
    }
    
    if (inEnv) {
      // Si termina en \, es multilínea
      const endsWithBackslash = trimmed.endsWith('\\');
      if (endsWithBackslash) {
        trimmed = trimmed.slice(0, -1).trim();
      } else {
        inEnv = false;
      }
      
      const parts = trimmed.split('=');
      if (parts.length >= 2) {
        const key = parts[0].trim();
        const value = parts.slice(1).join('=').trim();
        
        const isSensitive = sensitiveKeys.some(sKey => key.toUpperCase().includes(sKey));
        if (isSensitive) {
          const isPlaceholder = value.startsWith('$') || value === '' || value.includes('tu_llave_aqui') || value.includes('tu_clave_aqui');
          if (!isPlaceholder && value.length > 5) {
            reportError(`Credencial/Secreto en código duro detectado en Dockerfile del backend (Línea ${index + 1}): ${key}=${value.substring(0, 3)}... (VIOLACIÓN DE SEGURIDAD)`);
          }
        }
      }
    }
  });

  // C. Comprobar instalación de dependencias necesarias para Healthcheck
  if (content.includes('healthcheck') || content.includes('curl') || content.includes('nc')) {
    reportOk('El Dockerfile instala o contiene herramientas de diagnóstico/red.');
  } else {
    reportWarning('El Dockerfile del backend no parece tener comandos curl/netcat instalados. Si docker-compose usa healthcheck con curl o nc, fallará.');
  }
}

// 2. Verificar backend/.dockerignore
const backendIgnorePath = path.resolve(__dirname, '../backend/.dockerignore');
if (!fs.existsSync(backendIgnorePath)) {
  reportWarning('No se encontró backend/.dockerignore. Podrían copiarse archivos locales innecesarios (como node_modules).');
} else {
  console.log('\n--- Analizando backend/.dockerignore ---');
  const ignoreContent = fs.readFileSync(backendIgnorePath, 'utf8');
  const lines = ignoreContent.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
  
  if (lines.includes('node_modules')) {
    reportOk('node_modules está correctamente ignorado en backend/.dockerignore');
  } else {
    reportError('node_modules NO está ignorado en backend/.dockerignore. Esto subirá las dependencias locales de Windows al contenedor Linux, causando fallos de compilación nativa (como argon2/bcrypt).');
  }

  if (lines.includes('package-lock.json')) {
    reportWarning('package-lock.json está ignorado en backend/.dockerignore. Esto impedirá que npm instale las versiones exactas y reproducibles en producción.');
  }
}

// 3. Verificar frontend/Dockerfile
const frontendDockerPath = path.resolve(__dirname, '../frontend/Dockerfile');
if (!fs.existsSync(frontendDockerPath)) {
  reportError('No se encontró el Dockerfile del frontend en frontend/Dockerfile');
} else {
  console.log('\n--- Analizando frontend/Dockerfile ---');
  const content = fs.readFileSync(frontendDockerPath, 'utf8');
  
  // A. Comprobar imagen base
  const fromMatch = content.match(/^FROM\s+(.+)$/m);
  if (fromMatch) {
    const baseImage = fromMatch[1].trim();
    reportOk(`Imagen base del frontend (Builder) es: ${baseImage}`);
  }

  // B. Comprobar variables de entorno expuestas
  if (content.includes('ARG VITE_API_URL') || content.includes('ENV VITE_API_URL')) {
    reportOk('El frontend configura VITE_API_URL en tiempo de compilación correctamente.');
  } else {
    reportWarning('El frontend no parece declarar ARG/ENV para VITE_API_URL. Las llamadas a la API podrían fallar si no se configuran al construir la imagen.');
  }
}

// 4. Verificar docker-compose.yml
const composePath = path.resolve(__dirname, '../docker-compose.yml');
if (!fs.existsSync(composePath)) {
  reportWarning('No se encontró docker-compose.yml en la raíz del proyecto.');
} else {
  console.log('\n--- Analizando docker-compose.yml ---');
  const content = fs.readFileSync(composePath, 'utf8');
  
  // A. Comprobar si expone secretos
  const matches = content.match(/JWT_SECRET:\s*(.+)$/m);
  if (matches && !matches[1].includes('$')) {
    reportError(`Secreto expuesto directamente en docker-compose.yml: ${matches[0].trim()}`);
  } else {
    reportOk('No se detectaron secretos hardcodeados en docker-compose.yml.');
  }
  
  // B. Comprobar healthchecks del backend
  if (content.includes('healthcheck:')) {
    reportOk('Se definieron healthchecks para los servicios en docker-compose.yml.');
  } else {
    reportWarning('No se definieron healthchecks en docker-compose.yml. Se recomienda para monitorear el estado de los contenedores.');
  }
}

console.log('\n============================================================');
console.log('📊 RESUMEN DEL DIAGNÓSTICO:');
console.log(`❌ Errores Críticos: ${issuesFound}`);
console.log(`⚠️  Advertencias:     ${warningsFound}`);
console.log('============================================================');

if (issuesFound > 0) {
  console.log('\n🔴 Se encontraron problemas que impedirán un correcto despliegue o violan las reglas de seguridad. Revisa las indicaciones indicadas arriba.');
} else if (warningsFound > 0) {
  console.log('\n🟡 Todo está listo para construir, pero se sugieren algunas mejoras indicadas en las advertencias.');
} else {
  console.log('\n🟢 ¡Dockerfiles y configuraciones validadas con éxito y sin problemas!');
}
