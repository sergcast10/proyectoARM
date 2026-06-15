import React from 'react';
import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer';

// Es recomendado registrar fuentes personalizadas, pero por ahora usaremos la por defecto (Helvetica).
// Las medidas en react-pdf son en puntos (pt) si no se especifica otra cosa.

const styles = StyleSheet.create({
  page: {
    padding: '40pt',
    fontFamily: 'Helvetica',
    fontSize: 10,
    color: '#333333'
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20
  },
  headerSeparator: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginBottom: 40,
    width: '100%'
  },
  logoContainer: {
    width: 60,
    height: 60,
    backgroundColor: '#4F46E5', // Indigo-600
    justifyContent: 'center',
    alignItems: 'center'
  },
  logoText: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold'
  },
  companyDetails: {
    alignItems: 'flex-end',
    color: '#6B7280'
  },
  companyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 40
  },
  infoBlock: {
    flexDirection: 'column'
  },
  label: {
    color: '#9CA3AF',
    fontSize: 9,
    textTransform: 'uppercase'
  },
  value: {
    color: '#111827',
    fontWeight: 'bold',
    fontSize: 11
  },
  table: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderStyle: 'solid',
    borderRadius: 4,
    marginBottom: 20
  },
  tableRow: {
    flexDirection: "row"
  },
  tableColHeader: {
    width: "25%",
    borderStyle: "solid",
    borderBottomWidth: 1,
    borderRightWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    padding: 8
  },
  tableCol: {
    width: "25%",
    borderStyle: "solid",
    borderBottomWidth: 1,
    borderRightWidth: 1,
    borderColor: '#E5E7EB',
    padding: 8
  },
  tableCellHeader: {
    fontWeight: "bold",
    fontSize: 10,
    color: '#4B5563'
  },
  tableCell: {
    fontSize: 10,
    color: '#374151'
  },
  totalsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 10
  },
  totalsBlock: {
    width: 200,
    padding: 10,
    backgroundColor: '#F9FAFB',
    borderRadius: 4
  },
  totalLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4
  },
  totalLabel: {
    color: '#4B5563'
  },
  totalValue: {
    fontWeight: 'bold',
    color: '#111827'
  },
  grandTotalLabel: {
    color: '#4F46E5', // Indigo-600
    fontWeight: 'bold',
    fontSize: 12
  },
  grandTotalValue: {
    color: '#4F46E5',
    fontWeight: 'bold',
    fontSize: 14
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 40,
    right: 40,
    textAlign: 'center',
    color: '#9CA3AF',
    fontSize: 8,
    paddingTop: 10
  },
  footerSeparator: {
    position: 'absolute',
    bottom: 50,
    left: 40,
    right: 40,
    height: 1,
    backgroundColor: '#E5E7EB'
  }
});

// Mock data para ver cómo queda
const mockFacturaData = {
  numero: "A-1029",
  fechaEmision: new Date().toLocaleDateString(),
  cliente: {
    nombre: "Acme Corporation S.A. de C.V.",
    rfc: "ACME12345678A",
    direccion: "Av. Insurgentes Sur 123, Ciudad de México"
  },
  conceptos: [
    { cant: 1, descripcion: "Servicio de Consultoría IT", precio: 15000 },
    { cant: 2, descripcion: "Licencia de Software Anual", precio: 4500 },
    { cant: 5, descripcion: "Mantenimiento Preventivo", precio: 2000 }
  ]
};

