import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import 'react-datepicker/dist/react-datepicker.css';
import App from './App.jsx';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

// 🛡️ Parche global contra Google Translate / Microsoft Edge y extensiones (prevenir removeChild NotFoundError en React)
if (typeof Node === 'function' && Node.prototype) {
  const originalRemoveChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function (child) {
    if (!child || child.parentNode !== this) {
      return child;
    }
    return originalRemoveChild.apply(this, arguments);
  };

  const originalInsertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function (newNode, refNode) {
    if (refNode && refNode.parentNode !== this) {
      return newNode;
    }
    return originalInsertBefore.apply(this, arguments);
  };
}

// 🧹 Limpieza proactiva de cookies residuales en localhost (elimina error 431 Request Header Fields Too Large)
try {
  if (typeof document !== 'undefined' && document.cookie) {
    const paths = ['/', '/api', ''];
    const domains = ['', ';domain=localhost', ';domain=.localhost', ';domain=127.0.0.1'];
    document.cookie.split(';').forEach(c => {
      const eqPos = c.indexOf('=');
      const name = eqPos > -1 ? c.substr(0, eqPos).trim() : c.trim();
      if (name) {
        paths.forEach(p => {
          domains.forEach(d => {
            document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=${p}${d}`;
          });
        });
      }
    });
  }
} catch (e) {
  // Silencioso
}

// ✅ Silenciar errores inevitables de extensiones de Chrome (Message Channel / Web Vitals)
const extensionErrors = [
  'message channel closed',
  'asynchronous response by returning true',
  'chrome.runtime',
  'Duplicate script ID \'fido2-page-script-registration\'',
  'Frame with ID 0 is showing error page',
  'WebSocket is closed before the connection is established',
  'reportAllChanges',
  'reading \'startTime\'',
  'reading "startTime"'
];

const silenceError = (err) => {
  if (!err) return false;
  
  // Capturar texto de mensaje, stack o representación string
  const msg = typeof err === 'string' ? err : 
              (err.message || "") + (err.stack || "") + (err.name || "") + String(err);
              
  const lowerMsg = msg.toLowerCase();
  return extensionErrors.some(trigger => lowerMsg.includes(trigger.toLowerCase()));
};

// 🛡️ Silenciador Proactivo de Consola
const originalError = console.error;
const originalWarn = console.warn;

console.error = (...args) => {
  if (args.some(arg => silenceError(arg))) {
    // Silencio absoluto para ruidos de extensiones/websocket
    return;
  }
  originalError.apply(console, args);
};

console.warn = (...args) => {
  if (args.some(arg => silenceError(arg))) {
    return;
  }
  originalWarn.apply(console, args);
};

window.addEventListener('error', (event) => {
  if (silenceError(event.error) || silenceError(event.message)) {
    event.stopImmediatePropagation();
    event.preventDefault();
  }
}, true);

window.addEventListener('unhandledrejection', (event) => {
  if (silenceError(event.reason)) {
    event.stopImmediatePropagation();
    event.preventDefault();
  }
}, true);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  </StrictMode>
);
