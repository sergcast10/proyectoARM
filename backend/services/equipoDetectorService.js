const { execFile, exec } = require('child_process');
const os = require('os');
const net = require('net');

/**
 * Servicio de Detección Dinámica y Comunicación con Analizadores de Laboratorio Reales
 * Monitorea conexiones físicas USB/Serie (Puertos COM) y sockets de red LAN/Wi-Fi (HL7 MLLP / TCP).
 */
class EquipoDetectorService {
  constructor() {
    this.io = null;
    this.equiposConectados = new Map();
    this.intervaloEscaneo = null;
    this.servidorHL7 = null;
    this.puertoHL7 = 2575; // Puerto estándar MLLP / HL7 para analizadores de laboratorio
  }

  setIO(io) {
    this.io = io;
    this.iniciarMonitoreoHardware();
    this.iniciarServidorRedHL7();
  }

  /**
   * Obtiene la información de red del servidor local (IPs del host donde corre el LIS)
   * Útil para que el operador sepa a qué IP apuntar el analizador de laboratorio.
   */
  obtenerInfoServidor() {
    const interfaces = os.networkInterfaces();
    const ips = [];
    let ipPrincipal = '127.0.0.1';

    for (const [nombre, addrs] of Object.entries(interfaces)) {
      for (const addr of addrs) {
        if (addr.family === 'IPv4' && !addr.internal) {
          const esVirtual = /virtual|vethernet|wsl|loopback|pseudo/i.test(nombre);
          ips.push({
            interfaz: nombre,
            ip: addr.address,
            mascara: addr.netmask,
            esVirtual
          });
          // Priorizar adaptadores físicos (Ethernet / Wi-Fi)
          if ((ipPrincipal === '127.0.0.1' || esVirtual) && !esVirtual) {
            ipPrincipal = addr.address;
          } else if (ipPrincipal === '127.0.0.1') {
            ipPrincipal = addr.address;
          }
        }
      }
    }

    return {
      hostname: os.hostname(),
      puertoHL7: this.puertoHL7,
      ipPrincipal,
      interfaces: ips
    };
  }

  /**
   * Obtiene la lista actual de equipos activos detectados físicamente
   */
  obtenerEquiposDetectados() {
    return Array.from(this.equiposConectados.values());
  }

  /**
   * Registra la conexión física o de red de un analizador
   */
  conectarEquipo(datos) {
    const id = datos.id || `EQUIPO-${Date.now().toString().slice(-4)}`;
    const nuevo = {
      id,
      nombre: datos.nombre || id,
      fabricante: datos.fabricante || 'Analizador Clínico',
      area: datos.area || 'Laboratorio Clínico',
      tipoConexion: datos.tipoConexion || 'USB / LAN',
      puertoOIp: datos.puertoOIp || 'Auto-detect',
      protocolo: datos.protocolo || 'HL7 v2.5 / ASTM',
      estado: 'online',
      icon: datos.icon || (datos.tipoConexion?.includes('USB') || datos.tipoConexion?.includes('COM') ? '🔌' : '📡'),
      conectadoEn: new Date()
    };

    this.equiposConectados.set(id, nuevo);

    if (this.io) {
      this.io.emit('maquina:conectada', nuevo);
      this.io.emit('maquinas:detectadas', this.obtenerEquiposDetectados());
    }

    console.log(`🔌 [LIS Detector] Analizador real detectado: ${nuevo.nombre} en ${nuevo.puertoOIp}`);
    return nuevo;
  }

  /**
   * Registra la desconexión física de un equipo
   */
  desconectarEquipo(id) {
    if (this.equiposConectados.has(id)) {
      const eliminado = this.equiposConectados.get(id);
      this.equiposConectados.delete(id);

      if (this.io) {
        this.io.emit('maquina:desconectada', { id, nombre: eliminado.nombre });
        this.io.emit('maquinas:detectadas', this.obtenerEquiposDetectados());
      }

      console.log(`🔌 [LIS Detector] Analizador desconectado: ${eliminado.nombre}`);
      return true;
    }
    return false;
  }

