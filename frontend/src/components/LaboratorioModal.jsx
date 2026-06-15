import { actualizarEstudio, crearEstudio } from '@/api/laboratorio';
import ModalGeneral from '@/functions/ModalGeneral';
import { UI } from '@/components/ui/UI';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { UIClasses } from '../../src/styles/UIClasses';

export default function LaboratorioModal({ isOpen, onClose, estudio, loading: parentLoading }) {
  const [formData, setFormData] = useState({
    codigoEstudio: '',
    nombreAnalisis: '',
    precio: 0,
    iva: 0
  });

  const [loading, setLoading] = useState(false);
  const [errores, setErrores] = useState({});

  const [ivaPorcentaje, setIvaPorcentaje] = useState(16);

  useEffect(() => {
    if (estudio) {
      const precioV = estudio.precio || 0;
      const ivaV = estudio.iva || 0;
      let porcentajeCalculado = 16;
      
      if (precioV > 0 && ivaV > 0) {
        const prop = (ivaV / precioV) * 100;
        // Si la proporción está muy cerca de 8%, asignamos 8%.
        if (Math.abs(prop - 8) < 0.1) porcentajeCalculado = 8;
      }
      
      setIvaPorcentaje(porcentajeCalculado);
      
      setFormData({
        codigoEstudio: estudio.codigoEstudio || '',
        nombreAnalisis: estudio.nombreAnalisis || '',
        precio: precioV,
        iva: ivaV
      });
    } else {
      setIvaPorcentaje(16);
      setFormData({
        codigoEstudio: '',
        nombreAnalisis: '',
        precio: 0,
        iva: 0
      });
    }
  }, [estudio, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // Manejo especial para el selector de porcentaje de IVA
    if (name === 'ivaPorcentaje') {
      const nuevoPorcentaje = parseInt(value, 10);
      setIvaPorcentaje(nuevoPorcentaje);
      
      setFormData(prev => ({
        ...prev,
        iva: parseFloat((prev.precio * (nuevoPorcentaje / 100)).toFixed(2))
      }));
      return;
    }

    const val = (name === 'precio' || name === 'iva') ? parseFloat(value) || 0 : value;
    
    setFormData(prev => {
      const newState = { ...prev, [name]: val };
      // Auto-calcular IVA si se modifica el precio, basado en el porcentaje seleccionado
      if (name === 'precio') {
        newState.iva = parseFloat((val * (ivaPorcentaje / 100)).toFixed(2));
      }
      return newState;
    });

    // Limpiar error al escribir
    if (errores[name]) {
      setErrores(prev => {
        const newErrs = { ...prev };
        delete newErrs[name];
        return newErrs;
      });
    }
  };

  const validate = () => {
    const newErrs = {};
    if (!formData.codigoEstudio) newErrs.codigoEstudio = 'El código es obligatorio';
    if (!formData.nombreAnalisis) newErrs.nombreAnalisis = 'El nombre es obligatorio';
    setErrores(newErrs);
    return Object.keys(newErrs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      if (estudio) {
        await actualizarEstudio(estudio._id, formData);
        toast.success('Estudio actualizado correctamente');
      } else {
        await crearEstudio(formData);
        toast.success('Estudio creado correctamente');
      }
      onClose();
    } catch (error) {
      console.error('Error al guardar estudio:', error);
      toast.error(error.response?.data?.error || 'Error al guardar el estudio');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalGeneral
      mostrar={isOpen}
      onClose={onClose}
      titulo={estudio ? 'Editar Estudio Clínico' : 'Nuevo Estudio Clínico'}
      useForm={true}
      onSubmit={handleSubmit}
      footer={
        <div className="flex justify-end gap-3 w-full">
          <button
            type="button"
            onClick={onClose}
            className={UIClasses.buttons.secondary}
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={loading}
            className={UIClasses.buttons.primary}
          >
            {loading ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Guardando...</span>
              </div>
            ) : (
              estudio ? 'Actualizar Estudio' : 'Crear Estudio'
            )}
          </button>
        </div>
      }
    >
      <div className={UIClasses.forms.grid}>
        {/* Código */}
        <UI.Input
          label="Código del Estudio"
          name="codigoEstudio"
          value={formData.codigoEstudio}
          onChange={handleChange}
          placeholder="Ej: BHC-01"
          required
          error={errores.codigoEstudio}
        />

        {/* Nombre */}
        <UI.Input
          label="Nombre del Análisis"
          name="nombreAnalisis"
          value={formData.nombreAnalisis}
          onChange={handleChange}
          placeholder="Ej: Biometría Hemática Completa"
          required
          error={errores.nombreAnalisis}
        />

        {/* Precio */}
        <UI.Input
          type="number"
          step="0.01"
          label="Precio Base ($)"
          name="precio"
          value={formData.precio}
          onChange={handleChange}
          required
        />

        {/* Selector Porcentaje IVA */}
        <div className="flex flex-col">
          <label className={UIClasses.forms.label}>Tasa de IVA</label>
          <div className="flex bg-slate-100 p-1 rounded-xl h-[42px] mt-1">
            <button
              type="button"
              onClick={() => handleChange({ target: { name: 'ivaPorcentaje', value: 16 } })}
              className={`flex-1 rounded-lg text-xs font-bold transition-all ${
                ivaPorcentaje === 16 
                  ? UIClasses.modals.selection.active
                  : UIClasses.modals.selection.inactive
              }`}
            >
              16%
            </button>
            <button
              type="button"
              onClick={() => handleChange({ target: { name: 'ivaPorcentaje', value: 8 } })}
              className={`flex-1 rounded-lg text-xs font-bold transition-all ${
                ivaPorcentaje === 8 
                  ? UIClasses.modals.selection.active
                  : UIClasses.modals.selection.inactive
              }`}
            >
              8% (Frontera)
            </button>
          </div>
        </div>

        {/* IVA Calculado */}
        <UI.Input
          type="number"
          step="0.01"
          label={`IVA Calculado ($) al ${ivaPorcentaje}%`}
          name="iva"
          value={formData.iva}
          onChange={handleChange}
          required
        />
      </div>

      <div className={UIClasses.utils.summaryCard || "bg-indigo-50 p-4 rounded-2xl border border-indigo-100 mt-4"}>
        <div className="flex justify-between items-center text-indigo-900 font-bold">
          <span>Total Sugerido:</span>
          <span className="text-xl">${(formData.precio + formData.iva).toFixed(2)}</span>
        </div>
        <p className={UIClasses.text.monoTinyMuted + " text-indigo-400 mt-2 text-center"}>
          Los montos pueden ser ajustados manualmente
        </p>
      </div>
    </ModalGeneral>
  );
}



