import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import 'react-datepicker/dist/react-datepicker.css';
import App from './App.jsx';

// ✅ Silenciar errores inevitables de extensiones de Chrome (Message Channel)
const extensionErrors = [
  'message channel closed',
  'asynchronous response by returning true',
  'chrome.runtime',
  'Duplicate script ID \'fido2-page-script-registration\'',
  'Frame with ID 0 is showing error page',
  'WebSocket is closed before the connection is established'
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

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