  /**
   * Escaneo periódico de hardware para detectar puertos COM/USB reales en Windows/Linux
   */
  iniciarMonitoreoHardware() {
    this.escanearPuertosLocales();

    // Escanear periódicamente cada 5 segundos para detectar plug & play
    if (!this.intervaloEscaneo) {
      this.intervaloEscaneo = setInterval(() => {
        this.escanearPuertosLocales();
      }, 5000);
    }
  }

  /**
   * Escanea puertos serie y dispositivos USB-Serial conectados en el equipo
   * FILTRO CRÍTICO: Excluye puertos virtuales de Bluetooth y módems del sistema
   */
  escanearPuertosLocales() {
    if (os.platform() === 'win32') {
      const psArgs = [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; Get-CimInstance Win32_PnPEntity -Filter \"PNPClass = 'Ports'\" | Select-Object DeviceID, Name, Manufacturer | ConvertTo-Json -Compress"
      ];
      
      execFile('powershell.exe', psArgs, { timeout: 3500 }, (err, stdout) => {
        if (!err && stdout && stdout.trim()) {
          try {
            const raw = JSON.parse(stdout);
            const list = Array.isArray(raw) ? raw : [raw];
            const puertosActuales = new Set();

            list.forEach(item => {
              if (!item || !item.Name) return;

              const nombreLower = (item.Name || '').toLowerCase();
              const fabLower = (item.Manufacturer || '').toLowerCase();

              // Descartar puertos virtuales de Bluetooth que no corresponden a analizadores físicos
              if (
                nombreLower.includes('bluetooth') ||
                nombreLower.includes('vínculo') ||
                nombreLower.includes('vinculo') ||
                nombreLower.includes('bth') ||
                fabLower.includes('bluetooth')
              ) {
                return;
              }

              const match = item.Name.match(/\((COM\d+)\)/i);
              const comName = match ? match[1].toUpperCase() : item.Name;
              const portId = `PORT-${comName}`;
              puertosActuales.add(portId);

              if (!this.equiposConectados.has(portId)) {
                this.conectarEquipo({
                  id: portId,
                  nombre: item.Name.replace(/\s*\(COM\d+\)/i, '') || `Analizador ${comName}`,
                  fabricante: item.Manufacturer || 'Dispositivo USB/Serie',
                  area: 'Laboratorio / Entrada Serial',
                  tipoConexion: `USB (${comName})`,
                  puertoOIp: `${comName} (9600-8-N-1)`,
                  protocolo: 'ASTM 1381 / RS232',
                  icon: '🔌'
                });
              }
            });

            // Detectar desconexión de puertos USB retirados
            for (const [id, eq] of this.equiposConectados.entries()) {
              if (id.startsWith('PORT-') && !puertosActuales.has(id)) {
                this.desconectarEquipo(id);
              }
            }
          } catch (e) {
            // Salida vacía o no JSON
          }
        }
      });
    } else {
      // En Linux / Mac, listar dispositivos /dev/ttyUSB* y /dev/ttyACM*
      exec('ls /dev/ttyUSB* /dev/ttyACM* 2>/dev/null', (err, stdout) => {
        if (!err && stdout) {
          const ports = stdout.split(/\r?\n/).map(p => p.trim()).filter(Boolean);
          const puertosActuales = new Set();

          ports.forEach(port => {
            const portId = `PORT-${port.replace('/dev/', '')}`;
            puertosActuales.add(portId);

            if (!this.equiposConectados.has(portId)) {
              this.conectarEquipo({
                id: portId,
                nombre: `Analizador ${port.replace('/dev/', '')}`,
                fabricante: 'Dispositivo USB/Serie',
                area: 'Laboratorio',
                tipoConexion: 'USB Serial',
                puertoOIp: port,
                protocolo: 'ASTM / RS232',
                icon: '🔌'
              });
            }
          });

          for (const [id, eq] of this.equiposConectados.entries()) {
            if (id.startsWith('PORT-') && !puertosActuales.has(id)) {
              this.desconectarEquipo(id);
            }
          }
        }
      });
    }
  }

