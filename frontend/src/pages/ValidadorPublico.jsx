import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { 
  ShieldCheckIcon, 
  ExclamationTriangleIcon, 
  CheckBadgeIcon, 
  UserIcon, 
  AcademicCapIcon, 
  CalendarDaysIcon,
  LockClosedIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import { UI, UIClasses } from '@/components/ui/UI';

export default function ValidadorPublico() {
  const { hash } = useParams();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const fetchValidacion = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/recetas/validar/${hash}`);
      setData(response.data.data);
    } catch (err) {
      setError('Receta médica no encontrada, caducada o código QR inválido.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (hash) {
      fetchValidacion();
    } else {
      setLoading(false);
      setError('No se proporcionó un código hash de validación.');
    }
  }, [hash]);

  return (
    <div className={UIClasses.auth.screen}>
      {/* Orbes de fondo dinámicos */}
      <div className={UIClasses.auth.bgOrbIndigo} />
      <div className={UIClasses.auth.bgOrbEmerald} />

      <UI.AnimatedBox animation="entrance" className={UIClasses.validadorPublico.container}>
        {/* Cabecera Institucional */}
        <div className={UIClasses.validadorPublico.headerWrapper}>
          <div className={UIClasses.auth.logoWrapper}>
            <ShieldCheckIcon className={UIClasses.validadorPublico.headerIcon} />
          </div>
          <div>
            <h1 className={UIClasses.validadorPublico.title}>
              Validación NOM-024
            </h1>
            <p className={UIClasses.auth.subtitle}>
              Verificación de Receta Médica Electrónica
            </p>
          </div>
        </div>

        {/* Tarjeta Principal con componentes de UI */}
        <UI.Box variant="card" className={`${UIClasses.auth.card} ${UIClasses.validadorPublico.card}`}>
          {loading ? (
            <UI.LoadingState text="Consultando firma criptográfica..." className={UIClasses.validadorPublico.loading} />
          ) : error ? (
            <UI.Stack gap={4} className="text-center">
              <UI.Alert 
                variant="danger" 
                icon={ExclamationTriangleIcon}
                title="Validación Fallida"
                description={error}
              />
              <div className={UIClasses.validadorPublico.retryWrapper}>
                <UI.Btn 
                  variant="secondary" 
                  size="sm"
                  icon={ArrowPathIcon}
                  onClick={fetchValidacion}
                >
                  Reintentar verificación
                </UI.Btn>
              </div>
            </UI.Stack>
          ) : data ? (
            <UI.Stack gap={4}>
              {/* Alerta de Certificación NOM-024 */}
              <UI.Alert
                variant="success"
                icon={CheckBadgeIcon}
                title="Documento Auténtico y Válido"
                description="Cumple con los estándares de firma digital y registro clínico."
              />

              {/* Información Desglosada con ItemRow */}
              <UI.Stack gap={2}>
                <UI.ItemRow
                  icon={UserIcon}
                  title="Paciente"
                  value={data.paciente}
                  className={UIClasses.validadorPublico.itemRow}
                />
                <UI.ItemRow
                  icon={AcademicCapIcon}
                  title="Médico Tratante"
                  value={data.medico}
                  className={UIClasses.validadorPublico.itemRow}
                />
                <UI.ItemRow
                  icon={CalendarDaysIcon}
                  title="Fecha de Expedición"
                  value={data.fecha ? new Date(data.fecha).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A'}
                  className={UIClasses.validadorPublico.itemRow}
                />
              </UI.Stack>

              {/* Pie con Candado de Seguridad */}
              <div className={UIClasses.validadorPublico.cryptoFooter}>
                <LockClosedIcon className={UIClasses.validadorPublico.lockIcon} />
                <span>Certificado Criptográfico Oficial</span>
              </div>
            </UI.Stack>
          ) : null}
        </UI.Box>

        {/* Footer Institucional */}
        <div className={UIClasses.auth.footerWrapper}>
          <p className={UIClasses.auth.footerText}>
            Sistema de Salud Digital • NOM-024-SSA3
          </p>
        </div>
      </UI.AnimatedBox>
    </div>
  );
}
