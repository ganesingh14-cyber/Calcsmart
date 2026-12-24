import { useMemo, useState } from 'react';
import { Bookmark, Copy, Download, RotateCcw } from 'lucide-react';
import type {
  CurrencyCode,
  LoanInputs,
  LoanPresetType,
  LoanResult,
  PaymentFrequency,
} from '../types';
import { CURRENCIES } from '../types';
import {
  formatCurrency,
  formatCurrencyWhole,
  formatDurationPeriods,
  getCurrentMonthISO,
} from '../utils/finance';
import {
  buildLoanSummaryText,
  exportLoanCsv,
  exportLoanRateComparisonCsv,
} from '../utils/export';
import { NumericField } from './NumericField';
import { AmortizationChart } from './AmortizationChart';
import { AmortizationTable } from './AmortizationTable';

interface LoanCalculatorProps {
  inputs: LoanInputs;
  result: LoanResult;
  onChange: (next: LoanInputs) => void;
  currency: CurrencyCode;
  onCurrencyChange: (c: CurrencyCode) => void;
  onSaveHistory: () => void;
  onNotify: (msg: string) => void;
}

export const DEFAULT_LOAN_INPUTS: LoanInputs = {
  presetType: 'auto',
  loanAmount: 36000,
  downPayment: 5000,
  feeMode: 'amount',
  feePercent: 0,
  feeAmount: 0,
  interestRate: 5.9,
  termValue: 60,
  termUnit: 'months',
  frequency: 'monthly',
  extraPayment: 0,
  startDate: getCurrentMonthISO(),
};

const LOAN_TEMPLATES: Record<LoanPresetType, Partial<LoanInputs> & { label: string }> = {
  auto: {
    label: 'Auto Loan',
    presetType: 'auto',
    loanAmount: 36000,
    downPayment: 5000,
    feeMode: 'amount',
    feeAmount: 0,
    interestRate: 5.9,
    termValue: 60,
    termUnit: 'months',
    frequency: 'monthly',
    extraPayment: 0,
  },
  personal: {
    label: 'Personal Loan',
    presetType: 'personal',
    loanAmount: 18000,
    downPayment: 0,
    feeMode: 'percent',
    feePercent: 2,
    interestRate: 9.25,
    termValue: 36,
    termUnit: 'months',
    frequency: 'monthly',
    extraPayment: 0,
  },
  business: {
    label: 'Business Loan',
    presetType: 'business',
    loanAmount: 120000,
    downPayment: 15000,
    feeMode: 'percent',
    feePercent: 1.5,
    interestRate: 7.75,
    termValue: 7,
    termUnit: 'years',
    frequency: 'monthly',
    extraPayment: 0,
  },
};

