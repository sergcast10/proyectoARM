import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';

export default function ValidadorPublico() {
  const { hash } = useParams();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchValidacion = async () => {
      try {
        const response = await axios.get(`${import.meta.env.VITE_API_URL}/recetas/validar/${hash}`);
        setData(response.data.data);
      } catch (err) {
        setError('Receta médica no encontrada, caducada o código QR inválido.');
      } finally {
        setLoading(false);
      }
    };

    if (hash) fetchValidacion();
  }, [hash]);

  if (loading) return <div className="flex h-screen items-center justify-center bg-gray-50"><div className="text-xl">Verificando en el sistema...</div></div>;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-xl shadow-lg border border-gray-100">
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-extrabold text-blue-900 border-b pb-4 mb-4">
            Sistema de Validación NOM-024
          </h2>
          
          {error ? (
            <div className="bg-red-50 text-red-700 p-4 rounded-lg flex flex-col items-center">
              <svg className="w-16 h-16 mb-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              <p className="font-semibold text-lg">{error}</p>
            </div>
          ) : (
            <div className="bg-green-50 text-green-800 p-6 rounded-lg border border-green-200 text-left">
              <div className="flex items-center justify-center mb-6">
                <svg className="w-16 h-16 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              </div>
              <h3 className="text-xl font-bold text-center text-green-700 mb-6">RECETA VÁLIDA</h3>
              
              <div className="space-y-3">
                <p><span className="font-semibold text-gray-600">Paciente:</span> <span className="text-gray-900">{data.paciente}</span></p>
                <p><span className="font-semibold text-gray-600">Médico:</span> <span className="text-gray-900">{data.medico}</span></p>
                <p><span className="font-semibold text-gray-600">Expedida:</span> <span className="text-gray-900">{new Date(data.fecha).toLocaleDateString()}</span></p>
              </div>
            </div>
          )}
          
          <div className="mt-8 text-sm text-gray-500 text-center">
             Este documento ha sido verificado criptográficamente mediante el sistema institucional.
          </div>
        </div>
      </div>
    </div>
  );
}
