import { useMemo, useState } from 'react';
import type { ToolDefinition } from '../../data/catalog';
import {
  calculateBrokerage,
  calculateEMI,
  calculateFD,
  calculatePPF,
  calculatePrepayment,
  calculateRD,
  calculateSIP,
  calculateSSY,
  calculateSWP,
} from '../../utils/indiaCalcs';
import {
  describeLakhsCrores,
  exportGenericCsv,
  formatINR,
  formatINRCompact,
} from '../../utils/inrFormat';
import { NumericField } from '../NumericField';
import { DonutChart } from '../DonutChart';
import { ToolPageShell } from '../ToolPageShell';

interface CalcProps {
  tool: ToolDefinition;
  onNavigate: (slug: string) => void;
  onNotify: (msg: string) => void;
  onSaveSnapshot?: (title: string, label: string, value: string, summary: string) => void;
}

/* ---------------- 1. Loan EMI (Home / Car / Personal) ---------------- */
export function EMICalculator({ tool, onNavigate, onNotify, onSaveSnapshot }: CalcProps) {
  const variant = tool.presetVariant || 'home';
  const defaults =
    variant === 'car'
      ? { amount: 12_00_000, rate: 9.0, years: 5, maxAmt: 50_00_000 }
      : variant === 'personal'
        ? { amount: 5_00_000, rate: 11.5, years: 3, maxAmt: 30_00_000 }
        : { amount: 50_00_000, rate: 8.5, years: 20, maxAmt: 3_00_00_000 };

  const [principal, setPrincipal] = useState(defaults.amount);
  const [rate, setRate] = useState(defaults.rate);
  const [years, setYears] = useState(defaults.years);

  const res = useMemo(() => calculateEMI(principal, rate, years * 12), [principal, rate, years]);

  return (
    <ToolPageShell
      tool={tool}
      onNavigate={onNavigate}
      shareSummary={`${tool.title}: Loan ${formatINRCompact(principal)} at ${rate}% for ${years} yrs → Monthly EMI ${formatINR(res.emi)}. Total Interest ${formatINRCompact(res.totalInterest)}.`}
      onSaveHistory={
        onSaveSnapshot
          ? () =>
              onSaveSnapshot(
                `${tool.shortTitle} · ${formatINRCompact(principal)}`,
                'Monthly EMI',
                formatINR(res.emi),
                `${rate}% APR · ${years} yrs · Total interest ${formatINRCompact(res.totalInterest)}`
              )
          : undefined
      }
      onExportCsv={() => {
        exportGenericCsv(
          `calcsmart-${tool.id}-yearly-schedule.csv`,
          ['Year', 'Principal Paid (INR)', 'Interest Paid (INR)', 'Ending Balance (INR)'],
          res.yearly.map((y) => [y.year, y.principal, y.interest, y.balance])
        );
        onNotify('Exported year-wise EMI schedule CSV');
      }}
      breakdownTitle="Year-wise Amortization Schedule"
      breakdown={
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0E141F]/60 text-slate-500">
                <th className="py-2.5 pl-5 pr-3">Year</th>
                <th className="py-2.5 px-3 text-right">Principal</th>
                <th className="py-2.5 px-3 text-right">Interest</th>
                <th className="py-2.5 pl-3 pr-5 text-right">Ending Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono tabular-nums">
              {res.yearly.map((row) => (
                <tr key={row.year}>
                  <td className="py-2 pl-5 pr-3 font-sans font-medium">Year {row.year}</td>
                  <td className="py-2 px-3 text-right text-emerald-700 dark:text-emerald-400">{formatINR(row.principal)}</td>
                  <td className="py-2 px-3 text-right text-amber-700 dark:text-amber-400">{formatINR(row.interest)}</td>
                  <td className="py-2 pl-3 pr-5 text-right">{formatINR(row.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-5">
          <NumericField
            label="Loan Amount"
            value={principal}
            onChange={(v) => setPrincipal(Math.max(0, v))}
            prefix="₹"
            step={variant === 'home' ? 1_00_000 : 25_000}
            slider
            sliderMin={variant === 'home' ? 5_00_000 : 50_000}
            sliderMax={defaults.maxAmt}
            sliderStep={variant === 'home' ? 1_00_000 : 25_000}
            hint={describeLakhsCrores(principal)}
          />
          <NumericField
            label="Interest Rate (p.a.)"
            value={rate}
            onChange={(v) => setRate(Math.max(0, Math.min(25, v)))}
            suffix="%"
            step={0.1}
            slider
            sliderMin={5}
            sliderMax={20}
            sliderStep={0.1}
          />
          <NumericField
            label="Loan Tenure (Years)"
            value={years}
            onChange={(v) => setYears(Math.max(1, Math.min(35, v)))}
            suffix="yr"
            step={1}
            slider
            sliderMin={1}
            sliderMax={variant === 'home' ? 30 : 7}
            sliderStep={1}
          />
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-slate-500">Monthly EMI</p>
              <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">{formatINR(res.emi)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Total Interest</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-amber-700 dark:text-amber-400">{formatINRCompact(res.totalInterest)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Total Payment</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums">{formatINRCompact(res.totalPayment)}</p>
            </div>
          </div>

          <DonutChart
            centerLabel="Total Outflow"
            centerValue={formatINRCompact(res.totalPayment)}
            segments={[
              { label: 'Principal', value: principal, color: '#059669' },
              { label: 'Total Interest', value: res.totalInterest, color: '#d97706' },
            ]}
          />
        </div>
      </div>
    </ToolPageShell>
  );
}

/* ---------------- 2. Home Loan Prepayment ---------------- */
export function PrepaymentCalculator({ tool, onNavigate, onNotify }: CalcProps) {
  const [principal, setPrincipal] = useState(50_00_000);
  const [rate, setRate] = useState(8.5);
  const [years, setYears] = useState(20);
  const [extraMonthly, setExtraMonthly] = useState(10_000);
  const [lumpSum, setLumpSum] = useState(2_00_000);

  const res = useMemo(
    () => calculatePrepayment(principal, rate, years, extraMonthly, lumpSum),
    [principal, rate, years, extraMonthly, lumpSum]
  );

  return (
    <ToolPageShell
      tool={tool}
      onNavigate={onNavigate}
      shareSummary={`Prepaying ${formatINR(extraMonthly)}/mo + ${formatINRCompact(lumpSum)} lump sum saves ${formatINRCompact(res.interestSaved)} and ${Math.floor(res.monthsSaved / 12)}y ${res.monthsSaved % 12}m on your home loan!`}
      onExportCsv={() => {
        exportGenericCsv(
          'calcsmart-prepayment-schedule.csv',
          ['Year', 'Principal Paid (INR)', 'Interest Paid (INR)', 'Remaining Balance (INR)'],
          res.yearly.map((r) => [r.year, r.principal, r.interest, r.balance])
        );
        onNotify('Exported prepayment schedule CSV');
      }}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-4">
          <NumericField label="Loan Principal" value={principal} onChange={setPrincipal} prefix="₹" step={1_00_000} hint={describeLakhsCrores(principal)} />
          <div className="grid grid-cols-2 gap-3">
            <NumericField label="Rate (p.a.)" value={rate} onChange={setRate} suffix="%" step={0.1} />
            <NumericField label="Tenure" value={years} onChange={(v) => setYears(Math.max(1, Math.min(35, v)))} suffix="yr" />
          </div>
          <NumericField label="Extra Monthly Payment" value={extraMonthly} onChange={setExtraMonthly} prefix="₹" step={1000} slider sliderMin={0} sliderMax={50000} sliderStep={1000} />
          <NumericField label="One-Time Lump Sum" value={lumpSum} onChange={setLumpSum} prefix="₹" step={50000} hint={describeLakhsCrores(lumpSum)} />
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-slate-500">Interest Saved</p>
              <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">{formatINRCompact(res.interestSaved)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Tenure Reduced By</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums">
                {Math.floor(res.monthsSaved / 12)}y {res.monthsSaved % 12}m
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Regular EMI</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums">{formatINR(res.emi)}</p>
            </div>
          </div>

          <DonutChart
            centerLabel="Original Int."
            centerValue={formatINRCompact(res.baselineInterest)}
            segments={[
              { label: 'Interest Saved', value: res.interestSaved, color: '#059669' },
              { label: 'Remaining Interest', value: res.newInterest, color: '#d97706' },
            ]}
          />
        </div>
      </div>
    </ToolPageShell>
  );
}

/* ---------------- 3. FD & RD ---------------- */
export function FDCalculator({ tool, onNavigate, onNotify }: CalcProps) {
  const [amount, setAmount] = useState(5_00_000);
  const [rate, setRate] = useState(7.1);
  const [years, setYears] = useState(5);

  const res = calculateFD(amount, rate, years, 4);

  return (
    <ToolPageShell
      tool={tool}
      onNavigate={onNavigate}
      shareSummary={`FD ${formatINRCompact(amount)} at ${rate}% for ${years} yrs matures to ${formatINR(res.maturity)} (Interest: ${formatINR(res.interest)}).`}
      onExportCsv={() => {
        exportGenericCsv('calcsmart-fd-growth.csv', ['Year', 'Principal', 'Interest Earned', 'Maturity Value'], res.yearly.map((y) => [y.year, y.principal, y.interest, y.value]));
        onNotify('Exported FD growth CSV');
      }}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-5">
          <NumericField label="Deposit Amount" value={amount} onChange={setAmount} prefix="₹" step={10000} slider sliderMin={10000} sliderMax={5000000} sliderStep={10000} hint={describeLakhsCrores(amount)} />
          <NumericField label="Annual Interest Rate" value={rate} onChange={setRate} suffix="%" step={0.1} slider sliderMin={3} sliderMax={10} sliderStep={0.1} />
          <NumericField label="Tenure (Years)" value={years} onChange={(v) => setYears(Math.max(1, Math.min(20, v)))} suffix="yr" slider sliderMin={1} sliderMax={15} sliderStep={1} />
        </div>
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <div><p className="text-xs text-slate-500">Maturity Value</p><p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold tabular-nums">{formatINRCompact(res.maturity)}</p></div>
            <div><p className="text-xs text-slate-500">Invested</p><p className="mt-1 font-mono text-lg font-semibold tabular-nums">{formatINRCompact(res.invested)}</p></div>
            <div><p className="text-xs text-slate-500">Interest Earned</p><p className="mt-1 font-mono text-lg font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">{formatINRCompact(res.interest)}</p></div>
          </div>
          <DonutChart centerLabel="Maturity" centerValue={formatINRCompact(res.maturity)} segments={[{ label: 'Principal', value: res.invested, color: '#2563eb' }, { label: 'Interest', value: res.interest, color: '#059669' }]} />
        </div>
      </div>
    </ToolPageShell>
  );
}

export function RDCalculator({ tool, onNavigate }: CalcProps) {
  const [monthly, setMonthly] = useState(10000);
  const [rate, setRate] = useState(6.8);
  const [years, setYears] = useState(5);
  const res = calculateRD(monthly, rate, years);

  return (
    <ToolPageShell tool={tool} onNavigate={onNavigate} shareSummary={`RD ${formatINR(monthly)}/mo at ${rate}% for ${years} yrs → Maturity ${formatINR(res.maturity)}.`}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-5">
          <NumericField label="Monthly Deposit" value={monthly} onChange={setMonthly} prefix="₹" step={500} slider sliderMin={500} sliderMax={100000} sliderStep={500} />
          <NumericField label="Annual Interest Rate" value={rate} onChange={setRate} suffix="%" step={0.1} slider sliderMin={3} sliderMax={10} sliderStep={0.1} />
          <NumericField label="Tenure (Years)" value={years} onChange={(v) => setYears(Math.max(1, Math.min(10, v)))} suffix="yr" slider sliderMin={1} sliderMax={10} sliderStep={1} />
        </div>
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <div><p className="text-xs text-slate-500">Maturity Value</p><p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold tabular-nums">{formatINRCompact(res.maturity)}</p></div>
            <div><p className="text-xs text-slate-500">Total Deposited</p><p className="mt-1 font-mono text-lg font-semibold tabular-nums">{formatINRCompact(res.invested)}</p></div>
            <div><p className="text-xs text-slate-500">Interest Earned</p><p className="mt-1 font-mono text-lg font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">{formatINRCompact(res.interest)}</p></div>
          </div>
          <DonutChart centerLabel="Maturity" centerValue={formatINRCompact(res.maturity)} segments={[{ label: 'Invested', value: res.invested, color: '#2563eb' }, { label: 'Interest', value: res.interest, color: '#059669' }]} />
        </div>
      </div>
    </ToolPageShell>
  );
}

/* ---------------- 4. SIP & Step-Up SIP ---------------- */
export function SIPCalculator({ tool, onNavigate, onNotify, onSaveSnapshot }: CalcProps) {
  const isStepUp = tool.id === 'step-up-sip';
  const [monthly, setMonthly] = useState(15000);
  const [rate, setRate] = useState(12);
  const [years, setYears] = useState(15);
  const [stepUp, setStepUp] = useState(isStepUp ? 10 : 0);

  const res = useMemo(() => calculateSIP(monthly, rate, years, stepUp), [monthly, rate, years, stepUp]);

  return (
    <ToolPageShell
      tool={tool}
      onNavigate={onNavigate}
      shareSummary={`${isStepUp ? `Step-Up SIP (${stepUp}%/yr)` : 'SIP'} of ${formatINR(monthly)}/mo at ${rate}% for ${years} yrs → Corpus ${formatINRCompact(res.futureValue)} (Wealth Gain ${formatINRCompact(res.returns)}).`}
      onSaveHistory={
        onSaveSnapshot
          ? () =>
              onSaveSnapshot(
                `${tool.shortTitle} · ${formatINR(monthly)}/mo`,
                'Expected Corpus',
                formatINRCompact(res.futureValue),
                `${years} yrs @ ${rate}%${stepUp > 0 ? ` · ${stepUp}% step-up` : ''}`
              )
          : undefined
      }
      onExportCsv={() => {
        exportGenericCsv(
          `calcsmart-${tool.id}-growth.csv`,
          ['Year', 'Invested (INR)', 'Estimated Returns (INR)', 'Total Value (INR)'],
          res.yearly.map((y) => [y.year, y.invested, y.returns, y.value])
        );
        onNotify('Exported SIP growth table CSV');
      }}
      breakdownTitle="Year-wise Corpus Growth"
      breakdown={
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0E141F]/60 text-slate-500">
                <th className="py-2.5 pl-5 pr-3">Year</th>
                <th className="py-2.5 px-3 text-right">Total Invested</th>
                <th className="py-2.5 px-3 text-right">Est. Returns</th>
                <th className="py-2.5 pl-3 pr-5 text-right">Total Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono tabular-nums">
              {res.yearly.map((y) => (
                <tr key={y.year}>
                  <td className="py-2 pl-5 pr-3 font-sans font-medium">Year {y.year}</td>
                  <td className="py-2 px-3 text-right">{formatINR(y.invested)}</td>
                  <td className="py-2 px-3 text-right text-emerald-700 dark:text-emerald-400">{formatINR(y.returns)}</td>
                  <td className="py-2 pl-3 pr-5 text-right font-semibold">{formatINR(y.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-5">
          <NumericField label="Monthly SIP Amount" value={monthly} onChange={setMonthly} prefix="₹" step={500} slider sliderMin={500} sliderMax={200000} sliderStep={500} />
          <NumericField label="Expected Return (p.a.)" value={rate} onChange={setRate} suffix="%" step={0.5} slider sliderMin={4} sliderMax={20} sliderStep={0.5} />
          <NumericField label="Time Horizon (Years)" value={years} onChange={(v) => setYears(Math.max(1, Math.min(40, v)))} suffix="yr" slider sliderMin={1} sliderMax={35} sliderStep={1} />
          <NumericField label="Annual Step-Up (%)" value={stepUp} onChange={(v) => setStepUp(Math.max(0, Math.min(30, v)))} suffix="%" slider sliderMin={0} sliderMax={25} sliderStep={1} />
        </div>
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div><p className="text-xs text-slate-500">Projected Corpus</p><p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">{formatINRCompact(res.futureValue)}</p></div>
            <div><p className="text-xs text-slate-500">Invested Amount</p><p className="mt-1 font-mono text-xl font-semibold tabular-nums">{formatINRCompact(res.invested)}</p></div>
            <div><p className="text-xs text-slate-500">Est. Wealth Gain</p><p className="mt-1 font-mono text-xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">{formatINRCompact(res.returns)}</p></div>
          </div>
          <DonutChart centerLabel="Final Corpus" centerValue={formatINRCompact(res.futureValue)} segments={[{ label: 'Invested', value: res.invested, color: '#2563eb' }, { label: 'Wealth Gain', value: res.returns, color: '#059669' }]} />
        </div>
      </div>
    </ToolPageShell>
  );
}

/* ---------------- 5. SWP ---------------- */
export function SWPCalculator({ tool, onNavigate }: CalcProps) {
  const [corpus, setCorpus] = useState(50_00_000);
  const [draw, setDraw] = useState(35_000);
  const [rate, setRate] = useState(9);
  const [years, setYears] = useState(15);

  const res = calculateSWP(corpus, draw, rate, years);

  return (
    <ToolPageShell tool={tool} onNavigate={onNavigate} shareSummary={`SWP from ${formatINRCompact(corpus)} drawing ${formatINR(draw)}/mo at ${rate}% → Remaining balance ${formatINRCompact(res.remainingBalance)} after ${years} yrs.`}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-5">
          <NumericField label="Initial Corpus" value={corpus} onChange={setCorpus} prefix="₹" step={1_00_000} slider sliderMin={5_00_000} sliderMax={5_00_00_000} sliderStep={1_00_000} hint={describeLakhsCrores(corpus)} />
          <NumericField label="Monthly Withdrawal" value={draw} onChange={setDraw} prefix="₹" step={2000} slider sliderMin={5000} sliderMax={200000} sliderStep={1000} />
          <NumericField label="Expected Annual Return" value={rate} onChange={setRate} suffix="%" step={0.5} />
          <NumericField label="Duration (Years)" value={years} onChange={(v) => setYears(Math.max(1, Math.min(40, v)))} suffix="yr" />
        </div>
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <div><p className="text-xs text-slate-500">Remaining Corpus</p><p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold tabular-nums">{formatINRCompact(res.remainingBalance)}</p></div>
            <div><p className="text-xs text-slate-500">Total Withdrawn</p><p className="mt-1 font-mono text-lg font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">{formatINRCompact(res.totalWithdrawn)}</p></div>
            <div><p className="text-xs text-slate-500">Corpus Lasted</p><p className="mt-1 font-mono text-lg font-semibold tabular-nums">{(res.monthsLasted / 12).toFixed(1)} yr</p></div>
          </div>
          <DonutChart centerLabel="Remaining" centerValue={formatINRCompact(res.remainingBalance)} segments={[{ label: 'Total Withdrawn', value: res.totalWithdrawn, color: '#059669' }, { label: 'Final Balance', value: res.remainingBalance, color: '#2563eb' }]} />
        </div>
      </div>
    </ToolPageShell>
  );
}

/* ---------------- 6. PPF / NPS / SSY ---------------- */
export function PPFCalculator({ tool, onNavigate, onNotify }: CalcProps) {
  const [yearly, setYearly] = useState(1_50_000);
  const [years, setYears] = useState(15);
  const [rate, setRate] = useState(7.1);
  const res = calculatePPF(yearly, years, rate);

  return (
    <ToolPageShell
      tool={tool}
      onNavigate={onNavigate}
      shareSummary={`PPF ${formatINR(yearly)}/yr for ${years} yrs @ ${rate}% → Tax-free maturity ${formatINRCompact(res.maturity)}.`}
      onExportCsv={() => {
        exportGenericCsv('calcsmart-ppf.csv', ['Year', 'Invested', 'Interest', 'Balance'], res.yearly.map((y) => [y.year, y.invested, y.interest, y.value]));
        onNotify('Exported PPF schedule CSV');
      }}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-5">
          <NumericField label="Yearly Deposit (max ₹1.5L)" value={yearly} onChange={(v) => setYearly(Math.max(500, Math.min(150000, v)))} prefix="₹" step={5000} slider sliderMin={500} sliderMax={150000} sliderStep={2500} />
          <NumericField label="Duration (Years)" value={years} onChange={(v) => setYears(Math.max(15, Math.min(35, v)))} suffix="yr" slider sliderMin={15} sliderMax={35} sliderStep={5} />
          <NumericField label="Interest Rate (Current 7.1%)" value={rate} onChange={setRate} suffix="%" step={0.1} />
        </div>
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <div><p className="text-xs text-slate-500">Tax-Free Maturity</p><p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold tabular-nums">{formatINRCompact(res.maturity)}</p></div>
            <div><p className="text-xs text-slate-500">Invested</p><p className="mt-1 font-mono text-lg font-semibold tabular-nums">{formatINRCompact(res.invested)}</p></div>
            <div><p className="text-xs text-slate-500">Interest Earned</p><p className="mt-1 font-mono text-lg font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">{formatINRCompact(res.interest)}</p></div>
          </div>
          <DonutChart centerLabel="Maturity" centerValue={formatINRCompact(res.maturity)} segments={[{ label: 'Invested', value: res.invested, color: '#2563eb' }, { label: 'Tax-Free Interest', value: res.interest, color: '#059669' }]} />
        </div>
      </div>
    </ToolPageShell>
  );
}

export function NPSCalculator({ tool, onNavigate }: CalcProps) {
  const [monthly, setMonthly] = useState(10000);
  const [currentAge, setCurrentAge] = useState(28);
  const [expectedReturn, setExpectedReturn] = useState(10);
  const [annuityPct, setAnnuityPct] = useState(40);
  const [annuityRate, setAnnuityRate] = useState(6);

  const years = Math.max(1, 60 - currentAge);
  const res = calculateSIP(monthly, expectedReturn, years, 0);
  const annuityCorpus = (res.futureValue * annuityPct) / 100;
  const lumpSum = res.futureValue - annuityCorpus;
  const monthlyPension = (annuityCorpus * (annuityRate / 100)) / 12;

  return (
    <ToolPageShell tool={tool} onNavigate={onNavigate} shareSummary={`NPS ${formatINR(monthly)}/mo from age ${currentAge} to 60 → Corpus ${formatINRCompact(res.futureValue)}, Lump Sum ${formatINRCompact(lumpSum)}, Pension ${formatINR(monthlyPension)}/mo.`}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-4">
          <NumericField label="Monthly NPS Contribution" value={monthly} onChange={setMonthly} prefix="₹" step={1000} slider sliderMin={500} sliderMax={100000} sliderStep={500} />
          <div className="grid grid-cols-2 gap-3">
            <NumericField label="Current Age" value={currentAge} onChange={(v) => setCurrentAge(Math.max(18, Math.min(59, v)))} suffix="yr" />
            <NumericField label="Expected Return" value={expectedReturn} onChange={setExpectedReturn} suffix="%" step={0.5} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumericField label="Annuity Split (min 40%)" value={annuityPct} onChange={(v) => setAnnuityPct(Math.max(40, Math.min(100, v)))} suffix="%" />
            <NumericField label="Annuity Rate" value={annuityRate} onChange={setAnnuityRate} suffix="%" step={0.25} />
          </div>
        </div>
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <div><p className="text-xs text-slate-500">Monthly Pension</p><p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">{formatINR(monthlyPension)}</p></div>
            <div><p className="text-xs text-slate-500">Tax-Free Lump Sum</p><p className="mt-1 font-mono text-lg font-semibold tabular-nums">{formatINRCompact(lumpSum)}</p></div>
            <div><p className="text-xs text-slate-500">Total Corpus (Age 60)</p><p className="mt-1 font-mono text-lg font-semibold tabular-nums">{formatINRCompact(res.futureValue)}</p></div>
          </div>
          <DonutChart centerLabel="Age 60 Corpus" centerValue={formatINRCompact(res.futureValue)} segments={[{ label: 'Lump Sum (Tax-Free)', value: lumpSum, color: '#059669' }, { label: 'Annuity Corpus', value: annuityCorpus, color: '#2563eb' }]} />
        </div>
      </div>
    </ToolPageShell>
  );
}

export function SSYCalculator({ tool, onNavigate }: CalcProps) {
  const [yearly, setYearly] = useState(1_50_000);
  const [girlAge, setGirlAge] = useState(4);
  const res = calculateSSY(yearly, girlAge, 8.2);

  return (
    <ToolPageShell tool={tool} onNavigate={onNavigate} shareSummary={`SSY ${formatINR(yearly)}/yr (Age ${girlAge}) → Matures at age ${res.maturityAge} with ${formatINRCompact(res.maturity)}.`}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-5">
          <NumericField label="Yearly Deposit (max ₹1.5L)" value={yearly} onChange={(v) => setYearly(Math.max(250, Math.min(150000, v)))} prefix="₹" step={5000} slider sliderMin={1000} sliderMax={150000} sliderStep={1000} />
          <NumericField label="Girl Child Age (0–10)" value={girlAge} onChange={(v) => setGirlAge(Math.max(0, Math.min(10, Math.round(v))))} suffix="yr" slider sliderMin={0} sliderMax={10} sliderStep={1} />
        </div>
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <div><p className="text-xs text-slate-500">Maturity (Age {res.maturityAge})</p><p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold tabular-nums">{formatINRCompact(res.maturity)}</p></div>
            <div><p className="text-xs text-slate-500">Deposited (15 yrs)</p><p className="mt-1 font-mono text-lg font-semibold tabular-nums">{formatINRCompact(res.invested)}</p></div>
            <div><p className="text-xs text-slate-500">Interest @ 8.2%</p><p className="mt-1 font-mono text-lg font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">{formatINRCompact(res.interest)}</p></div>
          </div>
          <DonutChart centerLabel="Maturity" centerValue={formatINRCompact(res.maturity)} segments={[{ label: 'Total Deposits', value: res.invested, color: '#2563eb' }, { label: 'Interest Earned', value: res.interest, color: '#059669' }]} />
        </div>
      </div>
    </ToolPageShell>
  );
}

/* ---------------- 7. Stock Brokerage & F&O ---------------- */
export function BrokerageCalculator({ tool, onNavigate, onNotify }: CalcProps) {
  const [segment, setSegment] = useState<'delivery' | 'intraday' | 'futures' | 'options'>('intraday');
  const [buy, setBuy] = useState(1000);
  const [sell, setSell] = useState(1025);
  const [qty, setQty] = useState(100);

  const res = calculateBrokerage(segment, buy, sell, qty);

  return (
    <ToolPageShell
      tool={tool}
      onNavigate={onNavigate}
      shareSummary={`${segment.toUpperCase()} Trade (${qty} qty): Gross P&L ${formatINR(res.grossPnL)}, Charges ${formatINR(res.totalCharges, 2)}, Net P&L ${formatINR(res.netPnL, 2)}.`}
      onExportCsv={() => {
        exportGenericCsv(
          'calcsmart-brokerage.csv',
          ['Charge Item', 'Amount (INR)'],
          [
            ['Total Turnover', res.totalTurnover],
            ['Gross P&L', res.grossPnL],
            ['Brokerage', res.brokerage],
            ['STT / CTT', res.stt],
            ['Exchange Txn Charges', res.exchangeTxn],
            ['Stamp Duty', res.stampDuty],
            ['SEBI Charges', res.sebi],
            ['GST (18%)', res.gst],
            ['Total Charges', res.totalCharges],
            ['Net P&L', res.netPnL],
          ]
        );
        onNotify('Exported brokerage charges CSV');
      }}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 rounded-lg bg-slate-100 dark:bg-[#0E141F] p-1">
            {(['delivery', 'intraday', 'futures', 'options'] as const).map((s) => (
              <button key={s} type="button" onClick={() => setSegment(s)} className={`h-8 rounded-md text-xs font-medium capitalize ${segment === s ? 'bg-white dark:bg-[#1E2738] shadow-xs text-slate-900 dark:text-slate-100' : 'text-slate-600 dark:text-slate-400'}`}>
                {s}
              </button>
            ))}
          </div>
          <NumericField label="Buy Price" value={buy} onChange={setBuy} prefix="₹" step={1} />
          <NumericField label="Sell Price" value={sell} onChange={setSell} prefix="₹" step={1} />
          <NumericField label="Quantity" value={qty} onChange={(v) => setQty(Math.max(1, Math.round(v)))} step={10} />
        </div>
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-3 gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div><p className="text-xs text-slate-500">Net P&amp;L</p><p className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${res.netPnL >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>{formatINR(res.netPnL, 2)}</p></div>
            <div><p className="text-xs text-slate-500">Total Charges</p><p className="mt-1 font-mono text-xl font-semibold tabular-nums text-amber-700 dark:text-amber-400">{formatINR(res.totalCharges, 2)}</p></div>
            <div><p className="text-xs text-slate-500">Points to Breakeven</p><p className="mt-1 font-mono text-xl font-semibold tabular-nums">{res.breakeven.toFixed(2)}</p></div>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-mono tabular-nums">
            {[
              ['Brokerage', res.brokerage],
              ['STT / CTT', res.stt],
              ['Exchange Transaction Charges', res.exchangeTxn],
              ['Stamp Duty', res.stampDuty],
              ['SEBI Turnover Fees', res.sebi],
              ['GST (18%)', res.gst],
            ].map(([label, val]) => (
              <div key={String(label)} className="flex justify-between py-2">
                <span className="font-sans text-slate-600 dark:text-slate-400">{label}</span>
                <span>{formatINR(Number(val), 2)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ToolPageShell>
  );
}
