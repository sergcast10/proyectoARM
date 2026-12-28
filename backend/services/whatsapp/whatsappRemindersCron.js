const Cita = require('../../models/citas');
const WhatsAppConfig = require('../../models/WhatsAppConfig');

/**
 * Módulo especializado en la programación y envío automático de recordatorios
 * de citas médicas 24 horas previas por WhatsApp.
 */
class WhatsAppRemindersCron {
  constructor(whatsappService) {
    this.whatsappService = whatsappService;
    this.iniciado = false;
    this.intervalId = null;
  }

  iniciar() {
    if (this.iniciado) return;
    this.iniciado = true;

    // Ejecutar verificación inicial a los 10 segundos
    setTimeout(() => {
      this.ejecutarRecordatoriosCitasManana().catch(err => {
        console.warn('⚠️ [WhatsApp] Error en ciclo inicial de recordatorios:', err.message);
      });
    }, 10000);

    // Revisar periódicamente cada 30 minutos
    this.intervalId = setInterval(() => {
      this.ejecutarRecordatoriosCitasManana().catch(err => {
        console.warn('⚠️ [WhatsApp] Error en ciclo periódico de recordatorios:', err.message);
      });
    }, 30 * 60 * 1000);

    console.log('⏰ [WhatsApp] Cron de Recordatorios Automáticos de Citas (24h) iniciado.');
  }

  detener() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.iniciado = false;
  }

  // 🔍 Buscar citas del día siguiente y enviar recordatorio interactivo
  async ejecutarRecordatoriosCitasManana() {
    const ahora = new Date();
    const mananaInicio = new Date(ahora);
    mananaInicio.setDate(ahora.getDate() + 1);
    mananaInicio.setHours(0, 0, 0, 0);

    const mananaFin = new Date(ahora);
    mananaFin.setDate(ahora.getDate() + 1);
    mananaFin.setHours(23, 59, 59, 999);

    const configs = await WhatsAppConfig.find({ botActivo: true }).catch(() => []);
    const tenantIds = new Set(configs.map(c => String(c.tenantId)));
    tenantIds.add('6a9ab69279bcc86d3d170bce');

    for (const tid of tenantIds) {
      const sesion = this.whatsappService.obtenerSesion(tid);
      if (sesion.estado !== 'conectado' || !sesion.client) continue;

      try {
        const citasManana = await Cita.find({
          tenantId: tid,
          fechaHora: { $gte: mananaInicio, $lte: mananaFin },
          estado: { $in: ['pendiente', 'agendada'] },
          recordatorio24hEnviado: { $ne: true }
        }).populate('paciente').populate('medico');

        for (const cita of citasManana) {
          const telefono = cita.paciente?.telefono || cita.pacienteTelefono;
          if (!telefono) continue;

          const nombrePac = cita.paciente 
            ? `${cita.paciente.nombre} ${cita.paciente.apellidoPaterno || cita.paciente.apellido || ''}`.trim() 
            : (cita.pacienteNombre || 'Paciente');

          const nombreMed = cita.medico 
            ? `Dr(a). ${cita.medico.nombre} ${cita.medico.apellidoPaterno || ''}`.trim() 
            : 'su médico especialista';

          const horaTexto = new Date(cita.fechaHora).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: true });
          const fechaTexto = new Date(cita.fechaHora).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
          const clinicaNombre = sesion.configBot?.nombreClinica || 'Clínica & Laboratorio';

          const mensaje = `⏰ *RECORDATORIO DE CITA MÉDICA*\n\n` +
            `Estimado(a) *${nombrePac}*,\n` +
            `Le recordamos que tiene una cita médica programada para el día de *mañana*:\n\n` +
            `• 👨‍⚕️ *Especialista:* ${nombreMed}\n` +
            `• 📋 *Motivo / Consulta:* ${cita.motivoVisita || 'Consulta Médica'}\n` +
            `• 📅 *Fecha:* ${fechaTexto}\n` +
            `• ⏰ *Hora:* ${horaTexto}\n` +
            `• 🏥 *Clínica:* ${clinicaNombre}\n\n` +
            `Por favor, responda a este mensaje con un número para confirmar o cancelar:\n\n` +
            `👉 *1* - Para *CONFIRMAR* su asistencia.\n` +
            `👉 *2* - Para *CANCELAR* su cita.\n\n` +
            `¡Agradecemos su puntualidad! Le recomendamos llegar 10 minutos antes. 🩺`;

          try {
            await this.whatsappService.enviarTexto(telefono, mensaje, 'sistema', null, tid);
            cita.recordatorio24hEnviado = true;
            await cita.save();
            console.log(`⏰ [WhatsApp - Tenant ${tid}] Recordatorio 24h enviado exitosamente a ${nombrePac} (${telefono})`);
          } catch (envErr) {
            console.warn(`⚠️ Error enviando recordatorio a ${telefono}:`, envErr.message);
          }
        }
      } catch (errLoop) {
        console.error(`Error buscando citas para recordatorio en tenant ${tid}:`, errLoop.message);
      }
    }
  }
}

module.exports = WhatsAppRemindersCron;
