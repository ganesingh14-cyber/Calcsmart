import { useId } from 'react';

interface NumericFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  prefix?: string;
  suffix?: string;
  slider?: boolean;
  sliderMin?: number;
  sliderMax?: number;
  sliderStep?: number;
  hint?: string;
  rightElement?: React.ReactNode;
}

export function NumericField({
  label,
  value,
  onChange,
  min = 0,
  max,
  step = 1,
  prefix,
  suffix,
  slider = false,
  sliderMin,
  sliderMax,
  sliderStep,
  hint,
  rightElement,
}: NumericFieldProps) {
  const id = useId();
  const sMin = sliderMin ?? min;
  const sMax = sliderMax ?? max ?? 100;
  const sStep = sliderStep ?? step;
  const pct = sMax > sMin ? Math.max(0, Math.min(100, ((value - sMin) / (sMax - sMin)) * 100)) : 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="text-[13px] font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap"
        >
          {label}
        </label>
        {rightElement}
      </div>

      <div className="relative flex items-center">
        {prefix && (
          <span className="pointer-events-none absolute left-3 text-sm font-mono text-slate-400 dark:text-slate-500 select-none">
            {prefix}
          </span>
        )}
        <input
          id={id}
          type="number"
          inputMode="decimal"
          value={Number.isFinite(value) ? value : ''}
          min={min}
          max={max}
          step={step}
          onChange={(e) => {
            const raw = e.target.value;
            if (raw === '') {
              onChange(0);
              return;
            }
            const parsed = parseFloat(raw);
            if (Number.isFinite(parsed)) {
              onChange(parsed);
            }
          }}
          className={[
            'no-spinner w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700/80',
            'bg-white dark:bg-[#0E141F] text-sm font-mono font-medium tabular-nums',
            'text-slate-900 dark:text-slate-100',
            'transition-colors duration-150',
            'hover:border-slate-300 dark:hover:border-slate-600',
            'focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 dark:focus:border-blue-500',
            prefix ? 'pl-9' : 'pl-3',
            suffix ? 'pr-9' : 'pr-3',
          ].join(' ')}
        />
        {suffix && (
          <span className="pointer-events-none absolute right-3 text-xs font-mono text-slate-400 dark:text-slate-500 select-none">
            {suffix}
          </span>
        )}
      </div>

      {slider && (
        <div className="pt-1">
          <input
            type="range"
            aria-label={`${label} slider`}
            className="calc-slider"
            min={sMin}
            max={sMax}
            step={sStep}
            value={Math.max(sMin, Math.min(sMax, Number.isFinite(value) ? value : sMin))}
            onChange={(e) => onChange(parseFloat(e.target.value))}
            style={{
              background: `linear-gradient(to right, var(--slider-fill, #1d4ed8) ${pct}%, var(--slider-track, rgba(148,163,184,0.32)) ${pct}%)`,
            }}
          />
        </div>
      )}

      {hint && <p className="text-[12px] text-slate-500 dark:text-slate-400">{hint}</p>}
    </div>
  );
}
