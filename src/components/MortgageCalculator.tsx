import { useMemo, useState } from 'react';
import { Bookmark, Copy, Download, RotateCcw } from 'lucide-react';
import type { CurrencyCode, MortgageInputs, MortgageResult } from '../types';
import { CURRENCIES } from '../types';
import {
  formatCurrency,
  formatCurrencyWhole,
  formatDurationMonths,
  getCurrentMonthISO,
} from '../utils/finance';
import { buildMortgageSummaryText, exportMortgageCsv } from '../utils/export';
import { NumericField } from './NumericField';
import { AmortizationChart } from './AmortizationChart';
import { AmortizationTable } from './AmortizationTable';

interface MortgageCalculatorProps {
  inputs: MortgageInputs;
  result: MortgageResult;
  onChange: (next: MortgageInputs) => void;
  currency: CurrencyCode;
  onCurrencyChange: (c: CurrencyCode) => void;
  onSaveHistory: () => void;
  onNotify: (msg: string) => void;
}

export const DEFAULT_MORTGAGE_INPUTS: MortgageInputs = {
  homePrice: 480000,
  downPaymentMode: 'percent',
  downPaymentPercent: 20,
  downPaymentAmount: 96000,
  interestRate: 6.35,
  loanTermYears: 30,
  propertyTaxYearly: 5760,
  homeInsuranceYearly: 1680,
  hoaMonthly: 0,
  pmiRateYearly: 0.55,
  includePmiAuto: true,
  extraMonthlyPayment: 0,
  startDate: getCurrentMonthISO(),
};

const MORTGAGE_PRESETS: { label: string; patch: Partial<MortgageInputs> }[] = [
  { label: '$480k · 30 yr', patch: { homePrice: 480000, downPaymentMode: 'percent', downPaymentPercent: 20, loanTermYears: 30, interestRate: 6.35, extraMonthlyPayment: 0 } },
  { label: '$350k · 15 yr', patch: { homePrice: 350000, downPaymentMode: 'percent', downPaymentPercent: 20, loanTermYears: 15, interestRate: 5.75, extraMonthlyPayment: 0 } },
  { label: '$650k · 10% down', patch: { homePrice: 650000, downPaymentMode: 'percent', downPaymentPercent: 10, loanTermYears: 30, interestRate: 6.65, includePmiAuto: true, extraMonthlyPayment: 250 } },
];

