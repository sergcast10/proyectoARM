import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig, loadEnv } from 'vite';
import svgr from 'vite-plugin-svgr';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ mode }) => {
  // ✅ Carga de variables del entorno desde el directorio raíz
  const envDir = path.resolve(__dirname, '..');
  const env = loadEnv(mode, envDir, '');

  return {
    envDir,
    plugins: [react(), tailwindcss(), svgr()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src')
      }
    },
    optimizeDeps: {
      include: ['qrcode']
    },
    server: {
      allowedHosts: true,
      host: '0.0.0.0',
      port: parseInt(env.PORT_FRONTEND) || parseInt(env.VITE_PORT) || 5000,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:3000',
          changeOrigin: true,
          secure: false,
          configure: (proxy) => {
            proxy.on('error', (err) => {
              if (err.code === 'ECONNRESET' || err.code === 'ECONNREFUSED' || err.name === 'AggregateError') return;
              console.warn('[vite] Proxy API error:', err.message);
            });
          }
        },
        '/socket.io': {
          target: 'http://127.0.0.1:3000',
          changeOrigin: true,
          ws: true,
          configure: (proxy) => {
            proxy.on('error', (err) => {
              if (err.code === 'ECONNRESET' || err.code === 'ECONNREFUSED' || err.name === 'AggregateError') return;
              console.warn('[vite] Proxy socket error:', err.message);
            });
          }
        }
      },
      hmr: {
        host: 'localhost',
        protocol: 'ws'
      }
    }
  };
});