const fs = require('fs');
const xml2js = require('xml2js');
const QRCode = require('qrcode');

const extraerDatosTimbrado = async (xmlPath) => {
  const xml = fs.readFileSync(xmlPath, 'utf8');
  const parser = new xml2js.Parser({ explicitArray: false });

  const result = await parser.parseStringPromise(xml);
  const timbre = result['cfdi:Comprobante']['cfdi:Complemento']['tfd:TimbreFiscalDigital'];

  const uuid = timbre.UUID;
  const selloSAT = timbre.SelloSAT;
  const fe = selloSAT.slice(-8);

  return { uuid, fe };
};

const generarQRDesdeXML = async (xmlPath, factura, servicio) => {
  const { uuid, fe } = await extraerDatosTimbrado(xmlPath);

  const rfcEmisor = factura.rfc;
  const rfcReceptor = factura.receptor || 'XAXX010101000';
  const total = Number(servicio.total).toFixed(2);

  const qrUrl = `https://verificacfdi.facturaelectronica.sat.gob.mx/default.aspx?id=${uuid}&re=${rfcEmisor}&rr=${rfcReceptor}&tt=${total}&fe=${fe}`;
  const qrBuffer = await QRCode.toBuffer(qrUrl);

  return qrBuffer;
};

module.exports = {
  extraerDatosTimbrado,
  generarQRDesdeXML
};

 