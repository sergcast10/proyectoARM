/**
 * Utility functions for formatting dates and text tickets.
 */

function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleDateString('es-MX', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

const generarTextoTicket = (cotizacion) => {
    let texto = '';
    texto += `🧾 Cotización de Servicios Médicos\n\n`;

    const fechaCotizacion = formatDate(cotizacion.fechaCotizacion);
    const fechaVencimiento = formatDate(cotizacion.fechaVencimiento);
    const fechaPaciente = formatDate(cotizacion.fechaPaciente);

    texto += `Fecha de Cotización: ${fechaCotizacion}\n`;
    texto += `Fecha de Vencimiento: ${fechaVencimiento}\n`;
    texto += `Fecha del Paciente: ${fechaPaciente}\n\n`;

    texto += `Cliente: ${cotizacion.cliente || 'N/A'}\n`;
    texto += `Paciente: ${cotizacion.paciente || 'N/A'}\n`;
    texto += `Médico: ${cotizacion.medico || 'N/A'}\n\n`;

    texto += `Servicios:\n`;

    if (Array.isArray(cotizacion.productos)) {
        cotizacion.productos.forEach((p, i) => {
            const servicio = p.servicio || 'Servicio desconocido';
            const precioUnitario = Number(p.precioUnitario || 0);
            const total = Number(p.total || 0);
            texto += `  ${i + 1}. ${servicio} - $${precioUnitario.toFixed(2)} → $${total.toFixed(2)}\n`;
        });
    }

    const subtotales = Number(cotizacion.subtotales || 0);
    const iva = Number(cotizacion.iva || 0);
    const total = Number(cotizacion.total || 0);

    texto += `\nSubtotal: $${subtotales.toFixed(2)}\n`;
    texto += `IVA: $${iva.toFixed(2)}\n`;
    texto += `Total: $${total.toFixed(2)}\n`;
    texto += `\nGracias por confiar en Vía Salud.`;

    return texto;
};

module.exports = {
    formatDate,
    generarTextoTicket
};
