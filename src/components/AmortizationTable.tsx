import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Download, Search } from 'lucide-react';
import type { AmortizationRow, CurrencyCode, YearlyAmortizationRow } from '../types';
import { formatCurrency } from '../utils/finance';

interface AmortizationTableProps {
  title: string;
  schedule: AmortizationRow[];
  yearlySchedule: YearlyAmortizationRow[];
  currency: CurrencyCode;
  mode: 'yearly' | 'periodic';
  onModeChange: (mode: 'yearly' | 'periodic') => void;
  periodicLabel?: string;
  showEscrow?: boolean;
  onExportCsv: () => void;
}

export function AmortizationTable({
  title,
  schedule,
  yearlySchedule,
  currency,
  mode,
  onModeChange,
  periodicLabel = 'Monthly',
  showEscrow = false,
  onExportCsv,
}: AmortizationTableProps) {
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);

  const hasExtra = useMemo(
    () => schedule.some((r) => r.extraPayment > 0.01),
    [schedule]
  );

  const filteredYearly = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return yearlySchedule;
    return yearlySchedule.filter(
      (r) => String(r.year).includes(q) || r.dateLabel.toLowerCase().includes(q)
    );
  }, [yearlySchedule, query]);

  const filteredPeriodic = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return schedule;
    return schedule.filter(
      (r) =>
        String(r.period).includes(q) ||
        String(r.year).includes(q) ||
        r.dateLabel.toLowerCase().includes(q)
    );
  }, [schedule, query]);

  const rowLimit = mode === 'yearly' ? 15 : 24;
  const activeRows = mode === 'yearly' ? filteredYearly : filteredPeriodic;
  const displayedCount = showAll ? activeRows.length : Math.min(rowLimit, activeRows.length);

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {activeRows.length} {mode === 'yearly' ? 'years' : 'payments'} shown
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter year..."
              aria-label="Filter schedule by year"
              className="h-8 w-32 sm:w-36 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0E141F] pl-8 pr-2.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 dark:focus:border-blue-500"
            />
          </div>

          <div className="flex items-center rounded-lg bg-slate-100 dark:bg-[#0E141F] p-0.5">
            <button
              type="button"
              onClick={() => {
                onModeChange('yearly');
                setShowAll(false);
              }}
              className={[
                'px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0',
                mode === 'yearly'
                  ? 'bg-white dark:bg-[#1E2738] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200',
              ].join(' ')}
            >
              Yearly
            </button>
            <button
              type="button"
              onClick={() => {
                onModeChange('periodic');
                setShowAll(false);
              }}
              className={[
                'px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0',
                mode === 'periodic'
                  ? 'bg-white dark:bg-[#1E2738] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200',
              ].join(' ')}
            >
              {periodicLabel}
            </button>
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={activeRows.length === 0}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1A2232] px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#222C40] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {activeRows.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
          No schedule rows match your filter.
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0E141F]/60 text-[12px] font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-5 pr-3 whitespace-nowrap">
                    {mode === 'yearly' ? 'Year' : '#'}
                  </th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Date</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Principal</th>
                  {hasExtra && (
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Extra</th>
                  )}
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Interest</th>
                  {showEscrow && (
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Tax / Ins / PMI</th>
                  )}
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Total Payment</th>
                  <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono tabular-nums text-[12.5px]">
                {mode === 'yearly'
                  ? filteredYearly.slice(0, displayedCount).map((row) => (
                      <tr
                        key={row.year}
                        className="hover:bg-slate-50/80 dark:hover:bg-[#192231] transition-colors"
                      >
                        <td className="py-2.5 pl-5 pr-3 font-sans font-medium text-slate-900 dark:text-slate-100">
                          Year {row.year}
                        </td>
                        <td className="py-2.5 px-3 font-sans text-slate-500 dark:text-slate-400">
                          {row.dateLabel}
                        </td>
                        <td className="py-2.5 px-3 text-right text-emerald-700 dark:text-emerald-400">
                          {formatCurrency(row.principal, currency)}
                        </td>
                        {hasExtra && (
                          <td className="py-2.5 px-3 text-right text-blue-700 dark:text-blue-400">
                            {row.extraPayment > 0 ? formatCurrency(row.extraPayment, currency) : '—'}
                          </td>
                        )}
                        <td className="py-2.5 px-3 text-right text-amber-700 dark:text-amber-400">
                          {formatCurrency(row.interest, currency)}
                        </td>
                        {showEscrow && (
                          <td className="py-2.5 px-3 text-right text-slate-600 dark:text-slate-300">
                            {formatCurrency(row.escrow, currency)}
                          </td>
                        )}
                        <td className="py-2.5 px-3 text-right text-slate-900 dark:text-slate-100 font-medium">
                          {formatCurrency(row.totalPayment, currency)}
                        </td>
                        <td className="py-2.5 pl-3 pr-5 text-right text-slate-700 dark:text-slate-300">
                          {formatCurrency(row.endingBalance, currency)}
                        </td>
                      </tr>
                    ))
                  : filteredPeriodic.slice(0, displayedCount).map((row) => (
                      <tr
                        key={row.period}
                        className="hover:bg-slate-50/80 dark:hover:bg-[#192231] transition-colors"
                      >
                        <td className="py-2.5 pl-5 pr-3 text-slate-500 dark:text-slate-400">
                          {row.period}
                        </td>
                        <td className="py-2.5 px-3 font-sans text-slate-600 dark:text-slate-300">
                          {row.dateLabel}
                        </td>
                        <td className="py-2.5 px-3 text-right text-emerald-700 dark:text-emerald-400">
                          {formatCurrency(row.principal, currency)}
                        </td>
                        {hasExtra && (
                          <td className="py-2.5 px-3 text-right text-blue-700 dark:text-blue-400">
                            {row.extraPayment > 0 ? formatCurrency(row.extraPayment, currency) : '—'}
                          </td>
                        )}
                        <td className="py-2.5 px-3 text-right text-amber-700 dark:text-amber-400">
                          {formatCurrency(row.interest, currency)}
                        </td>
                        {showEscrow && (
                          <td className="py-2.5 px-3 text-right text-slate-600 dark:text-slate-300">
                            {formatCurrency(row.escrow, currency)}
                          </td>
                        )}
                        <td className="py-2.5 px-3 text-right text-slate-900 dark:text-slate-100 font-medium">
                          {formatCurrency(row.totalPayment, currency)}
                        </td>
                        <td className="py-2.5 pl-3 pr-5 text-right text-slate-700 dark:text-slate-300">
                          {formatCurrency(row.balance, currency)}
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>

          {activeRows.length > rowLimit && (
            <div className="border-t border-slate-100 dark:border-slate-800 px-5 py-3 text-center">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
              >
                {showAll ? (
                  <>
                    Show fewer rows <ChevronUp className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    Show all {activeRows.length} rows <ChevronDown className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
