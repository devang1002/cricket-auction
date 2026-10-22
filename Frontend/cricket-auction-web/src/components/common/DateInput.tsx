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
        <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono">
          {label} {required && <span className="text-amber-500">*</span>}
        </label>
      )}
      
      <div 
        onClick={handleContainerClick}
        className="relative flex items-center rounded-xl bg-slate-900/90 border border-slate-700/80 hover:border-slate-600 focus-within:border-amber-500 focus-within:ring-2 focus-within:ring-amber-500/20 transition-all shadow-xs cursor-pointer group"
      >
        <div className="pl-3.5 pr-1 text-slate-400 group-hover:text-amber-400 transition-colors pointer-events-none">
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
          className="w-full pl-2 pr-3 py-2.5 bg-transparent text-white text-xs font-medium focus:outline-none [color-scheme:dark] cursor-pointer"
          style={{ colorScheme: 'dark' }}
        />
      </div>

      {helperText && (
        <p className="text-[11px] text-slate-400">{helperText}</p>
      )}
    </div>
  );
};