export function MortgageCalculator({
  inputs,
  result,
  onChange,
  currency,
  onCurrencyChange,
  onSaveHistory,
  onNotify,
}: MortgageCalculatorProps) {
  const [tableMode, setTableMode] = useState<'yearly' | 'periodic'>('yearly');
  const [showEscrowDetails, setShowEscrowDetails] = useState(true);
  const symbol = CURRENCIES[currency].symbol;

  const update = <K extends keyof MortgageInputs>(key: K, value: MortgageInputs[K]) => {
    onChange({ ...inputs, [key]: value });
  };

  const baselineYearly = useMemo(() => {
    if (result.monthsSaved <= 0) return undefined;
    const rows: { year: number; balance: number }[] = [];
    for (let i = 0; i < result.baselineSchedule.length; i += 12) {
      const slice = result.baselineSchedule.slice(i, i + 12);
      const last = slice[slice.length - 1];
      if (last) rows.push({ year: Math.floor(i / 12) + 1, balance: last.balance });
    }
    return rows;
  }, [result.baselineSchedule, result.monthsSaved]);

  const totalBar = Math.max(1, result.initialTotalMonthly);
  const breakdownItems = [
    { label: 'Principal & Interest', value: result.monthlyPI, color: 'bg-blue-600 dark:bg-blue-500' },
    { label: 'Property Tax', value: result.monthlyTax, color: 'bg-teal-600 dark:bg-teal-500' },
    { label: 'Home Insurance', value: result.monthlyInsurance, color: 'bg-amber-500 dark:bg-amber-400' },
    { label: 'HOA Fees', value: result.monthlyHoa, color: 'bg-slate-500 dark:bg-slate-400' },
    { label: 'PMI (Auto)', value: result.initialMonthlyPmi, color: 'bg-rose-500 dark:bg-rose-400' },
  ].filter((item) => item.value > 0.01);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildMortgageSummaryText(inputs, result, currency));
      onNotify('Summary copied to clipboard');
    } catch {
      onNotify('Could not access clipboard');
    }
  };

  const handleExport = () => {
    exportMortgageCsv(
      inputs,
      result,
      tableMode === 'yearly' ? 'yearly' : 'monthly',
      currency
    );
    onNotify(`Exported ${tableMode === 'yearly' ? 'yearly' : 'monthly'} mortgage CSV`);
  };

  const switchDownMode = (mode: 'percent' | 'amount') => {
    if (mode === inputs.downPaymentMode) return;
    if (mode === 'amount') {
      onChange({
        ...inputs,
        downPaymentMode: 'amount',
        downPaymentAmount: Math.round((inputs.homePrice * inputs.downPaymentPercent) / 100),
      });
    } else {
      const pct = inputs.homePrice > 0 ? (inputs.downPaymentAmount / inputs.homePrice) * 100 : 0;
      onChange({
        ...inputs,
        downPaymentMode: 'percent',
        downPaymentPercent: Math.round(pct * 10) / 10,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Workspace Header Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Mortgage Calculator
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Estimate monthly P&amp;I, escrow, PMI drop-off, and extra-payment savings with full CSV export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden lg:flex items-center gap-1 mr-1">
            {MORTGAGE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => onChange({ ...inputs, ...preset.patch })}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                {preset.label}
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
            onClick={() => onChange({ ...DEFAULT_MORTGAGE_INPUTS, startDate: getCurrentMonthISO() })}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131924] px-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1A2232] transition-colors whitespace-nowrap shrink-0"
            title="Reset to defaults"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Main 2-Column Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left: Input Controls */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-5">
          <NumericField
            label="Home Price"
            value={inputs.homePrice}
            onChange={(v) => update('homePrice', Math.max(0, v))}
            prefix={symbol}
            min={0}
            step={5000}
            slider
            sliderMin={50000}
            sliderMax={2000000}
            sliderStep={5000}
          />

          <NumericField
            label="Down Payment"
            value={inputs.downPaymentMode === 'percent' ? inputs.downPaymentPercent : inputs.downPaymentAmount}
            onChange={(v) =>
              inputs.downPaymentMode === 'percent'
                ? update('downPaymentPercent', Math.max(0, Math.min(100, v)))
                : update('downPaymentAmount', Math.max(0, Math.min(inputs.homePrice, v)))
            }
            prefix={inputs.downPaymentMode === 'amount' ? symbol : undefined}
            suffix={inputs.downPaymentMode === 'percent' ? '%' : undefined}
            step={inputs.downPaymentMode === 'percent' ? 1 : 1000}
            slider
            sliderMin={0}
            sliderMax={inputs.downPaymentMode === 'percent' ? 60 : Math.max(10000, Math.round(inputs.homePrice * 0.6))}
            sliderStep={inputs.downPaymentMode === 'percent' ? 0.5 : 1000}
            hint={
              inputs.downPaymentMode === 'percent'
                ? `${formatCurrencyWhole(result.downPayment, currency)} down · ${result.ltv.toFixed(1)}% LTV`
                : `${result.downPaymentPercent.toFixed(1)}% down · ${result.ltv.toFixed(1)}% LTV`
            }
            rightElement={
              <div className="inline-flex rounded-md bg-slate-100 dark:bg-[#0E141F] p-0.5 text-[11px] font-medium">
                <button
                  type="button"
                  onClick={() => switchDownMode('percent')}
                  className={[
                    'px-2 py-0.5 rounded transition-colors',
                    inputs.downPaymentMode === 'percent'
                      ? 'bg-white dark:bg-[#1E2738] text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400',
                  ].join(' ')}
                >
                  %
                </button>
                <button
                  type="button"
                  onClick={() => switchDownMode('amount')}
                  className={[
                    'px-2 py-0.5 rounded transition-colors',
                    inputs.downPaymentMode === 'amount'
                      ? 'bg-white dark:bg-[#1E2738] text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400',
                  ].join(' ')}
                >
                  {symbol}
                </button>
              </div>
            }
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <NumericField
              label="Interest Rate (APR)"
              value={inputs.interestRate}
              onChange={(v) => update('interestRate', Math.max(0, Math.min(25, v)))}
              suffix="%"
              step={0.05}
              min={0}
              max={25}
              slider
              sliderMin={0}
              sliderMax={12}
              sliderStep={0.05}
            />

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-slate-700 dark:text-slate-300">
                Loan Term
              </label>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 dark:bg-[#0E141F] p-1">
                {[15, 20, 30].map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => update('loanTermYears', yr)}
                    className={[
                      'h-8 rounded-md text-xs font-medium transition-colors whitespace-nowrap',
                      inputs.loanTermYears === yr
                        ? 'bg-white dark:bg-[#1E2738] text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200',
                    ].join(' ')}
                  >
                    {yr} yr
                  </button>
                ))}
              </div>
              <input
                type="number"
                aria-label="Custom loan term in years"
                min={1}
                max={50}
                value={inputs.loanTermYears}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (Number.isFinite(val)) update('loanTermYears', Math.max(1, Math.min(50, val)));
                }}
                className="no-spinner w-full h-8 rounded-md border border-slate-200 dark:border-slate-700/80 bg-transparent px-2.5 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <hr className="border-slate-100 dark:border-slate-800" />

          {/* Taxes, Insurance & Extra */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                Taxes, Insurance &amp; Extra
              </span>
              <button
                type="button"
                onClick={() => setShowEscrowDetails((prev) => !prev)}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
              >
                {showEscrowDetails ? 'Hide' : 'Edit'}
              </button>
            </div>

            {showEscrowDetails && (
              <div className="space-y-3.5 pt-1">
                <div className="grid grid-cols-2 gap-3">
                  <NumericField
                    label="Property Tax / yr"
                    value={inputs.propertyTaxYearly}
                    onChange={(v) => update('propertyTaxYearly', Math.max(0, v))}
                    prefix={symbol}
                    step={100}
                  />
                  <NumericField
                    label="Insurance / yr"
                    value={inputs.homeInsuranceYearly}
                    onChange={(v) => update('homeInsuranceYearly', Math.max(0, v))}
                    prefix={symbol}
                    step={50}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <NumericField
                    label="HOA / mo"
                    value={inputs.hoaMonthly}
                    onChange={(v) => update('hoaMonthly', Math.max(0, v))}
                    prefix={symbol}
                    step={25}
                  />
                  <NumericField
                    label="Extra Payment / mo"
                    value={inputs.extraMonthlyPayment}
                    onChange={(v) => update('extraMonthlyPayment', Math.max(0, v))}
                    prefix={symbol}
                    step={50}
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={inputs.includePmiAuto}
                      onChange={(e) => update('includePmiAuto', e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                    />
                    Auto PMI when LTV &gt; 80% ({inputs.pmiRateYearly}%/yr)
                  </label>
                </div>

                <div className="space-y-1">
                  <label className="text-[12px] font-medium text-slate-600 dark:text-slate-400">
                    Start Month
                  </label>
                  <input
                    type="month"
                    value={inputs.startDate}
                    onChange={(e) => update('startDate', e.target.value || getCurrentMonthISO())}
                    className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E141F] px-3 text-xs font-mono text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Results, Breakdown, Chart */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-6">
            {/* Hero Metric & Actions */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Estimated Monthly Payment {inputs.extraMonthlyPayment > 0 ? '(incl. extra principal)' : ''}
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-3xl sm:text-4xl font-semibold tracking-tight font-mono tabular-nums text-slate-900 dark:text-slate-50">
                    {formatCurrency(result.initialTotalWithExtra, currency)}
                  </span>
                  <span className="text-sm text-slate-500 dark:text-slate-400">/ month</span>
                </div>
                {result.interestSaved > 0 && (
                  <p className="mt-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                    Saves {formatCurrencyWhole(result.interestSaved, currency)} in interest · Paid off{' '}
                    {formatDurationMonths(result.monthsSaved)} earlier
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

            {/* Proportional Breakdown Bar */}
            <div className="space-y-3">
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                {breakdownItems.map((item) => (
                  <div
                    key={item.label}
                    className={`${item.color} transition-opacity`}
                    style={{ width: `${(item.value / totalBar) * 100}%` }}
                    title={`${item.label}: ${formatCurrency(item.value, currency)}`}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
                {breakdownItems.map((item) => (
                  <div key={item.label} className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${item.color}`} />
                    <span className="text-slate-600 dark:text-slate-400">{item.label}</span>
                    <span className="font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100">
                      {formatCurrency(item.value, currency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <hr className="border-slate-100 dark:border-slate-800" />

            {/* 4-Column Summary Strip */}
            <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
              <div>
                <p className="text-[12px] text-slate-500 dark:text-slate-400">Loan Amount</p>
                <p className="mt-0.5 text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatCurrencyWhole(result.loanAmount, currency)}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-slate-500 dark:text-slate-400">Total Interest</p>
                <p className="mt-0.5 text-base font-semibold font-mono tabular-nums text-amber-700 dark:text-amber-400">
                  {formatCurrencyWhole(result.totalInterest, currency)}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-slate-500 dark:text-slate-400">Total Outflow</p>
                <p className="mt-0.5 text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatCurrencyWhole(result.totalPaid, currency)}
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

            {/* Amortization Chart */}
            <AmortizationChart
              yearlySchedule={result.yearlySchedule}
              baselineYearly={baselineYearly}
              currency={currency}
              showBaseline={result.monthsSaved > 0}
            />
          </div>
        </div>
      </div>

      {/* Full Schedule Table */}
      <AmortizationTable
        title="Mortgage Amortization Schedule"
        schedule={result.schedule}
        yearlySchedule={result.yearlySchedule}
        currency={currency}
        mode={tableMode}
        onModeChange={setTableMode}
        periodicLabel="Monthly"
        showEscrow
        onExportCsv={handleExport}
      />
    </div>
  );
}
