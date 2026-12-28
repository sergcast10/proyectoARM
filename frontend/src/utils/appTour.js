import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';

/**
 * Tour Interactivo Global para la Plataforma LABSYS PRO
 */
export const iniciarTourGlobal = (onComplete) => {
  const driverObj = driver({
    showProgress: true,
    animate: true,
    allowClose: true,
    doneBtnText: '¡Finalizar Tour! 🎉',
    nextBtnText: 'Siguiente ▶',
    prevBtnText: '◀ Anterior',
    onDestroyed: () => {
      if (onComplete) onComplete();
    },
    steps: [
      {
        element: '#tour-topbar-brand',
        popover: {
          title: '🏥 ¡Bienvenido a LABSYS PRO!',
          description: 'Esta es tu plataforma integral para la gestión médica, laboratorio clínico LIS, agenda de citas, facturación SAT y atención automatizada por WhatsApp.',
          side: 'bottom',
          align: 'start'
        }
      },
      {
        element: '#tour-sidebar',
        popover: {
          title: '📑 Barra de Navegación Lateral',
          description: 'Aquí encontrarás todos los módulos organizados por áreas: Panel Principal, Recepción & Consulta, Laboratorio Clínico, Caja & Facturación y Administración.',
          side: 'right',
          align: 'start'
        }
      },
      {
        element: '#tour-nav-citas',
        popover: {
          title: '📅 Agenda Médica y Citas',
          description: 'Programa y administra citas médicas, asigna consultorios y especialistas, y visualiza el calendario interactivo con alertas automáticas.',
          side: 'right',
          align: 'center'
        }
      },
      {
        element: '#tour-nav-pacientes',
        popover: {
          title: '👤 Expedientes y Pacientes',
          description: 'Gestiona historiales clínicos 360°, antecedentes médicos, alergias y escanea credenciales INE o códigos QR para registro inmediato.',
          side: 'right',
          align: 'center'
        }
      },
      {
        element: '#tour-nav-laboratorio',
        popover: {
          title: '🧪 Laboratorio y Analizadores LIS',
          description: 'Catálogo de estudios, captura y validación de resultados clínicos, conexión en tiempo real con máquinas por puerto serie o red (HL7).',
          side: 'right',
          align: 'center'
        }
      },
      {
        element: '#tour-nav-whatsapp',
        popover: {
          title: '📱 Agente Inteligente WhatsApp',
          description: 'Asistente virtual con Inteligencia Artificial capaz de confirmar citas, entregar resultados de laboratorio en PDF y responder dudas a los pacientes.',
          side: 'right',
          align: 'center'
        }
      },
      {
        element: '#tour-jarvis-btn',
        popover: {
          title: '🎙️ Asistente de Voz Jarvis (IA)',
          description: '¡Tu copiloto inteligente! Puedes activar el micrófono para dictar notas de evolución, consultar citas o pedir reportes usando tu voz.',
          side: 'left',
          align: 'center'
        }
      },
      {
        element: '#tour-topbar-notifications',
        popover: {
          title: '🔔 Centro de Notificaciones',
          description: 'Recibe avisos en tiempo real sobre citas programadas para el día de hoy, resultados validados y actividad de los usuarios.',
          side: 'bottom',
          align: 'end'
        }
      },
      {
        element: '#tour-topbar-help',
        popover: {
          title: '❓ Centro de Ayuda y Guía',
          description: 'Puedes hacer clic aquí o presionar "Alt + G" en cualquier momento para volver a ver este tour o consultar las respuestas a dudas comunes (FAQ).',
          side: 'bottom',
          align: 'end'
        }
      }
    ]
  });

  driverObj.drive();
};
