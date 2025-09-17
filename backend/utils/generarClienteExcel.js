import jsPDF from 'jspdf';
import 'jspdf-autotable';

export function generarFacturaPDF(datos, cliente) {
  const doc = new jsPDF();

  doc.setFontSize(14);
  doc.text('Vía Salud Centro Médico y Laboratorio', 20, 20);
  doc.setFontSize(12);
  doc.text('Laboratorio de Análisis Clínicos y Especializados', 20, 28);
  doc.text(`Cliente: ${cliente.nombre} (${cliente.numero})`, 20, 36);

  const cuerpo = datos.map(d => [
    d.fecha,
    d.orden,
    d.paciente,
    d.estudio,
    `$${d.costo.toFixed(2)}`
  ]);

  doc.autoTable({
    startY: 45,
    head: [['Fecha', 'Orden', 'Paciente', 'Estudios', 'Costo']],
    body: cuerpo,
    theme: 'grid',
    styles: { fontSize: 10 }
  });

  const subtotal = datos.reduce((acc, d) => acc + d.costo, 0);
  const iva = subtotal * 0.16;
  const total = subtotal + iva;

  let y = doc.lastAutoTable.finalY + 10;
  doc.text(`Subtotal: $${subtotal.toFixed(2)}`, 20, y);
  doc.text(`IVA (16%): $${iva.toFixed(2)}`, 20, y + 7);
  doc.text(`Total: $${total.toFixed(2)}`, 20, y + 14);

  doc.text('Firma: Dra. Erika Garza Martinez, Directora y Gerente General', 20, y + 30);

  doc.save(`Factura_${cliente.nombre}.pdf`);
}