const FacturaDemoPDF = ({ factura = mockFacturaData }) => {
  const subtotal = factura.conceptos.reduce((acc, c) => acc + (c.cant * c.precio), 0);
  const iva = subtotal * 0.16;
  const total = subtotal + iva;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        
        {/* ENCABEZADO */}
        <View style={styles.headerRow}>
          <View style={styles.logoContainer}>
            <Text style={styles.logoText}>LAB</Text>
          </View>
          <View style={styles.companyDetails}>
            <Text style={styles.companyTitle}>FACTURA</Text>
            <Text>Mi Laboratorio S.A. de C.V.</Text>
            <Text>RFC: MLAB990101AXA</Text>
          </View>
        </View>
        <View style={styles.headerSeparator} />

        {/* INFO FACTURA Y CLIENTE */}
        <View style={styles.infoRow}>
          <View style={styles.infoBlock}>
            <Text style={[styles.label, { marginBottom: 4 }]}>Facturar A:</Text>
            <Text style={[styles.value, { marginBottom: 4 }]}>{factura.cliente.nombre}</Text>
            <Text style={{ marginBottom: 4 }}>{factura.cliente.rfc}</Text>
            <Text style={{ marginBottom: 4 }}>{factura.cliente.direccion}</Text>
          </View>
          
          <View style={[styles.infoBlock, { alignItems: 'flex-end' }]}>
            <Text style={[styles.label, { marginBottom: 4 }]}>Nº de Factura</Text>
            <Text style={[styles.value, { marginBottom: 4 }]}>{factura.numero}</Text>
            <View style={{ height: 10 }}></View>
            <Text style={[styles.label, { marginBottom: 4 }]}>Fecha Emitida</Text>
            <Text style={styles.value}>{factura.fechaEmision}</Text>
          </View>
        </View>

        {/* TABLA DE CONCEPTOS */}
        <View style={styles.table}>
          {/* Cabecera Tabla */}
          <View style={styles.tableRow}>
            <View style={[styles.tableColHeader, { width: '10%' }]}><Text style={styles.tableCellHeader}>Cant</Text></View>
            <View style={[styles.tableColHeader, { width: '50%' }]}><Text style={styles.tableCellHeader}>Descripción</Text></View>
            <View style={[styles.tableColHeader, { width: '20%' }]}><Text style={[styles.tableCellHeader, { textAlign: 'right' }]}>P. Unitario</Text></View>
            <View style={[styles.tableColHeader, { width: '20%' }]}><Text style={[styles.tableCellHeader, { textAlign: 'right' }]}>Importe</Text></View>
          </View>

          {/* Filas */}
          {factura.conceptos.map((item, idx) => (
            <View style={styles.tableRow} key={idx}>
              <View style={[styles.tableCol, { width: '10%' }]}><Text style={styles.tableCell}>{item.cant}</Text></View>
              <View style={[styles.tableCol, { width: '50%' }]}><Text style={styles.tableCell}>{item.descripcion}</Text></View>
              <View style={[styles.tableCol, { width: '20%' }]}><Text style={[styles.tableCell, { textAlign: 'right' }]}>${item.precio.toLocaleString('en-US')}</Text></View>
              <View style={[styles.tableCol, { width: '20%' }]}><Text style={[styles.tableCell, { textAlign: 'right' }]}>${(item.cant * item.precio).toLocaleString('en-US')}</Text></View>
            </View>
          ))}
        </View>

        {/* SECCIÓN TOTALES */}
        <View style={styles.totalsRow}>
          <View style={styles.totalsBlock}>
            <View style={styles.totalLine}>
              <Text style={styles.totalLabel}>Subtotal:</Text>
              <Text style={styles.totalValue}>${subtotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
            </View>
            <View style={styles.totalLine}>
              <Text style={styles.totalLabel}>IVA (16%):</Text>
              <Text style={styles.totalValue}>${iva.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
            </View>
            <View style={{ height: 1, backgroundColor: '#E5E7EB', marginVertical: 5 }} />
            <View style={[styles.totalLine, { paddingTop: 2 }]}>
              <Text style={styles.grandTotalLabel}>TOTAL:</Text>
              <Text style={styles.grandTotalValue}>${total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
            </View>
          </View>
        </View>

        {/* PIE DE PÁGINA */}
        <View style={styles.footerSeparator} />
        <Text style={styles.footer}>
          Este documento es una representación impresa de un CFDI.
          Generado automáticamente desde el frontend usando @react-pdf/renderer.
        </Text>
      </Page>
    </Document>
  );
};

export default FacturaDemoPDF;