export function LoanCalculator({
  inputs,
  result,
  onChange,
  currency,
  onCurrencyChange,
  onSaveHistory,
  onNotify,
}: LoanCalculatorProps) {
  const [tableMode, setTableMode] = useState<'yearly' | 'periodic'>('yearly');
  const symbol = CURRENCIES[currency].symbol;

  const update = <K extends keyof LoanInputs>(key: K, value: LoanInputs[K]) => {
    onChange({ ...inputs, [key]: value });
  };

  const applyTemplate = (type: LoanPresetType) => {
    const tpl = LOAN_TEMPLATES[type];
    onChange({
      ...inputs,
      presetType: tpl.presetType!,
      loanAmount: tpl.loanAmount!,
      downPayment: tpl.downPayment!,
      feeMode: tpl.feeMode!,
      feePercent: tpl.feePercent ?? 0,
      feeAmount: tpl.feeAmount ?? 0,
      interestRate: tpl.interestRate!,
      termValue: tpl.termValue!,
      termUnit: tpl.termUnit!,
      frequency: tpl.frequency!,
      extraPayment: tpl.extraPayment ?? 0,
    });
  };

  const frequencyLabel =
    inputs.frequency === 'biweekly' ? 'Bi-weekly' : inputs.frequency === 'weekly' ? 'Weekly' : 'Monthly';

  const baselineYearly = useMemo(() => {
    if (result.periodsSaved <= 0) return undefined;
    const step = result.periodsPerYear;
    const rows: { year: number; balance: number }[] = [];
    for (let i = 0; i < result.baselineSchedule.length; i += step) {
      const slice = result.baselineSchedule.slice(i, i + step);
      const last = slice[slice.length - 1];
      if (last) rows.push({ year: Math.floor(i / step) + 1, balance: last.balance });
    }
    return rows;
  }, [result.baselineSchedule, result.periodsPerYear, result.periodsSaved]);

  const totalBar = Math.max(1, result.totalCost);
  const principalPct = (result.amountFinanced / totalBar) * 100;
  const interestPct = (result.totalInterest / totalBar) * 100;
  const feePct = (result.upfrontFees / totalBar) * 100;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildLoanSummaryText(inputs, result, currency));
      onNotify('Loan summary copied to clipboard');
    } catch {
      onNotify('Could not access clipboard');
    }
  };

  const handleExport = () => {
    exportLoanCsv(inputs, result, tableMode, currency);
    onNotify(`Exported ${tableMode === 'yearly' ? 'yearly' : frequencyLabel.toLowerCase()} loan CSV`);
  };

  const handleExportRates = () => {
    exportLoanRateComparisonCsv(inputs, result, currency);
    onNotify('Exported APR comparison CSV');
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Loan Calculator
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Model auto, personal, or business loans with flexible payment frequencies and APR sensitivity analysis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-slate-200/70 dark:bg-[#131924] p-0.5">
            {(['auto', 'personal', 'business'] as LoanPresetType[]).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => applyTemplate(type)}
                className={[
                  'px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0',
                  inputs.presetType === type
                    ? 'bg-white dark:bg-[#1E2738] text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200',
                ].join(' ')}
              >
                {LOAN_TEMPLATES[type].label.replace(' Loan', '')}
              </button>
            ))}
          </div>

          <select
            aria-label="Currency"
            value={currency}
            onChange={(e) => onCurrencyChange(e.target.value as CurrencyCode)}
            className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131924] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-600"
          >
            {Object.values(CURRENCIES).map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_LOAN_INPUTS, startDate: getCurrentMonthISO() })}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131924] px-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1A2232] transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Main 2-Column Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left: Inputs */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-5">
          <NumericField
            label="Loan Amount"
            value={inputs.loanAmount}
            onChange={(v) => update('loanAmount', Math.max(0, v))}
            prefix={symbol}
            step={500}
            slider
            sliderMin={1000}
            sliderMax={inputs.presetType === 'business' ? 500000 : 120000}
            sliderStep={inputs.presetType === 'business' ? 5000 : 500}
          />

          <NumericField
            label="Down Payment / Trade-In"
            value={inputs.downPayment}
            onChange={(v) => update('downPayment', Math.max(0, Math.min(inputs.loanAmount, v)))}
            prefix={symbol}
            step={250}
            hint={`Amount financed: ${formatCurrencyWhole(result.amountFinanced, currency)}`}
          />

          <NumericField
            label="Interest Rate (APR)"
            value={inputs.interestRate}
            onChange={(v) => update('interestRate', Math.max(0, Math.min(36, v)))}
            suffix="%"
            step={0.1}
            slider
            sliderMin={0}
            sliderMax={24}
            sliderStep={0.1}
          />

          <NumericField
            label="Loan Term"
            value={inputs.termValue}
            onChange={(v) => update('termValue', Math.max(1, v))}
            step={1}
            min={1}
            max={inputs.termUnit === 'years' ? 40 : 480}
            rightElement={
              <div className="inline-flex rounded-md bg-slate-100 dark:bg-[#0E141F] p-0.5 text-[11px] font-medium">
                {(['months', 'years'] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => {
                      if (unit === inputs.termUnit) return;
                      const converted =
                        unit === 'years'
                          ? Math.max(1, Math.round((inputs.termValue / 12) * 10) / 10)
                          : Math.max(1, Math.round(inputs.termValue * 12));
                      onChange({ ...inputs, termUnit: unit, termValue: converted });
                    }}
                    className={[
                      'px-2 py-0.5 rounded capitalize transition-colors',
                      inputs.termUnit === unit
                        ? 'bg-white dark:bg-[#1E2738] text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400',
                    ].join(' ')}
                  >
                    {unit}
                  </button>
                ))}
              </div>
            }
          />

          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-slate-700 dark:text-slate-300">
              Payment Frequency
            </label>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 dark:bg-[#0E141F] p-1">
              {(['monthly', 'biweekly', 'weekly'] as PaymentFrequency[]).map((freq) => (
                <button
                  key={freq}
                  type="button"
                  onClick={() => update('frequency', freq)}
                  className={[
                    'h-8 rounded-md text-xs font-medium transition-colors whitespace-nowrap',
                    inputs.frequency === freq
                      ? 'bg-white dark:bg-[#1E2738] text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200',
                  ].join(' ')}
                >
                  {freq === 'biweekly' ? 'Bi-weekly' : freq === 'weekly' ? 'Weekly' : 'Monthly'}
                </button>
              ))}
            </div>
          </div>

          <hr className="border-slate-100 dark:border-slate-800" />

          <NumericField
            label={`Extra per ${inputs.frequency === 'monthly' ? 'Month' : inputs.frequency === 'biweekly' ? '2 Weeks' : 'Week'}`}
            value={inputs.extraPayment}
            onChange={(v) => update('extraPayment', Math.max(0, v))}
            prefix={symbol}
            step={25}
          />

          <NumericField
            label="Origination Fee / Tax"
            value={inputs.feeMode === 'percent' ? inputs.feePercent : inputs.feeAmount}
            onChange={(v) =>
              inputs.feeMode === 'percent'
                ? update('feePercent', Math.max(0, Math.min(20, v)))
                : update('feeAmount', Math.max(0, v))
            }
            prefix={inputs.feeMode === 'amount' ? symbol : undefined}
            suffix={inputs.feeMode === 'percent' ? '%' : undefined}
            step={inputs.feeMode === 'percent' ? 0.25 : 100}
            rightElement={
              <div className="inline-flex rounded-md bg-slate-100 dark:bg-[#0E141F] p-0.5 text-[11px] font-medium">
                <button
                  type="button"
                  onClick={() => update('feeMode', 'amount')}
                  className={[
                    'px-2 py-0.5 rounded transition-colors',
                    inputs.feeMode === 'amount'
                      ? 'bg-white dark:bg-[#1E2738] text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400',
                  ].join(' ')}
                >
                  {symbol}
                </button>
                <button
                  type="button"
                  onClick={() => update('feeMode', 'percent')}
                  className={[
                    'px-2 py-0.5 rounded transition-colors',
                    inputs.feeMode === 'percent'
                      ? 'bg-white dark:bg-[#1E2738] text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400',
                  ].join(' ')}
                >
                  %
                </button>
              </div>
            }
          />
        </div>

        {/* Right: Results, Breakdown, Chart */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {frequencyLabel} Payment ({inputs.presetType} loan)
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-3xl sm:text-4xl font-semibold tracking-tight font-mono tabular-nums text-slate-900 dark:text-slate-50">
                    {formatCurrency(result.totalPeriodicPayment, currency)}
                  </span>
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    / {inputs.frequency === 'biweekly' ? '2 wk' : inputs.frequency === 'weekly' ? 'wk' : 'mo'}
                  </span>
                </div>
                {result.interestSaved > 0 && (
                  <p className="mt-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                    Saves {formatCurrency(result.interestSaved, currency)} · Paid off{' '}
                    {formatDurationPeriods(result.periodsSaved, inputs.frequency)} earlier
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onSaveHistory}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1A2232] px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#222C40] transition-colors whitespace-nowrap"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  Save
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1A2232] px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#222C40] transition-colors whitespace-nowrap"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </button>
                <button
                  type="button"
                  onClick={handleExport}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-700 dark:bg-blue-600 px-3.5 text-xs font-medium text-white hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>
              </div>
            </div>

            {/* Cost Split Bar */}
            <div className="space-y-3">
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div className="bg-emerald-600 dark:bg-emerald-500" style={{ width: `${principalPct}%` }} />
                <div className="bg-amber-500 dark:bg-amber-400" style={{ width: `${interestPct}%` }} />
                {feePct > 0 && (
                  <div className="bg-slate-500 dark:bg-slate-400" style={{ width: `${feePct}%` }} />
                )}
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-500" />
                  <span className="text-slate-600 dark:text-slate-400">Principal</span>
                  <span className="font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100">
                    {formatCurrency(result.amountFinanced, currency)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-amber-500 dark:bg-amber-400" />
                  <span className="text-slate-600 dark:text-slate-400">Total Interest</span>
                  <span className="font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100">
                    {formatCurrency(result.totalInterest, currency)}
                  </span>
                </div>
                {result.upfrontFees > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-slate-500 dark:bg-slate-400" />
                    <span className="text-slate-600 dark:text-slate-400">Upfront Fees</span>
                    <span className="font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100">
                      {formatCurrency(result.upfrontFees, currency)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <hr className="border-slate-100 dark:border-slate-800" />

            <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
              <div>
                <p className="text-[12px] text-slate-500 dark:text-slate-400">Amount Financed</p>
                <p className="mt-0.5 text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatCurrencyWhole(result.amountFinanced, currency)}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-slate-500 dark:text-slate-400">Total Interest</p>
                <p className="mt-0.5 text-base font-semibold font-mono tabular-nums text-amber-700 dark:text-amber-400">
                  {formatCurrency(result.totalInterest, currency)}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-slate-500 dark:text-slate-400">Total Cost</p>
                <p className="mt-0.5 text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatCurrency(result.totalCost, currency)}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-slate-500 dark:text-slate-400">Payoff Date</p>
                <p className="mt-0.5 text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {result.payoffDateLabel}
                </p>
              </div>
            </div>

            <hr className="border-slate-100 dark:border-slate-800" />

            <AmortizationChart
              yearlySchedule={result.yearlySchedule}
              baselineYearly={baselineYearly}
              currency={currency}
              showBaseline={result.periodsSaved > 0}
            />
          </div>

          {/* Rate Sensitivity Comparison */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  APR Rate Sensitivity
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Compare payment and total interest across nearby rates.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportRates}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1A2232] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#222C40] transition-colors whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] text-left text-[12.5px]">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0E141F]/60 text-[12px] font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-2 pl-5 pr-3">APR</th>
                    <th className="py-2 px-3 text-right">{frequencyLabel} Payment</th>
                    <th className="py-2 px-3 text-right">Total Interest</th>
                    <th className="py-2 pl-3 pr-5 text-right">Total Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono tabular-nums">
                  {result.rateComparison.map((row) => {
                    const isCurrent = row.delta === 0;
                    return (
                      <tr
                        key={row.rate}
                        className={
                          isCurrent
                            ? 'bg-blue-50/60 dark:bg-blue-950/30 font-medium text-slate-900 dark:text-slate-50'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50/60 dark:hover:bg-[#192231]'
                        }
                      >
                        <td className="py-2 pl-5 pr-3">
                          {row.rate.toFixed(2)}%
                          {isCurrent && (
                            <span className="ml-2 font-sans text-[11px] font-medium text-blue-700 dark:text-blue-400">
                              Current
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-right">
                          {formatCurrency(row.periodicPayment, currency)}
                        </td>
                        <td className="py-2 px-3 text-right text-amber-700 dark:text-amber-400">
                          {formatCurrency(row.totalInterest, currency)}
                        </td>
                        <td className="py-2 pl-3 pr-5 text-right">
                          {formatCurrency(row.totalCost, currency)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Full Schedule Table */}
      <AmortizationTable
        title="Loan Amortization Schedule"
        schedule={result.schedule}
        yearlySchedule={result.yearlySchedule}
        currency={currency}
        mode={tableMode}
        onModeChange={setTableMode}
        periodicLabel={frequencyLabel}
        onExportCsv={handleExport}
      />
    </div>
  );
}
