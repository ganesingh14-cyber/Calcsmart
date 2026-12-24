import { useState } from 'react';
import { formatINRCompact } from '../utils/inrFormat';

export interface DonutSegment {
  label: string;
  value: number;
  color: string; // Tailwind stroke color class or hex
}

interface DonutChartProps {
  segments: DonutSegment[];
  centerLabel: string;
  centerValue: string;
}

export function DonutChart({ segments, centerLabel, centerValue }: DonutChartProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  const valid = segments.filter((s) => s.value > 0);
  const total = valid.reduce((acc, s) => acc + s.value, 0);

  const size = 180;
  const stroke = 20;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative h-[180px] w-[180px] shrink-0">
        <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90" role="img" aria-label={centerLabel}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            className="stroke-slate-100 dark:stroke-slate-800"
            strokeWidth={stroke}
          />
          {total > 0 &&
            valid.map((seg, idx) => {
              const frac = seg.value / total;
              const dash = frac * circumference;
              const offset = -cumulative * circumference;
              cumulative += frac;
              const isActive = hovered === idx;
              return (
                <circle
                  key={seg.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={isActive ? stroke + 4 : stroke}
                  strokeDasharray={`${Math.max(0, dash - 1.5)} ${circumference}`}
                  strokeDashoffset={offset}
                  onMouseEnter={() => setHovered(idx)}
                  onMouseLeave={() => setHovered(null)}
                  className="transition-all duration-150 cursor-pointer"
                />
              );
            })}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-5">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {hovered !== null && valid[hovered] ? valid[hovered].label : centerLabel}
          </span>
          <span className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100 leading-tight">
            {hovered !== null && valid[hovered] ? formatINRCompact(valid[hovered].value) : centerValue}
          </span>
        </div>
      </div>

      <ul className="w-full space-y-2.5 text-xs">
        {valid.map((seg, idx) => {
          const pct = total > 0 ? (seg.value / total) * 100 : 0;
          return (
            <li
              key={seg.label}
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              className="flex items-center justify-between gap-4 rounded-md px-2 py-1 hover:bg-slate-50 dark:hover:bg-[#1A2232] transition-colors cursor-default"
            >
              <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300 min-w-0">
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
                <span className="truncate">{seg.label}</span>
              </span>
              <span className="font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                {formatINRCompact(seg.value)}{' '}
                <span className="text-slate-400 dark:text-slate-500 font-normal">
                  ({pct.toFixed(1)}%)
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
