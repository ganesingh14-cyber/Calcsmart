import { useMemo, useRef, useState } from 'react';
import type { CurrencyCode, YearlyAmortizationRow } from '../types';
import { formatCurrency, formatCurrencyWhole } from '../utils/finance';

interface AmortizationChartProps {
  yearlySchedule: YearlyAmortizationRow[];
  baselineYearly?: { year: number; balance: number }[];
  currency: CurrencyCode;
  showBaseline?: boolean;
}

export function AmortizationChart({
  yearlySchedule,
  baselineYearly,
  currency,
  showBaseline = false,
}: AmortizationChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const width = 640;
  const height = 230;
  const pad = { top: 16, right: 16, bottom: 28, left: 62 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { maxVal, xFor, yFor, yTicks, xTicks } = useMemo(() => {
    let peak = 1;
    for (const r of yearlySchedule) {
      peak = Math.max(peak, r.endingBalance, r.cumulativePrincipal, r.cumulativeInterest);
    }
    if (showBaseline && baselineYearly) {
      for (const b of baselineYearly) peak = Math.max(peak, b.balance);
    }
    const niceMax = Math.ceil(peak / Math.pow(10, Math.floor(Math.log10(peak)))) * Math.pow(10, Math.floor(Math.log10(peak)));
    const finalMax = Math.max(peak * 1.05, niceMax === peak ? peak * 1.05 : peak);

    const count = Math.max(1, yearlySchedule.length);
    const xFn = (index: number) =>
      count === 1 ? pad.left + plotW / 2 : pad.left + (index / (count - 1)) * plotW;
    const yFn = (val: number) => pad.top + plotH - (Math.max(0, val) / finalMax) * plotH;

    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      val: finalMax * t,
      y: yFn(finalMax * t),
    }));

    const xCount = Math.min(6, yearlySchedule.length);
    const xT: { idx: number; label: string }[] = [];
    if (yearlySchedule.length > 0) {
      if (yearlySchedule.length === 1) {
        xT.push({ idx: 0, label: `Yr ${yearlySchedule[0].year}` });
      } else {
        for (let i = 0; i < xCount; i++) {
          const idx = Math.round((i / (xCount - 1)) * (yearlySchedule.length - 1));
          if (!xT.some((t) => t.idx === idx)) {
            xT.push({ idx, label: yearlySchedule[idx].dateLabel });
          }
        }
      }
    }

    return { maxVal: finalMax, xFor: xFn, yFor: yFn, yTicks: ticks, xTicks: xT };
  }, [yearlySchedule, baselineYearly, showBaseline, plotW, plotH]);

  if (yearlySchedule.length === 0 || maxVal <= 1) {
    return (
      <div className="flex h-[220px] items-center justify-center rounded-lg border border-dashed border-slate-200 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400">
        Enter a loan amount above zero to plot the payoff curve.
      </div>
    );
  }

  const linePath = (vals: number[]) =>
    vals.map((v, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(v).toFixed(1)}`).join(' ');

  const balancePath = linePath(yearlySchedule.map((r) => r.endingBalance));
  const principalPath = linePath(yearlySchedule.map((r) => r.cumulativePrincipal));
  const interestPath = linePath(yearlySchedule.map((r) => r.cumulativeInterest));

  const balanceArea = `${balancePath} L ${xFor(yearlySchedule.length - 1).toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${xFor(0).toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`;

  const baselinePath =
    showBaseline && baselineYearly && baselineYearly.length > 0
      ? baselineYearly
          .map((b, i) => {
            const denom = Math.max(1, baselineYearly.length - 1);
            const x = pad.left + (i / denom) * plotW;
            const y = yFor(b.balance);
            return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
          })
          .join(' ')
      : null;

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg || yearlySchedule.length === 0) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const clamped = Math.max(pad.left, Math.min(pad.left + plotW, relX));
    const ratio = (clamped - pad.left) / plotW;
    const idx = Math.round(ratio * (yearlySchedule.length - 1));
    setHoverIdx(Math.max(0, Math.min(yearlySchedule.length - 1, idx)));
  };

  const activeRow = hoverIdx !== null ? yearlySchedule[hoverIdx] : null;
  const activeX = hoverIdx !== null ? xFor(hoverIdx) : 0;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3.5 rounded-full bg-blue-600 dark:bg-blue-400" />
            Remaining Balance
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
            Cumulative Principal
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3.5 rounded-full bg-amber-500 dark:bg-amber-400" />
            Cumulative Interest
          </span>
          {baselinePath && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0 w-3.5 border-t border-dashed border-slate-400 dark:border-slate-500" />
              Without Extra
            </span>
          )}
        </div>
        {activeRow ? (
          <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
            Year {activeRow.year} ({activeRow.dateLabel})
          </span>
        ) : (
          <span className="text-[11px] text-slate-400 dark:text-slate-500">
            Hover chart for yearly breakdown
          </span>
        )}
      </div>

      <div className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none touch-none"
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setHoverIdx(null)}
          role="img"
          aria-label="Amortization payoff chart showing remaining balance, cumulative principal, and cumulative interest over time"
        >
          <defs>
            <linearGradient id="caliber-balance-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal grid lines */}
          {yTicks.map((t, i) => (
            <g key={i}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={t.y}
                y2={t.y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeWidth={1}
              />
              <text
                x={pad.left - 8}
                y={t.y + 3.5}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 font-mono text-[10px]"
              >
                {formatCurrency(t.val, currency, true)}
              </text>
            </g>
          ))}

          {/* X-axis labels */}
          {xTicks.map((t) => (
            <text
              key={t.idx}
              x={xFor(t.idx)}
              y={height - 8}
              textAnchor="middle"
              className="fill-slate-400 dark:fill-slate-500 font-mono text-[10px]"
            >
              {t.label}
            </text>
          ))}

          {/* Area fill under remaining balance */}
          <path d={balanceArea} fill="url(#caliber-balance-grad)" />

          {/* Optional baseline comparison */}
          {baselinePath && (
            <path
              d={baselinePath}
              fill="none"
              className="stroke-slate-400 dark:stroke-slate-500"
              strokeWidth={1.5}
              strokeDasharray="4 4"
            />
          )}

          {/* Primary curves */}
          <path
            d={interestPath}
            fill="none"
            className="stroke-amber-500 dark:stroke-amber-400"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path
            d={principalPath}
            fill="none"
            className="stroke-emerald-600 dark:stroke-emerald-400"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path
            d={balancePath}
            fill="none"
            className="stroke-blue-600 dark:stroke-blue-400"
            strokeWidth={2.25}
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Hover crosshair & points */}
          {activeRow && (
            <g>
              <line
                x1={activeX}
                x2={activeX}
                y1={pad.top}
                y2={pad.top + plotH}
                className="stroke-slate-300 dark:stroke-slate-600"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              <circle
                cx={activeX}
                cy={yFor(activeRow.endingBalance)}
                r={4}
                className="fill-blue-600 dark:fill-blue-400 stroke-white dark:stroke-[#131924]"
                strokeWidth={2}
              />
              <circle
                cx={activeX}
                cy={yFor(activeRow.cumulativePrincipal)}
                r={4}
                className="fill-emerald-600 dark:fill-emerald-400 stroke-white dark:stroke-[#131924]"
                strokeWidth={2}
              />
              <circle
                cx={activeX}
                cy={yFor(activeRow.cumulativeInterest)}
                r={4}
                className="fill-amber-500 dark:fill-amber-400 stroke-white dark:stroke-[#131924]"
                strokeWidth={2}
              />
            </g>
          )}
        </svg>

        {activeRow && hoverIdx !== null && (
          <div
            className="pointer-events-none absolute top-2 z-10 min-w-[175px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-[#131924]/95 px-3 py-2 shadow-sm backdrop-blur-sm text-xs"
            style={{
              left: hoverIdx > yearlySchedule.length / 2 ? undefined : '72px',
              right: hoverIdx > yearlySchedule.length / 2 ? '20px' : undefined,
            }}
          >
            <div className="mb-1.5 font-semibold text-slate-900 dark:text-slate-100">
              Year {activeRow.year} · {activeRow.dateLabel}
            </div>
            <div className="space-y-1 font-mono tabular-nums text-[11px]">
              <div className="flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400 font-sans">Balance</span>
                <span className="text-blue-700 dark:text-blue-400 font-medium">
                  {formatCurrencyWhole(activeRow.endingBalance, currency)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400 font-sans">Principal</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                  {formatCurrencyWhole(activeRow.cumulativePrincipal, currency)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400 font-sans">Interest</span>
                <span className="text-amber-700 dark:text-amber-400 font-medium">
                  {formatCurrencyWhole(activeRow.cumulativeInterest, currency)}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
