// TailwindModalSeleccionado.ts

// Encabezado de sección
export const encabezadoSeccion = "flex items-center justify-between mb-2 col-span-2";
export const tituloSeccion = "text-lg font-semibold text-blue-700";
export const botonToggleSeccion = "bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition duration-200";
export const buttonAdd = "bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700";
// Contenedor animado de campos
export const contenedorAnimado = "overflow-hidden col-span-2";
export const varianteCampos = {
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: 'auto' },
  exit: { opacity: 0, height: 0 },
  transition: { duration: 0.3 }
};

// Grid de campos
export const gridCampos = "grid grid-cols-1 md:grid-cols-2 gap-4";

// Etiqueta de campo
export const etiquetaCampo = "text-sm font-semibold mb-1";

// Input estándar
export const inputCampo = "bg-white border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent";

// Select estándar
export const selectCampo = inputCampo;

// Checkbox
export const checkboxCampo = "h-4 w-4";

// Radio
export const radioCampo = "h-4 w-4";
export const grupoRadio = "flex gap-6";
export const etiquetaRadio = "flex items-center gap-2 text-sm";

// Editor CKEditor
export const campoEditor = "flex flex-col col-span-2 mt-4";
export const contenedorEditor = "border rounded-md shadow-sm bg-white p-2 min-h-[250px]";

// Textarea (si lo usas en el futuro)
export const campoTextarea = "col-span-2 resize-none border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent";

// Error debajo del campo
export const errorCampo = "text-red-500 text-xs mt-1 min-h-[1.25rem] block";