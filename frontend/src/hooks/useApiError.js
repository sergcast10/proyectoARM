import { useMemo } from 'react';

/**
 * Interpreta errores provenientes de Axios/fetch y devuelve datos
 * adecuados para el componente UI.Alert.
 */
export const useApiError = (error) => {
  return useMemo(() => {
    if (!error) return null;
    const status = error.response?.status;
    const data = error.response?.data;
    let title = 'Error';
    let description = 'Ocurrió un problema inesperado.';
    let variant = 'danger';
    if (status >= 500) {
      title = 'Error del servidor';
      description = data?.error || 'Inténtalo de nuevo más tarde.';
    } else if (status === 400) {
      title = 'Solicitud inválida';
      description = data?.error || 'Revisa los datos enviados.';
    } else if (status === 401) {
      title = 'No autorizado';
      description = data?.error || 'Debes iniciar sesión.';
    } else if (status === 404) {
      title = 'No encontrado';
      description = data?.error || 'Recurso inexistente.';
    } else {
      description = data?.error || error.message || description;
    }
    return { title, description, variant };
  }, [error]);
};
