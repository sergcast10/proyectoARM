import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import { isValid } from 'date-fns';
import { es } from 'date-fns/locale/es';
import DatePicker, { registerLocale } from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

registerLocale('es', es);

export default function CustomDateInput({
  value,
  onChange,
  label,
  error,
  placeholder = "Seleccionar fecha",
  disabled = false,
  className = "",
  ...props
}) {
  // Convert standard string value to Date object for react-datepicker
  const dateValue = value ? (isValid(new Date(value)) ? new Date(value) : null) : null;

  const handleChange = (date) => {
    // Return event-like object to be compatible with react-hook-form handleFieldChange
    if (date) {
        // Adjust for timezone offset
         const timeDiff = date.getTimezoneOffset() * 60000;
         const adjustedDate = new Date(date.valueOf() - timeDiff);
         onChange({ target: { value: adjustedDate.toISOString().split('T')[0] } });
    } else {
        onChange({ target: { value: '' } });
    }
  };

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 120 }, (_, i) => currentYear - i);
  const months = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
  ];

  return (
    <div className={`relative w-full ${className}`}>
        <fieldset 
            className={`
                w-full rounded-2xl border transition-all duration-300 px-4 pb-2 pt-1
                group hover:border-indigo-400 hover:shadow-lg hover:shadow-indigo-50/50
                focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/10 focus-within:bg-indigo-50/5
                flex flex-col relative
                ${error ? 'border-red-300 focus-within:border-red-500 focus-within:ring-red-100' : 'border-slate-200'}
                ${disabled ? 'bg-slate-50 opacity-75 cursor-not-allowed border-slate-100' : 'bg-white shadow-sm shadow-slate-100'}
            `}
        >
            <legend className="px-1.5 text-[10px] uppercase tracking-wider font-extrabold text-slate-400 group-hover:text-indigo-500 transition-colors ml-2 leading-none bg-white">
                {label}
            </legend>
            
            <div className="relative flex items-center mt-0.5">
                 <div className="absolute inset-y-0 left-0 flex items-center pointer-events-none z-10">
                    <CalendarIcon className={`h-4.5 w-4.5 ${error ? 'text-red-400' : 'text-slate-400'} group-hover:text-indigo-500 group-hover:scale-110 transition-all duration-300`} />
                </div>
                <div className="w-full pl-7 custom-datepicker-container">
                    <DatePicker
                        selected={dateValue}
                        onChange={handleChange}
                        disabled={disabled}
                        placeholderText={placeholder}
                        dateFormat="dd/MM/yyyy"
                        locale="es"
                        maxDate={new Date()} // Limita la fecha para fecha de nacimiento al día actual
                        className={`
                            block w-full border-none p-0 text-sm placeholder-slate-400 focus:ring-0 bg-transparent
                            text-slate-700 font-semibold h-7 leading-none outline-none
                            disabled:cursor-not-allowed
                        `}
                        wrapperClassName="w-full"
                        portalId="root"
                        renderCustomHeader={({
                            date,
                            changeYear,
                            changeMonth,
                            decreaseMonth,
                            increaseMonth,
                            prevMonthButtonDisabled,
                            nextMonthButtonDisabled,
                        }) => (
                            <div className="flex justify-between items-center px-4 py-3 bg-slate-50 border-b border-slate-200 rounded-t-xl">
                                <button
                                    onClick={(e) => { e.preventDefault(); decreaseMonth(); }}
                                    disabled={prevMonthButtonDisabled}
                                    className="p-1.5 rounded-full hover:bg-slate-200 text-slate-500 disabled:opacity-30 transition-colors active:scale-95"
                                >
                                    <ChevronLeftIcon className="w-4 h-4" />
                                </button>
                                <div className="flex gap-2">
                                    <select
                                        value={months[date.getMonth()]}
                                        onChange={({ target: { value } }) => changeMonth(months.indexOf(value))}
                                        className="bg-white border text-sm py-1.5 pl-3 pr-8 text-slate-700 font-bold focus:ring-2 focus:ring-indigo-500 outline-none appearance-none cursor-pointer rounded-lg border-slate-300 hover:border-indigo-400 transition-colors shadow-sm"
                                        style={{ backgroundImage: `url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2364748B%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right .5rem top 50%', backgroundSize: '.65rem auto' }}
                                    >
                                        {months.map(option => (
                                            <option key={option} value={option}>{option}</option>
                                        ))}
                                    </select>

                                    <select
                                        value={date.getFullYear()}
                                        onChange={({ target: { value } }) => changeYear(Number(value))}
                                        className="bg-white border text-sm py-1.5 pl-3 pr-8 text-slate-700 font-bold focus:ring-2 focus:ring-indigo-500 outline-none appearance-none cursor-pointer rounded-lg border-slate-300 hover:border-indigo-400 transition-colors shadow-sm"
                                        style={{ backgroundImage: `url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2364748B%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right .5rem top 50%', backgroundSize: '.65rem auto' }}
                                    >
                                        {years.map(option => (
                                            <option key={option} value={option}>{option}</option>
                                        ))}
                                    </select>
                                </div>
                                <button
                                    onClick={(e) => { e.preventDefault(); increaseMonth(); }}
                                    disabled={nextMonthButtonDisabled}
                                    className="p-1.5 rounded-full hover:bg-slate-200 text-slate-500 disabled:opacity-30 transition-colors active:scale-95"
                                >
                                    <ChevronRightIcon className="w-4 h-4" />
                                </button>
                            </div>
                        )}
                    />
                </div>
            </div>
        </fieldset>
        {error && <p className="mt-1 text-[10px] font-bold text-red-500 ml-2 animate-pulse uppercase tracking-tight">{error}</p>}
    </div>
  );
}
