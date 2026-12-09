import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface ComboboxOption {
  value: string;
  secondary?: string;
}

interface ComboboxInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: ComboboxOption[];
  placeholder?: string;
  required?: boolean;
  uppercase?: boolean;
  hint?: string;
}

export function ComboboxInput({
  label,
  value,
  onChange,
  options,
  placeholder,
  required,
  uppercase,
  hint,
}: ComboboxInputProps) {
  const inputId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const query = value.trim().toLowerCase();
  const filtered = options.filter((opt) => {
    if (!query) return true;
    return (
      opt.value.toLowerCase().includes(query) ||
      (opt.secondary ? opt.secondary.toLowerCase().includes(query) : false)
    );
  });

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-baseline justify-between gap-2 mb-1.5">
        <label htmlFor={inputId} className="block text-sm font-medium text-slate-800">
          {label}
          {required && <span className="text-red-600 ml-0.5">*</span>}
        </label>
        {hint && <span className="text-xs text-slate-500">{hint}</span>}
      </div>

      <div className="relative">
        <input
          id={inputId}
          type="text"
          value={value}
          required={required}
          placeholder={placeholder}
          autoComplete="off"
          onFocus={() => {
            if (options.length > 0) setOpen(true);
          }}
          onChange={(e) => {
            const next = uppercase ? e.target.value.toUpperCase() : e.target.value;
            onChange(next);
            if (options.length > 0) setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpen(false);
          }}
          className="w-full h-10 rounded-lg border border-slate-300 bg-white pl-3.5 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15 transition-colors"
        />
        {options.length > 0 && (
          <button
            type="button"
            tabIndex={-1}
            aria-label={`Прикажи зачувани предлози за ${label}`}
            onClick={() => setOpen((prev) => !prev)}
            className="absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <ChevronDown className={`w-4 h-4 transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
          </button>
        )}
      </div>

      {open && filtered.length > 0 && (
        <ul
          role="listbox"
          className="absolute left-0 z-30 mt-1.5 max-h-60 min-w-full w-max max-w-[min(90vw,420px)] overflow-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          {filtered.map((opt) => (
            <li key={opt.value}>
              <button
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between gap-4 px-3.5 py-2 text-left text-sm text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <span className={`font-medium whitespace-nowrap ${uppercase ? 'font-mono tabular-nums' : ''}`}>
                  {opt.value}
                </span>
                {opt.secondary && (
                  <span className="text-xs text-slate-500 tabular-nums truncate max-w-[200px]">
                    {opt.secondary}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
