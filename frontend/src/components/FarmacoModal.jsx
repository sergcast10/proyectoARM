import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { XCircleIcon, CheckCircleIcon, SparklesIcon } from '@heroicons/react/24/outline';
import { UI } from '@/components/ui/UI';
import { UIClasses } from '@/styles/UIClasses';
import { farmacoSchema } from '@/validators/FarmacoValidator';

export default function FarmacoModal({ isOpen, onClose, editItem, onSave }) {
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(farmacoSchema),
    defaultValues: {
      nombreComercial: '',
      nombreGenerico: '',
      presentacion: '',
      categoria: 'otros',
      fraccionControl: 'libre_venta',
      precioCosto: 0,
      precioVenta: 0,
      stockMinimo: 5,
      puntoReorden: 10,
      ubicacionAlmacen: 'Estante Principal',
      codigoBarras: '',
      claveInsumo: '',
      descripcion: '',
      activo: true,
      requiereReceta: false,
      enFarmacia: true
    }
  });

  useEffect(() => {
    if (editItem) {
      reset({
        nombreComercial: editItem.nombreComercial || '',
        nombreGenerico: editItem.nombreGenerico || '',
        presentacion: editItem.presentacion || '',
        categoria: editItem.categoria || 'otros',
        fraccionControl: editItem.fraccionControl || 'libre_venta',
        precioCosto: editItem.precioCosto || 0,
        precioVenta: editItem.precioVenta || 0,
        stockMinimo: editItem.stockMinimo || 5,
        puntoReorden: editItem.puntoReorden || 10,
        ubicacionAlmacen: editItem.ubicacionAlmacen || 'Estante Principal',
        codigoBarras: editItem.codigoBarras || '',
        claveInsumo: editItem.claveInsumo || '',
        descripcion: editItem.descripcion || '',
        activo: typeof editItem.activo === 'boolean' ? editItem.activo : true,
        requiereReceta: Boolean(editItem.requiereReceta),
        enFarmacia: typeof editItem.enFarmacia === 'boolean' ? editItem.enFarmacia : true
      });
    } else {
      reset({
        nombreComercial: '',
        nombreGenerico: '',
        presentacion: '',
        categoria: 'otros',
        fraccionControl: 'libre_venta',
        precioCosto: 0,
        precioVenta: 0,
        stockMinimo: 5,
        puntoReorden: 10,
        ubicacionAlmacen: 'Estante Principal',
        codigoBarras: '',
        claveInsumo: '',
        descripcion: '',
        activo: true,
        requiereReceta: false,
        enFarmacia: true
      });
    }
  }, [editItem, isOpen, reset]);

  if (!isOpen) return null;

  const onSubmit = async (data) => {
    await onSave(data);
  };

  return (
    <div className={UIClasses.modals.overlay}>
      <UI.AnimatedBox animation="modal" className={UIClasses.modals.container + " max-w-2xl"}>
        <div className="p-6 bg-slate-900 text-white relative overflow-hidden flex justify-between items-center">
          <div>
            <h2 className="text-lg font-black text-white">
              {editItem ? 'Editar Medicamento & Precios' : 'Nuevo Medicamento en Catálogo'}
            </h2>
            <p className="text-xs text-slate-400">Vademécum & Farmacia Pro · Validación con Zod</p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <XCircleIcon className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <UI.Input 
                label="Nombre Comercial"
                placeholder="Ej. Paracetamol Tempra"
                {...register('nombreComercial')}
              />
              {errors.nombreComercial && (
                <p className="text-rose-500 text-[10px] mt-1 font-bold">{errors.nombreComercial.message}</p>
              )}
            </div>
            <div>
              <UI.Input 
                label="Nombre Genérico / Sustancia"
                placeholder="Ej. Paracetamol 500mg"
                {...register('nombreGenerico')}
              />
              {errors.nombreGenerico && (
                <p className="text-rose-500 text-[10px] mt-1 font-bold">{errors.nombreGenerico.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <UI.Input 
                label="Presentación"
                placeholder="Ej. Caja con 20 Tabletas"
                {...register('presentacion')}
              />
              {errors.presentacion && (
                <p className="text-rose-500 text-[10px] mt-1 font-bold">{errors.presentacion.message}</p>
              )}
            </div>
            <div>
              <UI.Select 
                label="Categoría"
                value={watch('categoria')}
                onChange={(e) => setValue('categoria', e.target.value)}
                options={[
                  { id: 'analgesicos', nombre: 'Analgésicos' },
                  { id: 'antibioticos', nombre: 'Antibióticos' },
                  { id: 'antiinflamatorios', nombre: 'Antiinflamatorios' },
                  { id: 'antihistaminicos', nombre: 'Antihistamínicos' },
                  { id: 'antivirales', nombre: 'Antivirales' },
                  { id: 'cardiovasculares', nombre: 'Cardiovasculares' },
                  { id: 'neurologicos', nombre: 'Neurológicos' },
                  { id: 'endocrinos', nombre: 'Endocrinos' },
                  { id: 'gastrointestinales', nombre: 'Gastrointestinales' },
                  { id: 'otros', nombre: 'Otros' }
                ]}
              />
            </div>
            <div>
              <UI.Select 
                label="Control Sanitario (COFEPRIS)"
                value={watch('fraccionControl')}
                onChange={(e) => setValue('fraccionControl', e.target.value)}
                options={[
                  { id: 'libre_venta', nombre: 'Libre Venta (OTC)' },
                  { id: 'receta', nombre: 'Requiere Receta' },
                  { id: 'antibiotico', nombre: 'Antibiótico (Retener)' },
                  { id: 'controlado_f1', nombre: 'Controlado Frac. I' },
                  { id: 'controlado_f2', nombre: 'Controlado Frac. II' },
                  { id: 'controlado_f3', nombre: 'Controlado Frac. III' }
                ]}
              />
            </div>
          </div>

          {/* Precios e Inventario */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <div>
              <UI.Input 
                label="Precio Costo ($)"
                type="number"
                step="0.01"
                min="0"
                {...register('precioCosto')}
              />
            </div>
            <div>
              <UI.Input 
                label="Precio Venta ($)"
                type="number"
                step="0.01"
                min="0"
                {...register('precioVenta')}
              />
            </div>
            <div>
              <UI.Input 
                label="Stock Mínimo"
                type="number"
                min="0"
                {...register('stockMinimo')}
              />
            </div>
            <div>
              <UI.Input 
                label="Ubicación Almacén"
                placeholder="Ej. Estante A-2"
                {...register('ubicacionAlmacen')}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <UI.Input 
              label="Código de Barras / EAN-13"
              placeholder="Ej. 7501234567890"
              {...register('codigoBarras')}
            />
            <UI.Input 
              label="Clave SSA / Cuadro Básico"
              placeholder="Ej. 010.000.0104.00"
              {...register('claveInsumo')}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Descripción y Propiedades</label>
            <textarea 
              rows={2}
              {...register('descripcion')}
              placeholder="Indicaciones principales, notas de administración..."
              className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center gap-6 p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs font-bold text-slate-700">
            <label className="flex items-center gap-2 cursor-pointer">
              <input 
                type="checkbox" 
                {...register('requiereReceta')}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
              />
              Requiere Receta Médica
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input 
                type="checkbox" 
                {...register('enFarmacia')}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
              />
              Disponible en Farmacia
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <UI.Btn 
              type="button" 
              variant="secondary" 
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancelar
            </UI.Btn>
            <UI.Btn 
              type="submit" 
              variant="primary" 
              icon={CheckCircleIcon}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Guardando...' : (editItem ? 'Guardar Cambios' : 'Registrar Fármaco')}
            </UI.Btn>
          </div>
        </form>
      </UI.AnimatedBox>
    </div>
  );
}
