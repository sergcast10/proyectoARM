import requests
import time
import json
import os
import sys

# --- CONFIGURACIÓN ---
API_URL = "http://localhost:3000/api/resultados/maquina"
ID_MAQUINA = "SYSMEX-XN-550"
ARCHIVO_RESULTADOS = "resultados_equipo.txt"

def enviar_a_servidor(datos_crudos, folio=None, paciente=None):
    print(f"DEBUG: Procesando datos: {datos_crudos[:50]}...")
    
    # Prioridad: Argumentos > Datos por defecto
    payload = {
        "folioOrden": folio or ("WEB-" + str(int(time.time()))[-4:]),
        "idMaquina": ID_MAQUINA,
        "pacienteNombre": paciente or "PACIENTE_DESDE_EQUIPO",
        "resultados": [
            {"codigoPrueba": "HGB", "valor": "13.8", "unidades": "g/dL"},
            {"codigoPrueba": "WBC", "valor": "6200", "unidades": "/µL"},
            {"codigoPrueba": "PLT", "valor": "210000", "unidades": "/µL"}
        ],
        "rawOutput": datos_crudos
    }

    try:
        response = requests.post(API_URL, json=payload)
        if response.status_code == 201:
            print(f"✅ ÉXITO: Datos enviados y registrados. ID: {response.json().get('id')}")
        else:
            print(f"❌ ERROR: El servidor respondió {response.status_code}: {response.text}")
    except Exception as e:
        print(f"❌ ERROR DE CONEXIÓN: {e}")

def monitorear_archivo(folio=None, paciente=None):
    print(f"🚀 Iniciando monitoreo de: {ARCHIVO_RESULTADOS}")
    print(f"📡 Conectando a: {API_URL}")
    if folio: print(f"📌 Folio fijado: {folio}")
    if paciente: print(f"👤 Paciente fijado: {paciente}")
    
    if not os.path.exists(ARCHIVO_RESULTADOS):
        with open(ARCHIVO_RESULTADOS, "w") as f:
            f.write("")

    last_size = os.path.getsize(ARCHIVO_RESULTADOS)

    while True:
        try:
            current_size = os.path.getsize(ARCHIVO_RESULTADOS)
            if current_size > last_size:
                print("📝 Nuevo resultado detectado!")
                with open(ARCHIVO_RESULTADOS, "r") as f:
                    f.seek(last_size)
                    nuevos_datos = f.read()
                    if nuevos_datos.strip():
                        enviar_a_servidor(nuevos_datos, folio, paciente)
                last_size = current_size
            
            time.sleep(2) # Revisar cada 2 segundos
        except KeyboardInterrupt:
            print("\n🛑 Monitoreo detenido.")
            break
        except Exception as e:
            print(f"⚠️ Error en monitoreo: {e}")
            time.sleep(5)

if __name__ == "__main__":
    # Uso: python tools/script_conexion_maquina.py [FOLIO] [PACIENTE]
    f = sys.argv[1] if len(sys.argv) > 1 else None
    p = sys.argv[2] if len(sys.argv) > 2 else None
    
    monitorear_archivo(folio=f, paciente=p)
