import React, { useState, useEffect } from 'react';
import { BeakerIcon, CheckIcon, ArrowsRightLeftIcon } from '@heroicons/react/24/outline';
import { extraerDatosMaquina, importarParametrosReporte } from '@/api/maquina';
import { toast } from 'react-toastify';
import { UI } from '@/components/ui/UI';
import { UIClasses } from '@/styles/UIClasses';

export default function SelectorParametrosModal({ isOpen, onClose, idReporte, tipo = 'hematologia' }) {
  const styles = UIClasses.selectorParametrosModal;
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [dataExtraida, setDataExtraida] = useState(null);
  const [seleccionados, setSeleccionados] = useState([]);

  useEffect(() => {
    if (isOpen) {
      cargarDatos();
    } else {
      setDataExtraida(null);
      setSeleccionados([]);
    }
  }, [isOpen]);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const res = await extraerDatosMaquina(tipo);
      setDataExtraida(res.data.data);
      const todos = res.data.data?.parametrosExtraidos?.map(p => p.code) || [];
      setSeleccionados(todos);
    } catch (error) {
      toast.error("Error al conectar con la máquina");
    } finally {
      setLoading(false);
    }
  };

  const toggleSeleccion = (code) => {
    if (seleccionados.includes(code)) {
      setSeleccionados(seleccionados.filter(s => s !== code));
    } else {
      setSeleccionados([...seleccionados, code]);
    }
  };

  const handleImportar = async () => {
    if (seleccionados.length === 0) return toast.warning("Selecciona al menos un parámetro");
    
    setSending(true);
    try {
      const paramsAenviar = dataExtraida.parametrosExtraidos.filter(p => seleccionados.includes(p.code));
      await importarParametrosReporte(idReporte, paramsAenviar);
      toast.success("¡Datos integrados al reporte médico!");
      onClose();
    } catch (error) {
      toast.error("Error al importar datos");
    } finally {
      setSending(false);
    }
  };

  const modalFooter = (
    <UI.Flex justify="end" gap={3} className="w-full">
      <UI.Btn variant="secondary" onClick={onClose} disabled={sending}>
        Cancelar
      </UI.Btn>
      <UI.Btn variant="primary" onClick={handleImportar} disabled={sending || loading || seleccionados.length === 0}>
        {sending ? 'Importando...' : 'Integrar al Reporte'}
      </UI.Btn>
    </UI.Flex>
  );

  return (
    <UI.ModalGeneral
      titulo={`Extracción LIS - Analizador ${tipo.toUpperCase()}`}
      mostrar={isOpen}
      onClose={onClose}
      tamano="3xl"
      footer={modalFooter}
    >
      <UI.Stack gap={6}>
        {loading ? (
          <UI.LoadingState text="Solicitando trama de datos al analizador..." />
        ) : (
          <UI.Stack gap={6}>
            <div className={styles.metaGrid}>
              <div className={styles.metaCard}>
                <span className={styles.metaLabel}>ID Máquina</span>
                <p className={styles.metaValue}>{dataExtraida?.metadata?.idMaquina || 'LIS'}</p>
              </div>
              <div className={styles.metaCard}>
                <span className={styles.metaLabel}>Protocolo</span>
                <p className={styles.metaValue}>{dataExtraida?.metadata?.protocolo || 'HL7/ASTM'}</p>
              </div>
            </div>

            <UI.Stack gap={3}>
              <UI.Label variant="small">Seleccionar parámetros a integrar:</UI.Label>
              
              <UI.Box variant="bordered" className="!p-2">
                <div className={styles.paramsListWrapper}>
                  {dataExtraida?.parametrosExtraidos?.map((param) => {
                    const isSelected = seleccionados.includes(param.code);
                    return (
                      <div 
                        key={param.code}
                        onClick={() => toggleSeleccion(param.code)}
                        className={`${styles.paramItemBase} ${isSelected ? styles.paramItemSelected : styles.paramItemUnselected}`}
                      >
                        <UI.Flex items="center" gap={3}>
                          <div className={`${styles.checkboxBase} ${isSelected ? styles.checkboxSelected : styles.checkboxUnselected}`}>
                            {isSelected && <CheckIcon className="w-3.5 h-3.5 stroke-[3]" />}
                          </div>
                          <div>
                            <p className={styles.paramTitle}>{param.name}</p>
                            <span className={styles.paramMeta}>{param.code} • {param.unit}</span>
                          </div>
                        </UI.Flex>

                        <UI.Flex items="center" gap={3}>
                          <span className={styles.paramValue}>{param.value}</span>
                          <UI.Badge variant={param.flag === 'HIGH' ? 'danger' : param.flag === 'LOW' ? 'warning' : 'success'} text={param.flag || 'NORMAL'} />
                        </UI.Flex>
                      </div>
                    );
                  })}
                </div>
              </UI.Box>
            </UI.Stack>
          </UI.Stack>
        )}
      </UI.Stack>
    </UI.ModalGeneral>
  );
}
