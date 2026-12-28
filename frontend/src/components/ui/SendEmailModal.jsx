import React, { useReducer, useEffect } from 'react';
import { toast } from 'react-toastify';
import { 
  EnvelopeIcon, 
  PaperAirplaneIcon, 
  DocumentTextIcon, 
  TableCellsIcon, 
  CodeBracketIcon 
} from '@heroicons/react/24/outline';
import { UI } from '@/components/ui/UI';
import { UIClasses } from '@/styles/UIClasses';
import { enviarFacturaPorCorreo } from '@/api/facturas';
import { enviarCotizacionPorCorreo } from '@/api/cotizaciones';

const initialEmailState = {
  emailDestino: '',
  enviarPDF: true,
  enviarXML: true,
  enviarExcel: false,
  mensajeAdicional: '',
  loading: false
};

function emailReducer(state, action) {
  switch (action.type) {
    case 'INIT':
      return {
        ...state,
        emailDestino: action.defaultEmail || '',
        enviarPDF: true,
        enviarXML: action.documentType === 'factura',
        enviarExcel: action.documentType === 'cotizacion',
        mensajeAdicional: '',
        loading: false
      };
    case 'SET_FIELD':
      return { ...state, [action.field]: action.value };
    case 'SET_LOADING':
      return { ...state, loading: action.loading };
    default:
      return state;
  }
}

export default function SendEmailModal({ isOpen, onClose, documentId, documentType = 'factura', defaultEmail = '', documentFolio = '' }) {
  const styles = UIClasses.sendEmailModal;
  const [state, dispatch] = useReducer(emailReducer, initialEmailState);
  const { emailDestino, enviarPDF, enviarXML, enviarExcel, mensajeAdicional, loading } = state;

  useEffect(() => {
    if (isOpen) {
      dispatch({ type: 'INIT', defaultEmail, documentType });
    }
  }, [isOpen, defaultEmail, documentType]);

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!emailDestino || !emailDestino.includes('@')) {
      toast.error('Ingrese una dirección de correo electrónico válida');
      return;
    }

    if (!enviarPDF && !enviarXML && !enviarExcel) {
      toast.error('Debe seleccionar al menos un formato adjunto (PDF, XML o Excel)');
      return;
    }

    dispatch({ type: 'SET_LOADING', loading: true });
    try {
      const payload = {
        emailDestino,
        enviarPDF,
        enviarXML,
        enviarExcel,
        mensajeAdicional
      };

      if (documentType === 'factura') {
        await enviarFacturaPorCorreo(documentId, payload);
        toast.success(`📧 Factura #${documentFolio || ''} enviada exitosamente a ${emailDestino}`);
      } else {
        await enviarCotizacionPorCorreo(documentId, payload);
        toast.success(`📊 Cotización #${documentFolio || ''} enviada exitosamente a ${emailDestino}`);
      }

      onClose();
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.response?.data?.error || 'Error al enviar el correo';
      toast.error(errorMsg);
    } finally {
      dispatch({ type: 'SET_LOADING', loading: false });
    }
  };

  const modalFooter = (
    <UI.Flex justify="end" gap={3} className="w-full">
      <UI.Btn variant="secondary" onClick={onClose} type="button">
        Cancelar
      </UI.Btn>
      <UI.Btn 
        variant="primary" 
        onClick={handleSubmit}
        icon={PaperAirplaneIcon}
        disabled={loading}
      >
        {loading ? 'Enviando Correo...' : 'Enviar por Correo'}
      </UI.Btn>
    </UI.Flex>
  );

  return (
    <UI.ModalGeneral
      titulo={`Enviar ${documentType === 'factura' ? 'Factura Fiscal' : 'Cotización de Servicios'} por Correo`}
      mostrar={isOpen}
      onClose={onClose}
      tamano="lg"
      footer={modalFooter}
    >
      <UI.Stack gap={6}>
        {/* Banner Informativo */}
        <div className={styles.bannerBox}>
          <div className={styles.bannerIcon}>
            <EnvelopeIcon className="w-6 h-6" />
          </div>
          <div>
            <h4 className={styles.bannerTitle}>
              {documentType === 'factura' ? 'Envío Digital de Factura CFDI' : 'Envío de Propuesta Comercial'}
            </h4>
            <p className={styles.bannerSubtitle}>
              Documento: <strong className="text-slate-800 font-mono">#{documentFolio || 'S/F'}</strong>
            </p>
          </div>
        </div>

        {/* Destinatario */}
        <UI.Input
          label="Correo Electrónico del Destinatario *"
          type="email"
          value={emailDestino}
          onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'emailDestino', value: e.target.value })}
          placeholder="ejemplo@cliente.com"
          required
        />

        {/* Casillas de Formato Adjunto */}
        <div className="space-y-2">
          <UI.Label variant="small">Formatos Adjuntos a Incluir</UI.Label>
          <UI.Grid cols={2} sm={3} gap={3}>
            {/* Casilla PDF */}
            <label className={enviarPDF ? styles.checkboxCardActive : styles.checkboxCardInactive}>
              <input 
                type="checkbox" 
                checked={enviarPDF} 
                onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'enviarPDF', value: e.target.checked })}
                className={UIClasses.forms.checkbox}
              />
              <DocumentTextIcon className="w-5 h-5 text-red-500" />
              <span className={styles.checkboxLabel}>Documento PDF</span>
            </label>

            {/* Casilla XML (Factura) */}
            {documentType === 'factura' && (
              <label className={enviarXML ? styles.checkboxCardActive : styles.checkboxCardInactive}>
                <input 
                  type="checkbox" 
                  checked={enviarXML} 
                  onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'enviarXML', value: e.target.checked })}
                  className={UIClasses.forms.checkbox}
                />
                <CodeBracketIcon className="w-5 h-5 text-amber-500" />
                <span className={styles.checkboxLabel}>XML CFDI 4.0</span>
              </label>
            )}

            {/* Casilla Excel (Cotización) */}
            {documentType === 'cotizacion' && (
              <label className={enviarExcel ? styles.checkboxCardActive : styles.checkboxCardInactive}>
                <input 
                  type="checkbox" 
                  checked={enviarExcel} 
                  onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'enviarExcel', value: e.target.checked })}
                  className={UIClasses.forms.checkbox}
                />
                <TableCellsIcon className="w-5 h-5 text-emerald-500" />
                <span className={styles.checkboxLabel}>Hoja Excel (.xlsx)</span>
              </label>
            )}
          </UI.Grid>
        </div>

        {/* Mensaje Adicional */}
        <div className="space-y-2">
          <UI.Label variant="small">Nota / Mensaje Personalizado (Opcional)</UI.Label>
          <textarea
            rows={3}
            value={mensajeAdicional}
            onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'mensajeAdicional', value: e.target.value })}
            placeholder="Escriba un mensaje personalizado para el cliente..."
            className={UIClasses.forms.textarea}
          />
        </div>
      </UI.Stack>
    </UI.ModalGeneral>
  );
}