  /**
   * Prueba una conexión TCP hacia un puerto e IP específica con timeout
   */
  probarPuertoTCP(ip, puerto, timeoutMs = 700) {
    return new Promise((resolve) => {
      const socket = new net.Socket();
      let terminado = false;

      socket.setTimeout(timeoutMs);

      socket.on('connect', () => {
        if (!terminado) {
          terminado = true;
          socket.destroy();
          resolve(true);
        }
      });

      socket.on('timeout', () => {
        if (!terminado) {
          terminado = true;
          socket.destroy();
          resolve(false);
        }
      });

      socket.on('error', () => {
        if (!terminado) {
          terminado = true;
          socket.destroy();
          resolve(false);
        }
      });

      try {
        socket.connect(puerto, ip);
      } catch (e) {
        resolve(false);
      }
    });
  }

  /**
   * Realiza un escaneo activo de la subred local (ARP table + sweep de puertos comunes de analizadores)
   */
  async escanearRedLAN() {
    return new Promise((resolve) => {
      exec('arp -a', async (err, stdout) => {
        if (err || !stdout) {
          return resolve({ success: true, dispositivos: [], mensaje: 'No se encontraron dispositivos en la tabla ARP' });
        }

        const lineas = stdout.split(/\r?\n/);
        const ipsCandidatas = new Set();
        const ipRegex = /\b(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})\b/;

        for (const linea of lineas) {
          const match = linea.match(ipRegex);
          if (match) {
            const ip = match[1];
            // Ignorar direcciones especiales, loopback, broadcast y multicast
            if (
              !ip.startsWith('127.') &&
              !ip.startsWith('224.') &&
              !ip.startsWith('239.') &&
              !ip.startsWith('255.') &&
              !ip.endsWith('.255') &&
              !ip.endsWith('.0')
            ) {
              ipsCandidatas.add(ip);
            }
          }
        }

        const puertosAnalizador = [2575, 5100, 4001, 8080, 80];
        const resultados = [];

        // Escanear puertos comunes en paralelo para las IPs encontradas
        const promesas = Array.from(ipsCandidatas).slice(0, 30).map(async (ip) => {
          const puertosAbiertos = [];
          for (const puerto of puertosAnalizador) {
            const abierto = await this.probarPuertoTCP(ip, puerto, 600);
            if (abierto) {
              puertosAbiertos.push(puerto);
            }
          }

          let tipoDetectado = 'Dispositivo de Red';
          let sugerenciaNombre = `Dispositivo (${ip})`;
          let protocolo = 'TCP / IP';

          if (puertosAbiertos.includes(2575)) {
            tipoDetectado = 'Analizador HL7 / MLLP';
            sugerenciaNombre = `Analizador LIS (${ip})`;
            protocolo = 'HL7 v2.x MLLP';
          } else if (puertosAbiertos.includes(5100)) {
            tipoDetectado = 'Analizador Mindray / Bioquímica';
            sugerenciaNombre = `Mindray Analyzer (${ip})`;
            protocolo = 'Mindray TCP v2.5';
          } else if (puertosAbiertos.includes(4001)) {
            tipoDetectado = 'Adaptador Serial-Ethernet (Moxa/Lantronix)';
            sugerenciaNombre = `Gateway Serial (${ip})`;
            protocolo = 'ASTM sobre TCP';
          } else if (puertosAbiertos.length > 0) {
            tipoDetectado = `Host con puertos [${puertosAbiertos.join(', ')}]`;
          }

          const dispositivo = {
            ip,
            puertosAbiertos,
            esAnalizador: puertosAbiertos.length > 0,
            tipoDetectado,
            sugerenciaNombre,
            protocolo
          };

          // Si tiene puertos de analizador abiertos (2575, 5100, 4001), registrarlo automáticamente
          if (puertosAbiertos.some(p => [2575, 5100, 4001].includes(p))) {
            const idNet = `AUTO-NET-${ip.replace(/\./g, '-')}`;
            if (!this.equiposConectados.has(idNet)) {
              this.conectarEquipo({
                id: idNet,
                nombre: sugerenciaNombre,
                fabricante: tipoDetectado,
                area: 'Laboratorio Automatizado',
                tipoConexion: `Ethernet LAN (${ip})`,
                puertoOIp: `${ip}:${puertosAbiertos[0]}`,
                protocolo,
                icon: '📡'
              });
            }
          }

          resultados.push(dispositivo);
        });

        await Promise.all(promesas);

        // Ordenar primero los que tienen puertos abiertos
        resultados.sort((a, b) => b.puertosAbiertos.length - a.puertosAbiertos.length);

        resolve({
          success: true,
          total: resultados.length,
          dispositivos: resultados,
          equiposDetectados: this.obtenerEquiposDetectados()
        });
      });
    });
  }

  /**
   * Prueba y conecta un analizador de red manualmente indicado por el usuario
   */
  async probarYConectarEquipoManual(datos) {
    const { ip, puerto = 2575, nombre, fabricante, area, protocolo } = datos;
    if (!ip) {
      throw new Error('Debe proporcionar la dirección IP del analizador');
    }

    const puertoNum = parseInt(puerto, 10) || 2575;
    const socketAbierto = await this.probarPuertoTCP(ip, puertoNum, 2000);

    const id = `MANUAL-${ip.replace(/\./g, '-')}-${puertoNum}`;
    const equipoRegistrado = this.conectarEquipo({
      id,
      nombre: nombre || `Analizador (${ip})`,
      fabricante: fabricante || 'Analizador de Laboratorio',
      area: area || 'Laboratorio Clínico',
      tipoConexion: `Ethernet LAN (${ip})`,
      puertoOIp: `${ip}:${puertoNum}`,
      protocolo: protocolo || (puertoNum === 2575 ? 'HL7 v2.5 / MLLP' : 'TCP Raw / ASTM'),
      icon: '📡'
    });

    return {
      equipo: equipoRegistrado,
      socketAbierto,
      mensaje: socketAbierto 
        ? `¡Conexión TCP verificada con éxito en ${ip}:${puertoNum}!` 
        : `Analizador registrado en el LIS. Nota: El puerto ${ip}:${puertoNum} aún no respondió al sondeo inicial (el analizador se conectará cuando transmita resultados).`
    };
  }

  /**
   * Servidor TCP en puerto LIS para recibir conexiones HL7 de analizadores de red LAN/Wi-Fi
   */
  iniciarServidorRedHL7() {
    if (this.servidorHL7) return;

    try {
      this.servidorHL7 = net.createServer((socket) => {
        const ipRemota = socket.remoteAddress?.replace(/^.*:/, '') || '127.0.0.1';
        console.log(`🌐 [LIS HL7] Conexión de analizador entrante desde: ${ipRemota}`);

        socket.on('data', (data) => {
          const mensajeStr = data.toString();
          // Detectar analizador por mensaje HL7 MSH
          if (mensajeStr.includes('MSH|')) {
            const campos = mensajeStr.split('|');
            const sendingApp = campos[2] || campos[3] || `ANALIZADOR-LAN-${ipRemota}`;
            const idNet = `NET-${sendingApp.replace(/[^a-zA-Z0-9_-]/g, '')}-${ipRemota}`;

            if (!this.equiposConectados.has(idNet)) {
              this.conectarEquipo({
                id: idNet,
                nombre: sendingApp,
                fabricante: 'Analizador LAN / Wi-Fi',
                area: 'Laboratorio Clínico',
                tipoConexion: `Ethernet LAN (${ipRemota})`,
                puertoOIp: `${ipRemota}:${this.puertoHL7}`,
                protocolo: 'HL7 MLLP v2.x',
                icon: '📡'
              });
            }
          }
        });

        socket.on('error', (err) => {
          console.error('Error en socket analizador HL7:', err.message);
        });
      });

      this.servidorHL7.listen(this.puertoHL7, () => {
        console.log(`📡 [LIS HL7] Escuchando analizadores de laboratorio en puerto TCP ${this.puertoHL7}`);
      });

      this.servidorHL7.on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
          console.log(`⚠️ [LIS HL7] Puerto ${this.puertoHL7} en uso, analizadores pueden conectarse por rutas HTTP.`);
        }
      });
    } catch (error) {
      console.error('Error iniciando servidor HL7:', error.message);
    }
  }
}

module.exports = new EquipoDetectorService();
