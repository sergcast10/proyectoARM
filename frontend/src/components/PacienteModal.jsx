import { listaClientes } from '@/api/clientes';
import { actualizarPaciente, crearPaciente, extraerDatosINE, consultarCurpOficial } from '@/api/paciente';
import { desglosarCURP } from '@/utils/curpHelper';
import { UI } from '@/components/ui/UI';
import { pacienteSchema } from '@/validators/PacienteValidator';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import Swal from 'sweetalert2';
import { toast } from 'react-toastify';
import { IdentificationIcon, SparklesIcon, QrCodeIcon, CheckBadgeIcon, CameraIcon } from '@heroicons/react/24/outline';
import QRScannerModal from '@/components/ui/QRScannerModal';
import { UIClasses } from '../../src/styles/UIClasses';

export default function PacienteModal({ isOpen, onClose, paciente, onGuardadoExitoso }) {
  const {
    register,
    handleSubmit,
    setValue,
    reset,
    getValues,
    watch,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(pacienteSchema),
    defaultValues: {
      nombre: '',
      apellidoPaterno: '',
      apellidoMaterno: '',
      genero: '',
      fechaNacimiento: '',
      curp: '',
      telefono: '',
      direccion: '',
      email: '',
      padreTutor: '',
      tipoSangre: 'N/A',
      alergias: '',
      avisosMedicos: '',
      comentarios: '',
      ofertas: false,
      clienteId: ''
    }
  });

  const [clientes, setClientes] = useState([]);
  const [mostrarIdentidad, setMostrarIdentidad] = useState(true);
  const [mostrarContacto, setMostrarContacto] = useState(true);
  const [mostrarMedico, setMostrarMedico] = useState(true);
  const [mostrarHistorial, setMostrarHistorial] = useState(false);
  const [mostrarExtras, setMostrarExtras] = useState(false);
  const [escaneandoModalINE, setEscaneandoModalINE] = useState(false);
  const [isModalQRScannerOpen, setIsModalQRScannerOpen] = useState(false);
  const modalIneInputRef = useRef(null);

  const rellenarFormulario = (datos) => {
    if (!datos) return;

    let fNac = '';
    if (datos.fechaNacimiento) {
      const match = String(datos.fechaNacimiento).match(/(\d{4})[-/](\d{2})[-/](\d{2})/);
      if (match) {
        fNac = `${match[1]}-${match[2]}-${match[3]}`;
      } else {
        const d = new Date(datos.fechaNacimiento);
        if (!isNaN(d.getTime())) fNac = d.toISOString().split('T')[0];
      }
    }

    let gen = 'Otro';
    const g = String(datos.genero || '').toUpperCase();
    if (g.startsWith('MASC') || g === 'H' || g === 'M') gen = 'Masculino';
    else if (g.startsWith('FEM') || g === 'F') gen = 'Femenino';

    const curpNormalizado = (datos.curp || '').trim().toUpperCase();

    const valoresActualizados = {
      ...getValues(),
      ...(datos.nombre ? { nombre: datos.nombre } : {}),
      ...(datos.apellidoPaterno ? { apellidoPaterno: datos.apellidoPaterno } : {}),
      ...(datos.apellidoMaterno ? { apellidoMaterno: datos.apellidoMaterno } : {}),
      ...(curpNormalizado ? { curp: curpNormalizado } : {}),
      ...(fNac ? { fechaNacimiento: fNac } : {}),
      ...(gen ? { genero: gen } : {}),
      ...(datos.direccion ? { direccion: datos.direccion } : {}),
      ...(datos.telefono ? { telefono: datos.telefono } : {}),
      ...(datos.entidadFederativa ? { entidadFederativa: datos.entidadFederativa } : {}),
      ...(datos.municipio ? { municipio: datos.municipio } : {})
    };

    reset(valoresActualizados);

    Object.entries(valoresActualizados).forEach(([campo, valor]) => {
      if (valor !== undefined && valor !== null && valor !== '') {
        setValue(campo, valor, { shouldValidate: true, shouldDirty: true, shouldTouch: true });
      }
    });

    setMostrarIdentidad(true);
    if (datos.direccion || datos.telefono) {
      setMostrarContacto(true);
    }
  };

  const handleModalQRScanSuccess = async (datos) => {
    if (!datos) return;
    rellenarFormulario(datos);

    // 🏛️ Si se extrajo el CURP pero faltan los nombres, consultar RENAPO automáticamente
    const curp = (datos.curp || '').trim().toUpperCase();
    if (curp && curp.length === 18 && (!datos.nombre || !datos.apellidoPaterno)) {
      const toastId = toast.loading('🏛️ Obteniendo Nombres oficiales desde RENAPO...');
      try {
        const resRenapo = await consultarCurpOficial(curp);
        toast.dismiss(toastId);
        if (resRenapo.data?.success && resRenapo.data?.data) {
          rellenarFormulario({
            ...datos,
            ...resRenapo.data.data
          });
          toast.success('✅ Expediente completado con datos oficiales de RENAPO');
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
    const toastId = toast.loading("🤖 Escaneando credencial INE...");

    try {
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const base64 = ev.target.result.split(',')[1];
          const res = await extraerDatosINE(base64, file.type || 'image/jpeg');
          toast.dismiss(toastId);

          if (res.data?.success && res.data?.data) {
            const datos = res.data.data;
            rellenarFormulario(datos);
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

  const [consultandoRenapo, setConsultandoRenapo] = useState(false);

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

  const curpValue = watch('curp');
  useEffect(() => {
    if (!curpValue) return;
    const curpLimpio = curpValue.trim().toUpperCase();
    if (curpLimpio.length === 18) {
      const datosAuto = desglosarCURP(curpLimpio);
      if (datosAuto) {
        if (!getValues('fechaNacimiento') && datosAuto.fechaNacimiento) {
          setValue('fechaNacimiento', datosAuto.fechaNacimiento, { shouldValidate: true, shouldDirty: true });
        }
        if ((!getValues('genero') || getValues('genero') === 'Otro') && datosAuto.genero) {
          setValue('genero', datosAuto.genero, { shouldValidate: true, shouldDirty: true });
        }
        if (!getValues('entidadFederativa') && datosAuto.entidadFederativa) {
          setValue('entidadFederativa', datosAuto.entidadFederativa, { shouldValidate: true, shouldDirty: true });
        }
      }
    }
  }, [curpValue]);

  const fechaNac = watch('fechaNacimiento');
  const calcularEdad = (fecha) => {
    if (!fecha) return null;
    const nacimiento = new Date(fecha);
    const hoy = new Date();
    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const mes = hoy.getMonth() - nacimiento.getMonth();
    if (mes < 0 || (mes === 0 && hoy.getDate() < nacimiento.getDate())) {
      edad--;
    }
    return edad >= 0 ? `${edad} años` : null;
  };
  const edadActual = calcularEdad(fechaNac);

  const cerrarModal = () => {
    reset({
      nombre: '',
      apellidoPaterno: '',
      apellidoMaterno: '',
      genero: '',
      fechaNacimiento: '',
      curp: '',
      telefono: '',
      direccion: '',
      email: '',
      padreTutor: '',
      tipoSangre: 'N/A',
      alergias: '',
      avisosMedicos: '',
      comentarios: '',
      ofertas: false,
      clienteId: ''
    });
    onClose();
  };

  const capturarPaciente = async (data) => {
    if (data.clienteId && !clientes.some((c) => c._id === data.clienteId)) {
      return Swal.fire({ icon: 'error', title: 'Cliente inválido', text: 'El cliente seleccionado no es válido' });
    }

    const pacienteData = {
      ...data,
      clienteId: data.clienteId || null,
      fechaNacimiento: new Date(data.fechaNacimiento).toISOString(),
      comentarios: typeof data.comentarios === 'string' ? data.comentarios.replace(/<[^>]+>/g, '') : '',
      ofertas: Boolean(data.ofertas)
    };

    try {
      let guardado = null;
      if (paciente && paciente._id) {
        const res = await actualizarPaciente(paciente._id, pacienteData);
        guardado = res?.data || { _id: paciente._id, ...pacienteData };
        Swal.fire('Actualizado', 'Paciente actualizado correctamente', 'success');
      } else {
        const res = await crearPaciente(pacienteData);
        guardado = res?.data;
        Swal.fire('Registrado', 'Paciente creado correctamente', 'success');
      }
      if (onGuardadoExitoso && guardado) {
        onGuardadoExitoso(guardado);
      }
      cerrarModal();
    } catch (error) {
      const mensaje = error.response?.data?.message || 
                      (typeof error.response?.data?.error === 'string' ? error.response.data.error : null) || 
                      'Ocurrió un problema inesperado';
      Swal.fire({ icon: 'error', title: 'Error al guardar', text: String(mensaje) });
    }
  };

  const cargarClientes = async () => {
    try {
      const res = await listaClientes();
      setClientes(res.data || []);
    } catch (error) {
      console.error('Error al cargar clientes:', error.message);
    }
  };

  useEffect(() => {
    if (isOpen) {
      cargarClientes();
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && paciente) {
      rellenarFormulario(paciente);
    }
  }, [isOpen, paciente]);

  const expandirTodo = () => {
    setMostrarIdentidad(true);
    setMostrarContacto(true);
    setMostrarMedico(true);
    setMostrarExtras(true);
  };

  const colapsarTodo = () => {
    setMostrarIdentidad(false);
    setMostrarContacto(false);
    setMostrarMedico(false);
    setMostrarExtras(false);
  };

  const nombreCompleto = [watch('nombre'), watch('apellidoPaterno'), watch('apellidoMaterno')].filter(Boolean).join(' ');
  const curpActual = watch('curp');
  const direccionActual = watch('direccion');
  const telefonoActual = watch('telefono');
  const entidadActual = watch('entidadFederativa');

  if (!isOpen) return null;

  return (
    <UI.ModalGeneral 
      titulo={paciente?._id ? 'Editar Paciente' : 'Registrar Paciente'} 
      subtitulo="Ingresa o verifica los datos oficiales del paciente para su expediente clínico"
      mostrar={isOpen} 
      onClose={cerrarModal}
      tamano="6xl"
      useForm={true}
      formId="formPaciente"
      onSubmit={handleSubmit(capturarPaciente)}
      footer={
        <>
          <UI.Btn variant="secondary" onClick={cerrarModal}>
            Cancelar
          </UI.Btn>
          <UI.Btn variant="primary" type="submit" form="formPaciente" disabled={isSubmitting}>
            {isSubmitting ? 'Guardando...' : paciente?._id ? 'Actualizar Paciente' : 'Registrar Paciente'}
          </UI.Btn>
        </>
      }
    >
      <div className="space-y-5">
        {/* 🤖 Barra de Autocompletado Rápido con Cámara e IA */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/20 rounded-2xl p-4 shadow-lg text-white">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center justify-center shrink-0">
                <SparklesIcon className="w-5 h-5 animate-pulse" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-white tracking-wide">
                    Autocompletar Datos del Paciente
                  </h4>
                  <span className="text-[9px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-bold uppercase tracking-wider">
                    INE / QR / CURP
                  </span>
                </div>
                <p className="text-xs text-slate-300 font-normal">
                  Usa la cámara para auto-captura inteligente o valida directamente con RENAPO.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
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
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-cyan-500 text-slate-950 hover:bg-cyan-400 active:scale-95 transition-all shadow-md shadow-cyan-500/20"
              >
                <CameraIcon className="w-4 h-4" />
                Auto-Captura Cámara
              </button>

              <button
                type="button"
                onClick={() => modalIneInputRef.current?.click()}
                disabled={escaneandoModalINE}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/10 text-slate-200 border border-white/10 hover:bg-white/20 hover:text-white active:scale-95 transition-all"
              >
                <IdentificationIcon className="w-4 h-4 text-emerald-400" />
                {escaneandoModalINE ? 'Analizando...' : 'Subir Foto'}
              </button>

              <button
                type="button"
                onClick={handleConsultarRenapo}
                disabled={consultandoRenapo}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-600/40 text-indigo-200 border border-indigo-500/30 hover:bg-indigo-600/60 hover:text-white active:scale-95 transition-all"
              >
                <CheckBadgeIcon className="w-4 h-4 text-indigo-400" />
                {consultandoRenapo ? 'Consultando...' : 'Validar RENAPO'}
              </button>
            </div>
          </div>
        </div>

        {/* 🪪 Tarjeta de Verificación Rápida (Solo cuando hay datos cargados) */}
        {(nombreCompleto || curpActual) && (
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 shadow-sm animate-fadeIn">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-200 text-xs">
              <span className="font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <span>📋 Resumen del Expediente Extraído</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                  Verificación Rápida
                </span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={expandirTodo}
                  className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 underline"
                >
                  Expandir todo
                </button>
                <span className="text-slate-300">•</span>
                <button
                  type="button"
                  onClick={colapsarTodo}
                  className="text-[11px] font-bold text-slate-500 hover:text-slate-700 underline"
                >
                  Contraer todo
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-2xs">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Nombre Completo</span>
                <span className="font-extrabold text-slate-800 truncate block">{nombreCompleto || 'Sin especificar'}</span>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-2xs">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">CURP</span>
                <span className="font-mono font-black text-indigo-600 block">{curpActual || 'Sin especificar'}</span>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-2xs">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Fecha y Edad</span>
                <span className="font-bold text-slate-700 block">
                  {watch('fechaNacimiento') || 'N/D'} {edadActual ? `(${edadActual})` : ''}
                </span>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-2xs">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Ubicación / Estado</span>
                <span className="font-bold text-slate-700 truncate block">
                  {entidadActual || direccionActual || 'Sin especificar'}
                </span>
              </div>
            </div>
          </div>
        )}

        <UI.ModalSeleccionado
          titulo="Identidad y Registro"
          mostrar={mostrarIdentidad}
          setMostrar={setMostrarIdentidad}
          campos={['clienteId', 'nombre', 'apellidoPaterno', 'apellidoMaterno', 'genero', 'fechaNacimiento', 'curp']}
          register={register}
          errors={errors}
          watch={watch}
          setValue={setValue}
          tiposCampo={{ clienteId: 'select', genero: 'select', fechaNacimiento: 'date' }}
          selects={{ clienteId: clientes.map((c) => ({ id: c._id, nombre: c.nombre })), 
          genero: ['Masculino', 'Femenino', 'Otro'] }}
        />
        
        {edadActual && (
          <div className="px-4 -mt-2 mb-4">
            <span className={UIClasses.status.neutral}>{`Edad calculada: ${edadActual}`}</span>
          </div>
        )}

        <UI.ModalSeleccionado
          titulo="Información de Ubicación y Contacto"
          mostrar={mostrarContacto}
          setMostrar={setMostrarContacto}
          campos={['direccion', 'entidadFederativa', 'municipio', 'telefono', 'email', 'padreTutor']}
          register={register}
          errors={errors}
          watch={watch}
          setValue={setValue}
        />

        <UI.ModalSeleccionado
          titulo="Perfil Médico y Alertas"
          mostrar={mostrarMedico}
          setMostrar={setMostrarMedico}
          campos={['tipoSangre', 'alergias', 'avisosMedicos']}
          register={register}
          errors={errors}
          watch={watch}
          setValue={setValue}
          tiposCampo={{ tipoSangre: 'select', avisosMedicos: 'text' }}
          selects={{ tipoSangre: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'N/A'] }}
        />

        <div className={UIClasses.modals.sectionCard}>
          <button type="button" onClick={() => setMostrarHistorial(!mostrarHistorial)} className={UIClasses.modals.selection.header}>
            <span className={UIClasses.modals.selection.title}>📅 Historial del Paciente <span className={UIClasses.status.neutral + " text-[10px] px-1.5 py-0.5 ml-2"}>Próximamente</span></span>
            <span className={UIClasses.modals.selection.toggle}>{mostrarHistorial ? '▾' : '▸'}</span>
          </button>
          {mostrarHistorial && (
            <div className="p-8 text-center border-t border-slate-100 bg-slate-50/50">
              <div className="bg-white inline-flex p-3 rounded-2xl shadow-sm mb-3 border border-slate-100">
                <svg className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <p className={UIClasses.text.label}>Línea de tiempo en desarrollo</p>
              <p className={UIClasses.text.description + " text-xs mt-1"}>Aquí podrás ver todas las cotizaciones y estudios realizados.</p>
            </div>
          )}
        </div>

        <UI.ModalSeleccionado
          titulo="Notas Adicionales"
          mostrar={mostrarExtras}
          setMostrar={setMostrarExtras}
          campos={['comentarios', 'ofertas']}
          register={register}
          errors={errors}
          watch={watch}
          setValue={setValue}
          tiposCampo={{ comentarios: 'editor', ofertas: 'checkbox' }}
          onChangeHandlers={{ comentarios: (valor) => setValue('comentarios', valor) }}
        />
      </div>

      <QRScannerModal
        isOpen={isModalQRScannerOpen}
        onClose={() => setIsModalQRScannerOpen(false)}
        onScanSuccess={handleModalQRScanSuccess}
      />
    </UI.ModalGeneral>
  );
}


