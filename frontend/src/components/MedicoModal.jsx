import { actualizarMedico, crearMedico, vincularEFirmaMedico } from '@/api/medicos';
import { consultarCurpOficial, extraerDatosINE } from '@/api/paciente';
import QRScannerModal from '@/components/ui/QRScannerModal';
import { UI } from '@/components/ui/UI';
import { desglosarCURP } from '@/utils/curpHelper';
import { medicoValidator } from '@/validators/MedicoValidator';
import {
    AcademicCapIcon,
    CameraIcon,
    CheckBadgeIcon,
    DocumentCheckIcon,
    IdentificationIcon,
    KeyIcon,
    ShieldCheckIcon,
    SparklesIcon
} from '@heroicons/react/24/outline';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';

export const ESPECIALIDADES_MEDICAS = [
  'Medicina General',
  'Medicina Familiar',
  'Medicina Interna',
  'Pediatría',
  'Ginecología y Obstetricia',
  'Cirugía General',
  'Cardiología',
  'Traumatología y Ortopedia',
  'Dermatología',
  'Oftalmología',
  'Otorrinolaringología',
  'Neurología',
  'Neurocirugía',
  'Urología',
  'Gastroenterología',
  'Endocrinología',
  'Nefrología',
  'Neumología',
  'Reumatología',
  'Psiquiatría',
  'Radiología e Imagen',
  'Anestesiología',
  'Oncología Médica',
  'Cirugía Oncológica',
  'Hematología',
  'Infectología',
  'Geriatría',
  'Medicina de Urgencias',
  'Medicina Física y Rehabilitación',
  'Alergología e Inmunología',
  'Cirugía Plástica y Reconstructiva',
  'Angiología y Cirugía Vascular',
  'Nutriología Clínica',
  'Patología Clínica',
  'Otra Especialidad'
];

