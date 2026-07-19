import requests
import time
import json
import os
import sys
import threading

# INSTALACIÓN REQUERIDA: pip install pyserial requests
try:
    import serial
except ImportError:
    print("❌ ERROR: La librería 'pyserial' no está instalada.")
    print("Ejecuta: pip install pyserial")
    sys.exit(1)

# --- CONFIGURACIÓN POR DEFECTO ---
API_URL = "http://localhost:3000/api/resultados/maquina"
API_KEY = os.getenv("MACHINE_API_KEY", "MI_CLAVE_SECRETA_123") # Cambiar según .env
ID_MAQUINA = "EQUIPO-SERIAL-AUTO"
PUERTO_SERIAL_DEFAULT = "COM3"
BAUD_RATE_DEFAULT = 9600
# Tiempo de espera (segundos) tras el último dato recibido para considerar el mensaje completo
BUFFER_TIMEOUT = 2.0 

class SerialBuffer:
    def __init__(self, callback, timeout=2.0):
        self.buffer = []
        self.last_received = 0
        self.callback = callback
        self.timeout = timeout
        self.lock = threading.Lock()
        self.timer = None

    def add(self, line):
        with self.lock:
            self.buffer.append(line)
            self.last_received = time.time()
            
            if self.timer:
                self.timer.cancel()
            
            self.timer = threading.Timer(self.timeout, self.flush)
            self.timer.start()

    def flush(self):
        with self.lock:
            if not self.buffer:
                return
            
            full_content = "\n".join(self.buffer)
            print(f"📦 Bloque completo recibido ({len(self.buffer)} líneas). Enviando...")
            self.callback(full_content)
            self.buffer = []
            self.timer = None

def enviar_a_servidor(datos_crudos, folio=None, paciente=None):
    payload = {
        "folioOrden": folio or ("SERIAL-" + str(int(time.time()))[-4:]),
        "idMaquina": ID_MAQUINA,
        "pacienteNombre": paciente or "PACIENTE_SERIAL",
        "resultados": [], # Dejar vacío para que labExtractor del backend lo procese
        "rawOutput": datos_crudos
    }

    try:
        headers = {"X-API-KEY": API_KEY}
        response = requests.post(API_URL, json=payload, headers=headers)
        if response.status_code == 201:
            print(f"✅ Datos registrados exitosamente. ID: {response.json().get('id')}")
        else:
            print(f"❌ Error servidor ({response.status_code}): {response.text}")
    except Exception as e:
        print(f"❌ Error conexión: {e}")

def leer_puerto_serial(puerto, baudrate, folio=None, paciente=None):
    print(f"🚀 Iniciando conexión en {puerto} a {baudrate} bps...")
    
    # Inicializar buffer con callback de envío
    buffer_manager = SerialBuffer(lambda data: enviar_a_servidor(data, folio, paciente), timeout=BUFFER_TIMEOUT)
    
    try:
        with serial.Serial(puerto, baudrate, timeout=1) as ser:
            print(f"📡 Escuchando equipo... (Timeout de buffer: {BUFFER_TIMEOUT}s)")
            while True:
                linea = ser.readline().decode('utf-8', errors='ignore').strip()
                if linea:
                    print(f"📥 {linea}")
                    buffer_manager.add(linea)
                time.sleep(0.05)
    except serial.SerialException as e:
        print(f"❌ Error al abrir puerto {puerto}: {e}")
    except KeyboardInterrupt:
        print("\n🛑 Conexión cerrada.")

if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description='Script de conexión serial para equipos de laboratorio.')
    parser.add_argument('--port', type=str, default=PUERTO_SERIAL_DEFAULT, help='Puerto COM (ej: COM3, /dev/ttyUSB0)')
    parser.add_argument('--baud', type=int, default=BAUD_RATE_DEFAULT, help='Velocidad (baudrate)')
    parser.add_argument('--folio', type=str, help='Folio de la orden (opcional)')
    parser.add_argument('--paciente', type=str, help='Nombre del paciente (opcional)')
    
    args = parser.parse_args()
    
    leer_puerto_serial(args.port, args.baud, args.folio, args.paciente)
