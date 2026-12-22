import { useRef } from 'react';
import { CalendarDays } from 'lucide-react';
import { formatDDMMYYYY } from '../utils/dailySchedule';

interface DateDisplayInputProps {
  value: string;
  onChange: (nextIsoDate: string) => void;
  ariaLabel?: string;
  placeholder?: string;
  className?: string;
  iconClassName?: string;
  onFocus?: () => void;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export function DateDisplayInput({
  value,
  onChange,
  ariaLabel,
  placeholder = 'DD/MM/YYYY',
  className = 'w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus-within:ring-2 focus-within:ring-[#2E3A78]/20 focus-within:border-[#2E3A78]',
  iconClassName = 'w-4 h-4 text-[#2E3A78] shrink-0',
  onFocus,
  onClick,
}: DateDisplayInputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const formatted = value ? formatDDMMYYYY(value) : '';

  return (
    <div
      dir="ltr"
      onClick={(e) => {
        onClick?.(e);
        onFocus?.();
        try {
          inputRef.current?.showPicker?.();
        } catch {
          inputRef.current?.focus();
        }
      }}
      className={`relative flex items-center justify-between gap-2 cursor-pointer ${className}`}
    >
      <span
        className={`tabular-nums truncate ${
          formatted ? '' : 'text-slate-400 font-normal'
        }`}
      >
        {formatted || placeholder}
      </span>
      <CalendarDays className={iconClassName} />
      <input
        ref={inputRef}
        type="date"
        value={value}
        onFocus={onFocus}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      />
    </div>
  );
}
