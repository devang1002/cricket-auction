import React, { useRef } from 'react';
import { Calendar as CalendarIcon } from 'lucide-react';

interface DateInputProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  min?: string;
  max?: string;
  className?: string;
  placeholder?: string;
  helperText?: string;
}

export const DateInput: React.FC<DateInputProps> = ({
  label,
  value,
  onChange,
  required = false,
  min,
  max,
  className = '',
  helperText
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleContainerClick = () => {
    if (inputRef.current) {
      if ('showPicker' in HTMLInputElement.prototype) {
        try {
          inputRef.current.showPicker();
        } catch {
          inputRef.current.focus();
        }
      } else {
        inputRef.current.focus();
      }
    }
  };

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider font-mono">
          {label} {required && <span className="text-amber-600">*</span>}
        </label>
      )}
      
      <div 
        onClick={handleContainerClick}
        className="relative flex items-center rounded-xl bg-white border border-slate-300 hover:border-slate-400 focus-within:border-amber-500 focus-within:ring-2 focus-within:ring-amber-500/20 transition-all shadow-xs cursor-pointer group"
      >
        <div className="pl-3.5 pr-1 text-slate-400 group-hover:text-amber-600 transition-colors pointer-events-none">
          <CalendarIcon className="w-4 h-4" />
        </div>

        <input
          ref={inputRef}
          type="date"
          required={required}
          value={value}
          min={min}
          max={max}
          onChange={(e) => onChange(e.target.value)}
          className="w-full pl-2 pr-3 py-2.5 bg-transparent text-slate-900 text-xs font-medium focus:outline-none [color-scheme:light] cursor-pointer"
          style={{ colorScheme: 'light' }}
        />
      </div>

      {helperText && (
        <p className="text-[11px] text-slate-500">{helperText}</p>
      )}
    </div>
  );
};