export default function MedicoModal({ isOpen, onClose, medico }) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    getValues,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(medicoValidator),
    defaultValues: {
      nombre: '',
      apellidoPaterno: '',
      apellidoMaterno: '',
      curp: '',
      rfc: '',
      especialidad: 'Medicina General',
      especialidadCustom: '',
      cedulaProfesional: '',
      cedulaEspecialidad: '',
      telefono: '',
      email: '',
      direccionConsultorio: '',
      calle: '',
      numeroExterior: '',
      numeroInterior: '',
      colonia: '',
      codigoPostal: '',
      claveEntidadFederativa: '',
      porcentajeComision: 0
    }
  });

  const [mostrarProfesional, setMostrarProfesional] = useState(true);
  const [mostrarContacto, setMostrarContacto] = useState(true);
  const [mostrarEFirma, setMostrarEFirma] = useState(false);
  const [escaneandoModalINE, setEscaneandoModalINE] = useState(false);
  const [consultandoRenapo, setConsultandoRenapo] = useState(false);
  const [isModalQRScannerOpen, setIsModalQRScannerOpen] = useState(false);
  const modalIneInputRef = useRef(null);

  // Estados locales para la e.firma opcional
  const [fileCer, setFileCer] = useState(null);
  const [fileKey, setFileKey] = useState(null);
  const [passwordEFirma, setPasswordEFirma] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFileCer(null);
      setFileKey(null);
      setPasswordEFirma('');
      setMostrarProfesional(true);
      setMostrarContacto(true);

      if (medico) {
        reset({
          nombre: medico.nombre || '',
          apellidoPaterno: medico.apellidoPaterno || '',
          apellidoMaterno: medico.apellidoMaterno || '',
          curp: medico.curp || '',
          rfc: medico.rfc || '',
          especialidad: medico.especialidad || 'Medicina General',
          especialidadCustom: '',
          cedulaProfesional: medico.cedulaProfesional || '',
          cedulaEspecialidad: medico.cedulaEspecialidad || '',
          telefono: medico.telefono || '',
          email: medico.email || '',
          direccionConsultorio: medico.direccionConsultorio || '',
          calle: medico.calle || '',
          numeroExterior: medico.numeroExterior || '',
          numeroInterior: medico.numeroInterior || '',
          colonia: medico.colonia || '',
          codigoPostal: medico.codigoPostal || '',
          claveEntidadFederativa: medico.claveEntidadFederativa || '',
          porcentajeComision: medico.porcentajeComision || 0
        });
      } else {
        reset({
          nombre: '',
          apellidoPaterno: '',
          apellidoMaterno: '',
          curp: '',
          rfc: '',
          especialidad: 'Medicina General',
          especialidadCustom: '',
          cedulaProfesional: '',
          cedulaEspecialidad: '',
          telefono: '',
          email: '',
          direccionConsultorio: '',
          calle: '',
          numeroExterior: '',
          numeroInterior: '',
          colonia: '',
          codigoPostal: '',
          claveEntidadFederativa: '',
          porcentajeComision: 0
        });
      }
    }
  }, [isOpen, medico, reset]);

  // 🇲🇽 Autodesglose matemático de CURP y RFC en 0 ms
  const curpValue = watch('curp');
  useEffect(() => {
    if (!curpValue) return;
    const curpLimpio = curpValue.trim().toUpperCase();
    if (curpLimpio.length === 18) {
      const datosAuto = desglosarCURP(curpLimpio);
      if (datosAuto) {
        if (!getValues('rfc')) {
          setValue('rfc', curpLimpio.substring(0, 10), { shouldValidate: true, shouldDirty: true });
        }
      }
    }
  }, [curpValue]);

  const rellenarFormulario = (datos) => {
    if (!datos) return;
    const curpNormalizado = (datos.curp || '').trim().toUpperCase();
    const rfcCalculado = datos.rfc || (curpNormalizado ? curpNormalizado.substring(0, 10) : '');

    const valoresActualizados = {
      ...getValues(),
      ...(datos.nombre ? { nombre: datos.nombre } : {}),
      ...(datos.apellidoPaterno ? { apellidoPaterno: datos.apellidoPaterno } : {}),
      ...(datos.apellidoMaterno ? { apellidoMaterno: datos.apellidoMaterno } : {}),
      ...(curpNormalizado ? { curp: curpNormalizado } : {}),
      ...(rfcCalculado ? { rfc: rfcCalculado } : {}),
      ...(datos.especialidad ? { especialidad: datos.especialidad } : {}),
      ...(datos.cedulaProfesional ? { cedulaProfesional: datos.cedulaProfesional } : {}),
      ...(datos.direccion ? { direccionConsultorio: datos.direccion } : {}),
      ...(datos.telefono ? { telefono: datos.telefono } : {})
    };

    reset(valoresActualizados);

    Object.entries(valoresActualizados).forEach(([campo, valor]) => {
      if (valor !== undefined && valor !== null && valor !== '') {
        setValue(campo, valor, { shouldValidate: true, shouldDirty: true, shouldTouch: true });
      }
    });

    setMostrarProfesional(true);
    setMostrarContacto(true);
  };

  const handleModalQRScanSuccess = async (datos) => {
    if (!datos) return;
    rellenarFormulario(datos);

    const curp = (datos.curp || '').trim().toUpperCase();
    if (curp && curp.length === 18 && (!datos.nombre || !datos.apellidoPaterno)) {
      const toastId = toast.loading('🏛️ Obteniendo Nombres oficiales desde RENAPO...');
      try {
        const resRenapo = await consultarCurpOficial(curp);
        toast.dismiss(toastId);
        if (resRenapo.data?.success && resRenapo.data?.data) {
          rellenarFormulario({ ...datos, ...resRenapo.data.data });
          toast.success('✅ Médico autocompletado con datos oficiales de RENAPO');
        }
      } catch (err) {
        toast.dismiss(toastId);
      }
    }
  };

  const handleModalSubirINE = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setEscaneandoModalINE(true);
    const toastId = toast.loading("🤖 Escaneando credencial / cédula...");

    try {
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const base64 = ev.target.result.split(',')[1];
          const res = await extraerDatosINE(base64, file.type || 'image/jpeg');
          toast.dismiss(toastId);

          if (res.data?.success && res.data?.data) {
            rellenarFormulario(res.data.data);
            toast.success("✅ Formulario autocompletado desde la credencial");
          } else {
            toast.error("No se pudieron extraer datos legibles");
          }
        } catch (err) {
          toast.dismiss(toastId);
          toast.error(err.response?.data?.error || "Error al procesar la imagen");
        } finally {
          setEscaneandoModalINE(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      toast.dismiss(toastId);
      toast.error("Error al leer el archivo");
      setEscaneandoModalINE(false);
    }
    e.target.value = '';
  };

  const handleConsultarRenapo = async () => {
    const curpActual = (watch('curp') || '').trim().toUpperCase();
    if (!curpActual || curpActual.length < 18) {
      return Swal.fire({
        icon: 'info',
        title: 'Ingresa un CURP',
        text: 'Escribe el CURP completo de 18 caracteres en el formulario para consultar los datos certificados en RENAPO.'
      });
    }

    setConsultandoRenapo(true);
    const toastId = toast.loading('🏛️ Consultando RENAPO / Registro Civil Oficial...');

    try {
      const res = await consultarCurpOficial(curpActual);
      toast.dismiss(toastId);
      if (res.data?.success && res.data?.data) {
        rellenarFormulario(res.data.data);
        toast.success('✅ Datos oficiales certificados por RENAPO aplicados');
      } else {
        toast.warning('No se encontraron registros oficiales para este CURP');
      }
    } catch (err) {
      toast.dismiss(toastId);
      toast.error(err.response?.data?.error || 'Error al conectar con el servicio de RENAPO');
    } finally {
      setConsultandoRenapo(false);
    }
  };

  const capturarMedico = async (data) => {
    try {
      let medicoGuardadoId = medico?._id;

      // Sanitizar datos para no enviar strings vacíos innecesarios
      const datosLimpios = { ...data };
      if (datosLimpios.especialidad === 'Otra Especialidad' && datosLimpios.especialidadCustom?.trim()) {
        datosLimpios.especialidad = datosLimpios.especialidadCustom.trim();
      }
      delete datosLimpios.especialidadCustom;

      Object.keys(datosLimpios).forEach(k => {
        if (typeof datosLimpios[k] === 'string' && datosLimpios[k].trim() === '') {
          delete datosLimpios[k];
        }
      });

      if (medico?._id) {
        const res = await actualizarMedico(medico._id, datosLimpios);
        medicoGuardadoId = res.data?._id || medico._id;
        Swal.fire('Actualizado', 'Médico actualizado correctamente', 'success');
      } else {
        const res = await crearMedico(datosLimpios);
        medicoGuardadoId = res.data?._id || res.data?.id;
        Swal.fire('Registrado', 'Médico registrado correctamente', 'success');
      }

      // 🔒 Si se adjuntaron archivos de e.firma del SAT (Opcional), vincularlos
      if (fileCer && fileKey && passwordEFirma && medicoGuardadoId) {
        try {
          const formData = new FormData();
          formData.append('cer', fileCer);
          formData.append('key', fileKey);
          formData.append('password', passwordEFirma);

          await vincularEFirmaMedico(medicoGuardadoId, formData);
          toast.success('🔒 e.firma del SAT vinculada y validada con éxito');
        } catch (efirmaErr) {
          toast.warning('El médico se guardó, pero la e.firma presentó un aviso: ' + (efirmaErr.response?.data?.error || efirmaErr.message));
        }
      }

      cerrarModal();
    } catch (error) {
      const errorMsg = error.response?.data?.message || 
                       (error.response?.data?.error && typeof error.response.data.error === 'string' ? error.response.data.error : null) ||
                       error.message || 
                       'Ocurrió un problema inesperado';
      Swal.fire({
        icon: 'error',
        title: 'Error al guardar',
        text: errorMsg
      });
    }
  };

  const cerrarModal = () => {
    reset();
    setFileCer(null);
    setFileKey(null);
    setPasswordEFirma('');
    onClose();
  };

  const nombreCompleto = [watch('nombre'), watch('apellidoPaterno'), watch('apellidoMaterno')].filter(Boolean).join(' ');
  const curpActual = watch('curp');
  const especialidadActual = watch('especialidad');
  const cedulaActual = watch('cedulaProfesional');

  // Opciones de especialidades médicas (preserva cualquier especialidad previa del médico)
  const opcionesEspecialidades = useMemo(() => {
    const espExistente = medico?.especialidad?.trim();
    if (espExistente && !ESPECIALIDADES_MEDICAS.includes(espExistente)) {
      return [espExistente, ...ESPECIALIDADES_MEDICAS];
    }
    return ESPECIALIDADES_MEDICAS;
  }, [medico]);

  if (!isOpen) return null;

  return (
    <UI.ModalGeneral 
      titulo={medico ? 'Editar Médico' : 'Registrar Médico'} 
      subtitulo="Ingresa o verifica los datos oficiales del médico, cédula profesional y e.firma del SAT"
      mostrar={isOpen} 
      onClose={cerrarModal}
      tamano="6xl"
      useForm={true}
      formId="formMedico"
      onSubmit={handleSubmit(capturarMedico)}
      footer={
        <>
          <UI.Btn variant="secondary" onClick={cerrarModal}>
            Cancelar
          </UI.Btn>
          <UI.Btn variant="primary" type="submit" form="formMedico" disabled={isSubmitting}>
            {isSubmitting ? 'Guardando...' : medico ? 'Actualizar Médico' : 'Registrar Médico'}
          </UI.Btn>
        </>
      }
    >
      <div className="space-y-5">
        {/* 🤖 Barra de Autocompletado Rápido con Cámara e IA */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-cyan-500/30 rounded-2xl p-3.5 shadow-lg shadow-cyan-950/20 text-white">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/40">
                <SparklesIcon className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                  Autocompletar Datos del Médico
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/30 text-cyan-300 font-extrabold uppercase">
                    INE / Cédula / CURP
                  </span>
                </h4>
                <p className="text-[11px] text-slate-300">
                  Usa la cámara con auto-captura o valida directamente con RENAPO
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={modalIneInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleModalSubirINE}
              />
              <button
                type="button"
                onClick={() => setIsModalQRScannerOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-cyan-500 text-slate-950 hover:bg-cyan-400 active:scale-95 transition-all shadow-md shadow-cyan-500/20"
              >
                <CameraIcon className="w-4 h-4" />
                Auto-Captura Cámara
              </button>

              <button
                type="button"
                onClick={() => modalIneInputRef.current?.click()}
                disabled={escaneandoModalINE}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700 hover:text-white active:scale-95 transition-all"
              >
                <IdentificationIcon className="w-4 h-4 text-emerald-400" />
                {escaneandoModalINE ? 'Analizando...' : 'Subir Foto INE/Cédula'}
              </button>

              <button
                type="button"
                onClick={handleConsultarRenapo}
                disabled={consultandoRenapo}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600/30 text-indigo-200 border border-indigo-500/40 hover:bg-indigo-600/50 hover:text-white active:scale-95 transition-all"
              >
                <CheckBadgeIcon className="w-4 h-4 text-indigo-400" />
                {consultandoRenapo ? 'Consultando...' : 'Validar RENAPO'}
              </button>
            </div>
          </div>
        </div>

        {/* 🪪 Tarjeta de Verificación Rápida del Médico */}
        {(nombreCompleto || curpActual || especialidadActual) && (
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 shadow-sm animate-fadeIn">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200 text-xs">
              <span className="font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <AcademicCapIcon className="w-4 h-4 text-indigo-600" />
                <span>Perfil del Médico</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                  Verificación Rápida
                </span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-2xs">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Médico</span>
                <span className="font-extrabold text-slate-800 truncate block">Dr(a). {nombreCompleto || 'Sin nombre'}</span>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-2xs">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Especialidad</span>
                <span className="font-bold text-indigo-600 block">{especialidadActual || 'Sin asignar'}</span>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-2xs">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Cédula Profesional</span>
                <span className="font-mono font-black text-slate-700 block">{cedulaActual || 'Sin cédula'}</span>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-2xs">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">CURP / RFC</span>
                <span className="font-mono font-bold text-slate-700 truncate block">
                  {curpActual || watch('rfc') || 'N/D'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Sección 1: Perfil Profesional */}
        <UI.ModalSeleccionado
          titulo="Perfil Profesional y Cédulas"
          mostrar={mostrarProfesional}
          setMostrar={setMostrarProfesional}
          campos={['nombre', 'apellidoPaterno', 'apellidoMaterno', 'curp', 'rfc', 'especialidad', 'cedulaProfesional', 'cedulaEspecialidad']}
          register={register}
          errors={errors}
          watch={watch}
          setValue={setValue}
          tiposCampo={{ especialidad: 'select' }}
          selects={{ especialidad: opcionesEspecialidades }}
          labels={{
            especialidad: 'Especialidad Médica',
            cedulaProfesional: 'Cédula Profesional',
            cedulaEspecialidad: 'Cédula de Especialidad'
          }}
          placeholders={{ 
            especialidad: 'Seleccione especialidad médica...',
            cedulaProfesional: 'Ej. 12345678',
            cedulaEspecialidad: 'Ej. ESP-987654'
          }}
        />

        {/* Campo condicional si elige "Otra Especialidad" */}
        {watch('especialidad') === 'Otra Especialidad' && (
          <div className="mt-3 p-4 bg-indigo-50/70 border border-indigo-200 rounded-2xl animate-fadeIn">
            <label className="text-[11px] font-black uppercase text-indigo-700 tracking-wider block mb-1.5">
              Especificar Nombre de la Especialidad Médica
            </label>
            <input
              type="text"
              placeholder="Ej: Cirugía Cardiovascular, Toxicología Clínica, etc."
              className={UIClasses.forms.input + " bg-white"}
              {...register('especialidadCustom')}
            />
          </div>
        )}

        {/* Sección 2: Contacto y Consultorio */}
        <UI.ModalSeleccionado
          titulo="Contacto y Consultorio"
          mostrar={mostrarContacto}
          setMostrar={setMostrarContacto}
          campos={['telefono', 'email', 'direccionConsultorio', 'calle', 'numeroExterior', 'numeroInterior', 'colonia', 'codigoPostal', 'claveEntidadFederativa', 'porcentajeComision']}
          register={register}
          errors={errors}
          watch={watch}
          setValue={setValue}
          tiposCampo={{ porcentajeComision: 'number', direccionConsultorio: 'textarea' }}
          labels={{ 
            direccionConsultorio: 'Consultorio / Hospital',
            claveEntidadFederativa: 'Clave Entidad (INEGI)',
            numeroExterior: 'Núm. Ext',
            numeroInterior: 'Núm. Int'
          }}
          placeholders={{ 
            direccionConsultorio: 'Ej: Hospital de Especialidades, San José, Consultorio 204',
            calle: 'Ej: Av. Insurgentes Sur',
            codigoPostal: 'Ej. 06000',
            claveEntidadFederativa: 'Ej. 09 (CDMX)',
            porcentajeComision: '% de comisión por estudios referidos'
          }}
        />

        {/* 🔒 Sección 3: Credenciales e.firma del SAT (100% Opcional) */}
        <div className="bg-slate-900 border border-indigo-500/30 rounded-3xl overflow-hidden shadow-lg shadow-indigo-500/5 text-white">
          <button
            type="button"
            onClick={() => setMostrarEFirma(!mostrarEFirma)}
            className="w-full flex items-center justify-between p-4 sm:p-5 hover:bg-slate-800/60 transition-all text-left"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                <ShieldCheckIcon className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-slate-100 flex items-center gap-2">
                  Credenciales de e.firma del SAT
                  <span className="text-[9px] uppercase font-black tracking-wider px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                    Opcional
                  </span>
                  {medico?.eFirmaVinculada && (
                    <span className="text-[9px] uppercase font-black tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      ✓ Vinculada
                    </span>
                  )}
                </h4>
                <p className="text-xs text-slate-400">
                  Permite firmar recetas, reportes y certificados digitalmente con validez oficial ante el SAT
                </p>
              </div>
            </div>
            <span className="text-slate-400 font-bold text-lg">{mostrarEFirma ? '▾' : '▸'}</span>
          </button>

          {mostrarEFirma && (
            <div className="p-5 sm:p-6 border-t border-slate-800 bg-slate-950/60 space-y-4 animate-fadeIn">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Archivo .CER */}
                <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5">
                  <label className="text-xs font-bold text-indigo-300 block mb-1.5 flex items-center gap-1.5">
                    <DocumentCheckIcon className="w-4 h-4 text-emerald-400" />
                    Certificado Digital (.cer):
                  </label>
                  <input
                    type="file"
                    accept=".cer"
                    onChange={(e) => setFileCer(e.target.files?.[0] || null)}
                    className="w-full text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-600 file:text-white hover:file:bg-indigo-500 cursor-pointer"
                  />
                  {fileCer && (
                    <span className="text-[10px] text-emerald-400 font-mono mt-1 block truncate">
                      ✓ Seleccionado: {fileCer.name}
                    </span>
                  )}
                </div>

                {/* Archivo .KEY */}
                <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5">
                  <label className="text-xs font-bold text-indigo-300 block mb-1.5 flex items-center gap-1.5">
                    <KeyIcon className="w-4 h-4 text-amber-400" />
                    Clave Privada (.key):
                  </label>
                  <input
                    type="file"
                    accept=".key"
                    onChange={(e) => setFileKey(e.target.files?.[0] || null)}
                    className="w-full text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-600 file:text-white hover:file:bg-indigo-500 cursor-pointer"
                  />
                  {fileKey && (
                    <span className="text-[10px] text-amber-400 font-mono mt-1 block truncate">
                      ✓ Seleccionado: {fileKey.name}
                    </span>
                  )}
                </div>
              </div>

              {/* Contraseña de Clave Privada */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 max-w-md">
                <label className="text-xs font-bold text-indigo-300 block mb-1.5">
                  Contraseña de la Clave Privada (e.firma):
                </label>
                <div className="relative">
                  <input
                    type={mostrarPassword ? 'text' : 'password'}
                    value={passwordEFirma}
                    onChange={(e) => setPasswordEFirma(e.target.value)}
                    placeholder="Contraseña del SAT para esta e.firma..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarPassword(!mostrarPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 hover:text-slate-200"
                  >
                    {mostrarPassword ? 'Ocultar' : 'Mostrar'}
                  </button>
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  💡 Si no deseas vincularla ahora, puedes dejar estos campos vacíos y guardarlo más adelante.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <QRScannerModal
        isOpen={isModalQRScannerOpen}
        onClose={() => setIsModalQRScannerOpen(false)}
        onScanSuccess={handleModalQRScanSuccess}
      />
    </UI.ModalGeneral>
  );
}
