import { useMemo, useState } from 'react';
import type { ToolDefinition } from '../../data/catalog';
import {
  calculateHRA,
  calculateIncomeTaxNew,
  calculateIncomeTaxOld,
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

/* ---------------- 1. Income Tax (Old vs New FY 2026-27) ---------------- */
export function IncomeTaxCalculator({ tool, onNavigate, onNotify, onSaveSnapshot }: CalcProps) {
  const [grossIncome, setGrossIncome] = useState(16_00_000);
  const [isSalaried, setIsSalaried] = useState(true);
  const [deduction80C80D, setDeduction80C80D] = useState(2_00_000);
  const [hraAndHomeLoan, setHraAndHomeLoan] = useState(1_80_000);
  const [npsEmployer, setNpsEmployer] = useState(0);
  const [ageGroup, setAgeGroup] = useState<'below60' | 'senior' | 'super'>('below60');

  const newRes = useMemo(
    () => calculateIncomeTaxNew(grossIncome, isSalaried, npsEmployer),
    [grossIncome, isSalaried, npsEmployer]
  );
  const oldRes = useMemo(
    () => calculateIncomeTaxOld(grossIncome, deduction80C80D, hraAndHomeLoan, isSalaried, ageGroup),
    [grossIncome, deduction80C80D, hraAndHomeLoan, isSalaried, ageGroup]
  );

  const recommended = newRes.totalTax <= oldRes.totalTax ? 'New Regime' : 'Old Regime';
  const savings = Math.abs(oldRes.totalTax - newRes.totalTax);
  const winner = newRes.totalTax <= oldRes.totalTax ? newRes : oldRes;

  return (
    <ToolPageShell
      tool={tool}
      onNavigate={onNavigate}
      shareSummary={`Income ${formatINRCompact(grossIncome)} (FY 2026–27): New Regime tax ${formatINR(newRes.totalTax)} vs Old Regime ${formatINR(oldRes.totalTax)}. ${recommended} saves ${formatINR(savings)}.`}
      onSaveHistory={
        onSaveSnapshot
          ? () =>
              onSaveSnapshot(
                `Income Tax · ${formatINRCompact(grossIncome)}`,
                `${recommended} Tax`,
                formatINR(winner.totalTax),
                `New: ${formatINRCompact(newRes.totalTax)} vs Old: ${formatINRCompact(oldRes.totalTax)}`
              )
          : undefined
      }
      onExportCsv={() => {
        exportGenericCsv(
          'calcsmart-income-tax-fy26-27.csv',
          ['Regime', 'Slab', 'Taxable Income (INR)', 'Rate (%)', 'Tax (INR)'],
          [
            ...newRes.slabs.map((s) => ['New Regime', s.slab, s.taxable, s.rate, s.tax]),
            ...oldRes.slabs.map((s) => ['Old Regime', s.slab, s.taxable, s.rate, s.tax]),
          ]
        );
        onNotify('Exported FY 2026–27 tax slab CSV');
      }}
      breakdownTitle="Slab-wise Comparison (New vs. Old Regime)"
      breakdown={
        <div className="grid grid-cols-1 divide-y md:grid-cols-2 md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800">
          {[
            { name: 'New Regime (FY 2026–27)', res: newRes },
            { name: 'Old Regime', res: oldRes },
          ].map(({ name, res }) => (
            <div key={name} className="overflow-x-auto">
              <div className="px-5 py-3 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-50/70 dark:bg-[#0E141F]/60">
                {name}
              </div>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-500">
                    <th className="py-2 pl-5 pr-2">Slab</th>
                    <th className="py-2 px-2 text-right">Taxable</th>
                    <th className="py-2 px-2 text-right">Rate</th>
                    <th className="py-2 pl-2 pr-5 text-right">Tax</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono tabular-nums">
                  {res.slabs.map((s) => (
                    <tr key={s.slab}>
                      <td className="py-2 pl-5 pr-2 font-sans text-slate-600 dark:text-slate-300">{s.slab}</td>
                      <td className="py-2 px-2 text-right">{formatINR(s.taxable)}</td>
                      <td className="py-2 px-2 text-right text-slate-500">{s.rate}%</td>
                      <td className="py-2 pl-2 pr-5 text-right font-medium">{formatINR(s.tax)}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50/60 dark:bg-[#0E141F]/40 font-semibold">
                    <td className="py-2 pl-5 pr-2 font-sans" colSpan={3}>Rebate / Relief (Sec 87A)</td>
                    <td className="py-2 pl-2 pr-5 text-right text-emerald-700 dark:text-emerald-400">
                      −{formatINR(res.rebate87A + res.marginalRelief)}
                    </td>
                  </tr>
                  <tr className="font-semibold">
                    <td className="py-2 pl-5 pr-2 font-sans" colSpan={3}>Cess (4%) + Surcharge</td>
                    <td className="py-2 pl-2 pr-5 text-right">{formatINR(res.cess + res.surcharge)}</td>
                  </tr>
                  <tr className="bg-slate-100/70 dark:bg-[#192231] font-semibold text-slate-900 dark:text-slate-50">
                    <td className="py-2.5 pl-5 pr-2 font-sans" colSpan={3}>Total Tax Payable</td>
                    <td className="py-2.5 pl-2 pr-5 text-right">{formatINR(res.totalTax)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          ))}
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-4">
          <NumericField
            label="Gross Annual Income"
            value={grossIncome}
            onChange={(v) => setGrossIncome(Math.max(0, v))}
            prefix="₹"
            step={25000}
            slider
            sliderMin={300000}
            sliderMax={6000000}
            sliderStep={25000}
            hint={describeLakhsCrores(grossIncome)}
          />

          <div className="flex items-center justify-between gap-2 text-xs">
            <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isSalaried}
                onChange={(e) => setIsSalaried(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              Salaried employee (Std. Deduction)
            </label>
          </div>

          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-slate-700 dark:text-slate-300">
              Age Group (Old Regime)
            </label>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 dark:bg-[#0E141F] p-1">
              {([
                ['below60', 'Below 60'],
                ['senior', '60–80'],
                ['super', '80+'],
              ] as const).map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAgeGroup(val)}
                  className={`h-8 rounded-md text-xs font-medium transition-colors ${
                    ageGroup === val
                      ? 'bg-white dark:bg-[#1E2738] text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <NumericField
            label="Old Regime Deductions (80C, 80D, NPS)"
            value={deduction80C80D}
            onChange={(v) => setDeduction80C80D(Math.max(0, v))}
            prefix="₹"
            step={10000}
            hint={describeLakhsCrores(deduction80C80D)}
          />

          <NumericField
            label="HRA & Home Loan Interest (Old Regime)"
            value={hraAndHomeLoan}
            onChange={(v) => setHraAndHomeLoan(Math.max(0, v))}
            prefix="₹"
            step={10000}
          />

          <NumericField
            label="Employer NPS 80CCD(2) (New Regime)"
            value={npsEmployer}
            onChange={(v) => setNpsEmployer(Math.max(0, v))}
            prefix="₹"
            step={5000}
          />
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                Recommended: {recommended}
              </p>
              <div className="mt-1 font-mono text-3xl sm:text-4xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                {formatINR(winner.totalTax)}
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Saves <span className="font-semibold text-emerald-700 dark:text-emerald-400">{formatINR(savings)}</span>/yr · Effective tax rate {winner.effectiveRate.toFixed(1)}%
              </p>
            </div>
            <div className="text-left sm:text-right font-mono tabular-nums">
              <div className="text-xs text-slate-500 font-sans">Annual Take-Home</div>
              <div className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {formatINRCompact(winner.netTakeHome)}
              </div>
              <div className="text-xs text-slate-500">{formatINR(winner.netTakeHome / 12)} / mo</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 border-y border-slate-100 dark:border-slate-800 py-4">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">New Regime Tax</p>
              <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatINR(newRes.totalTax)}
              </p>
              <p className="text-[11px] text-slate-500">Taxable: {formatINRCompact(newRes.taxableIncome)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Old Regime Tax</p>
              <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatINR(oldRes.totalTax)}
              </p>
              <p className="text-[11px] text-slate-500">Taxable: {formatINRCompact(oldRes.taxableIncome)}</p>
            </div>
          </div>

          <DonutChart
            centerLabel="Gross Income"
            centerValue={formatINRCompact(grossIncome)}
            segments={[
              { label: 'Net Take-Home', value: winner.netTakeHome, color: '#059669' },
              { label: 'Total Income Tax', value: winner.totalTax, color: '#d97706' },
            ]}
          />
        </div>
      </div>
    </ToolPageShell>
  );
}

/* ---------------- 2. CTC to In-Hand Salary ---------------- */
export function CTCToInHandCalculator({ tool, onNavigate, onNotify, onSaveSnapshot }: CalcProps) {
  const [ctc, setCtc] = useState(14_00_000);
  const [bonusPct, setBonusPct] = useState(10);
  const [basicPct, setBasicPct] = useState(40);
  const [profTaxMonthly, setProfTaxMonthly] = useState(200);
  const [regime, setRegime] = useState<'new' | 'old'>('new');
  const [pfCap1800, setPfCap1800] = useState(false);

  const bonus = (ctc * bonusPct) / 100;
  const fixedAnnual = Math.max(0, ctc - bonus);
  const basicAnnual = (fixedAnnual * basicPct) / 100;
  const pfEachAnnual = pfCap1800 ? 1800 * 12 : basicAnnual * 0.12;
  const gratuityAnnual = basicAnnual * 0.0481;
  const grossCashAnnual = Math.max(0, fixedAnnual - pfEachAnnual - gratuityAnnual);
  const taxRes =
    regime === 'new'
      ? calculateIncomeTaxNew(grossCashAnnual + bonus, true)
      : calculateIncomeTaxOld(grossCashAnnual + bonus, Math.min(150000, pfEachAnnual), 0, true);

  const annualDeductions = pfEachAnnual + profTaxMonthly * 12 + taxRes.totalTax;
  const monthlyInHand = Math.max(0, (grossCashAnnual - annualDeductions) / 12);

  return (
    <ToolPageShell
      tool={tool}
      onNavigate={onNavigate}
      shareSummary={`Annual CTC ${formatINRCompact(ctc)} → Est. Monthly In-Hand ${formatINR(monthlyInHand)} (${regime.toUpperCase()} regime, FY 2026–27).`}
      onSaveHistory={
        onSaveSnapshot
          ? () =>
              onSaveSnapshot(
                `CTC to In-Hand · ${formatINRCompact(ctc)}`,
                'Monthly In-Hand',
                formatINR(monthlyInHand),
                `${regime === 'new' ? 'New' : 'Old'} Regime · Annual tax ${formatINRCompact(taxRes.totalTax)}`
              )
          : undefined
      }
      onExportCsv={() => {
        exportGenericCsv(
          'calcsmart-ctc-breakdown.csv',
          ['Component', 'Annual (INR)', 'Monthly (INR)'],
          [
            ['Total CTC', ctc, ctc / 12],
            ['Variable Bonus (Excluded from monthly)', bonus, bonus / 12],
            ['Employer EPF', pfEachAnnual, pfEachAnnual / 12],
            ['Gratuity Provision', gratuityAnnual, gratuityAnnual / 12],
            ['Employee EPF', pfEachAnnual, pfEachAnnual / 12],
            ['Professional Tax', profTaxMonthly * 12, profTaxMonthly],
            ['Estimated Income Tax TDS', taxRes.totalTax, taxRes.totalTax / 12],
            ['Estimated In-Hand Salary', monthlyInHand * 12, monthlyInHand],
          ]
        );
        onNotify('Exported CTC salary breakdown CSV');
      }}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-4">
          <NumericField
            label="Annual CTC"
            value={ctc}
            onChange={(v) => setCtc(Math.max(0, v))}
            prefix="₹"
            step={50000}
            slider
            sliderMin={300000}
            sliderMax={6000000}
            sliderStep={50000}
            hint={describeLakhsCrores(ctc)}
          />
          <NumericField
            label="Variable / Performance Bonus"
            value={bonusPct}
            onChange={(v) => setBonusPct(Math.max(0, Math.min(40, v)))}
            suffix="%"
            step={1}
            slider
            sliderMin={0}
            sliderMax={30}
            sliderStep={1}
          />
          <NumericField
            label="Basic Salary (% of Fixed)"
            value={basicPct}
            onChange={(v) => setBasicPct(Math.max(20, Math.min(70, v)))}
            suffix="%"
            step={1}
          />
          <NumericField
            label="Professional Tax / Month"
            value={profTaxMonthly}
            onChange={(v) => setProfTaxMonthly(Math.max(0, Math.min(500, v)))}
            prefix="₹"
            step={50}
          />
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 dark:bg-[#0E141F] p-1">
            {(['new', 'old'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRegime(r)}
                className={`h-8 rounded-md text-xs font-medium capitalize transition-colors ${
                  regime === r
                    ? 'bg-white dark:bg-[#1E2738] text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {r} Regime
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={pfCap1800}
              onChange={(e) => setPfCap1800(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            Cap EPF at ₹1,800/month statutory minimum
          </label>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-6">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Estimated Monthly Take-Home</p>
            <div className="mt-1 font-mono text-3xl sm:text-4xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
              {formatINR(monthlyInHand)}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Annual in-hand (excl. bonus): {formatINRCompact(monthlyInHand * 12)} · Annual TDS: {formatINRCompact(taxRes.totalTax)}
            </p>
          </div>

          <DonutChart
            centerLabel="Monthly CTC"
            centerValue={formatINRCompact(ctc / 12)}
            segments={[
              { label: 'Monthly In-Hand', value: monthlyInHand, color: '#059669' },
              { label: 'Income Tax TDS', value: taxRes.totalTax / 12, color: '#d97706' },
              { label: 'EPF (Emp + Empr)', value: (pfEachAnnual * 2) / 12, color: '#2563eb' },
              { label: 'Bonus / Gratuity / PT', value: (bonus + gratuityAnnual) / 12 + profTaxMonthly, color: '#64748b' },
            ]}
          />
        </div>
      </div>
    </ToolPageShell>
  );
}

/* ---------------- 3. HRA Exemption ---------------- */
export function HRACalculator({ tool, onNavigate, onNotify }: CalcProps) {
  const [basic, setBasic] = useState(6_00_000);
  const [da, setDa] = useState(0);
  const [hraReceived, setHraReceived] = useState(2_40_000);
  const [rentPaid, setRentPaid] = useState(2_64_000);
  const [isMetro, setIsMetro] = useState(true);

  const res = calculateHRA(basic, da, hraReceived, rentPaid, isMetro);

  return (
    <ToolPageShell
      tool={tool}
      onNavigate={onNavigate}
      shareSummary={`HRA Exemption: ${formatINR(res.exempt)}/yr tax-free (Taxable HRA: ${formatINR(res.taxable)}/yr).`}
      onExportCsv={() => {
        exportGenericCsv(
          'calcsmart-hra-exemption.csv',
          ['Rule', 'Annual Amount (INR)'],
          [
            ['Actual HRA Received', res.rule1],
            ['Rent Paid minus 10% of Basic+DA', res.rule2],
            [isMetro ? '50% of Basic+DA (Metro)' : '40% of Basic+DA (Non-Metro)', res.rule3],
            ['Exempt HRA (Minimum)', res.exempt],
            ['Taxable HRA', res.taxable],
          ]
        );
        onNotify('Exported HRA calculation CSV');
      }}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-4">
          <NumericField label="Basic Salary (Annual)" value={basic} onChange={setBasic} prefix="₹" step={10000} />
          <NumericField label="Dearness Allowance (DA)" value={da} onChange={setDa} prefix="₹" step={5000} />
          <NumericField label="Actual HRA Received (Annual)" value={hraReceived} onChange={setHraReceived} prefix="₹" step={5000} />
          <NumericField label="Total Rent Paid (Annual)" value={rentPaid} onChange={setRentPaid} prefix="₹" step={6000} />
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 dark:bg-[#0E141F] p-1">
            {[
              { label: 'Metro (50%)', val: true },
              { label: 'Non-Metro (40%)', val: false },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setIsMetro(opt.val)}
                className={`h-8 rounded-md text-xs font-medium ${
                  isMetro === opt.val
                    ? 'bg-white dark:bg-[#1E2738] text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-slate-500">Tax-Exempt HRA (Yearly)</p>
              <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                {formatINR(res.exempt)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Taxable HRA (Yearly)</p>
              <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                {formatINR(res.taxable)}
              </p>
            </div>
          </div>

          <DonutChart
            centerLabel="Total HRA"
            centerValue={formatINRCompact(hraReceived)}
            segments={[
              { label: 'Exempt HRA', value: res.exempt, color: '#059669' },
              { label: 'Taxable HRA', value: res.taxable, color: '#d97706' },
            ]}
          />

          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {[
              ['1. Actual HRA received', res.rule1],
              ['2. Rent paid minus 10% of Basic+DA', res.rule2],
              [`3. ${isMetro ? '50%' : '40%'} of Basic+DA`, res.rule3],
            ].map(([label, val]) => (
              <div key={String(label)} className="flex justify-between py-2.5">
                <span className="text-slate-600 dark:text-slate-400">{label}</span>
                <span className="font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100">
                  {formatINR(Number(val))}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ToolPageShell>
  );
}

/* ---------------- 4. Rent Receipt Generator ---------------- */
export function RentReceiptGenerator({ tool, onNavigate }: CalcProps) {
  const [tenant, setTenant] = useState('Aarav Sharma');
  const [landlord, setLandlord] = useState('Rajesh Kulkarni');
  const [pan, setPan] = useState('ABCDE1234F');
  const [address, setAddress] = useState('Flat 402, Green Park Residency, Pune 411001');
  const [monthlyRent, setMonthlyRent] = useState(22000);
  const [monthsCount, setMonthsCount] = useState(3);
  const [mode, setMode] = useState('UPI / Bank Transfer');

  const months = ['April 2026', 'May 2026', 'June 2026', 'July 2026', 'August 2026', 'September 2026', 'October 2026', 'November 2026', 'December 2026', 'January 2027', 'February 2027', 'March 2027'].slice(0, monthsCount);

  return (
    <ToolPageShell
      tool={tool}
      onNavigate={onNavigate}
      shareSummary={`Printable rent receipt generated for ${formatINR(monthlyRent)}/month (${monthsCount} months).`}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="no-print lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-3.5">
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Tenant Name</label>
            <input value={tenant} onChange={(e) => setTenant(e.target.value)} className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E141F] px-3 text-sm" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Landlord Name</label>
            <input value={landlord} onChange={(e) => setLandlord(e.target.value)} className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E141F] px-3 text-sm" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Landlord PAN (if rent &gt; ₹1L/yr)</label>
            <input value={pan} onChange={(e) => setPan(e.target.value.toUpperCase())} className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E141F] px-3 text-sm font-mono uppercase" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Property Address</label>
            <textarea rows={2} value={address} onChange={(e) => setAddress(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E141F] p-2.5 text-sm" />
          </div>
          <NumericField label="Monthly Rent" value={monthlyRent} onChange={setMonthlyRent} prefix="₹" step={1000} />
          <div className="grid grid-cols-2 gap-3">
            <NumericField label="Months" value={monthsCount} onChange={(v) => setMonthsCount(Math.max(1, Math.min(12, Math.round(v))))} min={1} max={12} />
            <div className="space-y-1">
              <label className="text-[13px] font-medium text-slate-700 dark:text-slate-300">Mode</label>
              <select value={mode} onChange={(e) => setMode(e.target.value)} className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E141F] px-2 text-xs">
                <option>UPI / Bank Transfer</option>
                <option>Cheque</option>
                <option>Cash</option>
              </select>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-4">
          {months.map((m, idx) => (
            <div key={m} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131924] p-5 space-y-3 print-clean">
              <div className="flex items-center justify-between border-b border-dashed border-slate-300 dark:border-slate-700 pb-2.5">
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Rent Receipt — {m}
                </span>
                <span className="font-mono text-xs text-slate-500">Receipt #{idx + 1}</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                Received a sum of <strong className="font-mono">{formatINR(monthlyRent)}</strong> via{' '}
                <strong>{mode}</strong> from <strong>{tenant}</strong> towards house rent for the property located at{' '}
                <strong>{address}</strong> for the month of <strong>{m}</strong>.
              </p>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pt-3 text-xs text-slate-500 dark:text-slate-400">
                <div>
                  Landlord: <strong className="text-slate-800 dark:text-slate-200">{landlord}</strong>
                  {pan && <span className="ml-2 font-mono">PAN: {pan}</span>}
                </div>
                <div className="border-t border-slate-300 dark:border-slate-600 pt-1 px-4 text-center">
                  Landlord Signature {mode === 'Cash' && monthlyRent > 5000 ? '(Affix ₹1 Stamp)' : ''}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </ToolPageShell>
  );
}

/* ---------------- 5. Capital Gains Tax ---------------- */
export function CapitalGainsCalculator({ tool, onNavigate, onNotify }: CalcProps) {
  const [asset, setAsset] = useState<'equity' | 'property'>('equity');
  const [holding, setHolding] = useState<'ltcg' | 'stcg'>('ltcg');
  const [buyValue, setBuyValue] = useState(5_00_000);
  const [sellValue, setSellValue] = useState(8_50_000);
  const [expenses, setExpenses] = useState(2_500);

  const grossGain = Math.max(0, sellValue - buyValue - expenses);
  const exemption = asset === 'equity' && holding === 'ltcg' ? Math.min(grossGain, 1_25_000) : 0;
  const taxableGain = Math.max(0, grossGain - exemption);
  const rate =
    asset === 'equity'
      ? holding === 'ltcg'
        ? 12.5
        : 20
      : holding === 'ltcg'
        ? 12.5
        : 30;
  const baseTax = (taxableGain * rate) / 100;
  const cess = baseTax * 0.04;
  const totalTax = baseTax + cess;
  const netProfit = Math.max(0, grossGain - totalTax);

  return (
    <ToolPageShell
      tool={tool}
      onNavigate={onNavigate}
      shareSummary={`Capital Gains (${asset.toUpperCase()} ${holding.toUpperCase()}): Gain ${formatINR(grossGain)}, Tax ${formatINR(totalTax)}, Net Profit ${formatINR(netProfit)}.`}
      onExportCsv={() => {
        exportGenericCsv(
          'calcsmart-capital-gains.csv',
          ['Metric', 'Amount (INR)'],
          [
            ['Purchase Value', buyValue],
            ['Sale Value', sellValue],
            ['Transfer Expenses', expenses],
            ['Gross Capital Gain', grossGain],
            ['Exemption', exemption],
            ['Taxable Gain', taxableGain],
            ['Tax Rate (%)', rate],
            ['Total Tax (incl. 4% Cess)', totalTax],
            ['Net Post-Tax Profit', netProfit],
          ]
        );
        onNotify('Exported capital gains CSV');
      }}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-4">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 dark:bg-[#0E141F] p-1">
            {([['equity', 'Equity / MF'], ['property', 'Real Estate']] as const).map(([v, l]) => (
              <button key={v} type="button" onClick={() => setAsset(v)} className={`h-8 rounded-md text-xs font-medium ${asset === v ? 'bg-white dark:bg-[#1E2738] shadow-xs text-slate-900 dark:text-slate-100' : 'text-slate-600 dark:text-slate-400'}`}>
                {l}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 dark:bg-[#0E141F] p-1">
            {([['ltcg', 'Long-Term (LTCG)'], ['stcg', 'Short-Term (STCG)']] as const).map(([v, l]) => (
              <button key={v} type="button" onClick={() => setHolding(v)} className={`h-8 rounded-md text-xs font-medium ${holding === v ? 'bg-white dark:bg-[#1E2738] shadow-xs text-slate-900 dark:text-slate-100' : 'text-slate-600 dark:text-slate-400'}`}>
                {l}
              </button>
            ))}
          </div>
          <NumericField label="Purchase Value" value={buyValue} onChange={setBuyValue} prefix="₹" step={10000} />
          <NumericField label="Sale Value" value={sellValue} onChange={setSellValue} prefix="₹" step={10000} />
          <NumericField label="Brokerage / Transfer Expenses" value={expenses} onChange={setExpenses} prefix="₹" step={500} />
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-slate-500">Tax Payable ({rate}% + cess)</p>
              <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-amber-700 dark:text-amber-400">{formatINR(totalTax)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Gross Gain</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums">{formatINR(grossGain)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Net Profit</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">{formatINR(netProfit)}</p>
            </div>
          </div>

          <DonutChart
            centerLabel="Net Profit"
            centerValue={formatINRCompact(netProfit)}
            segments={[
              { label: 'Post-Tax Profit', value: netProfit, color: '#059669' },
              { label: 'Capital Gains Tax', value: totalTax, color: '#d97706' },
            ]}
          />
        </div>
      </div>
    </ToolPageShell>
  );
}
