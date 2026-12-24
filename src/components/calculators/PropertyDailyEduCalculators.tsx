import { useMemo, useState } from 'react';
import type { ToolDefinition } from '../../data/catalog';
import {
  ELECTRICITY_BOARDS,
  LAND_UNITS,
  STAMP_DUTY_STATES,
  calculateElectricityBill,
} from '../../utils/indiaCalcs';
import {
  describeLakhsCrores,
  exportGenericCsv,
  formatINNumber,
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

/* ---------------- 1. Stamp Duty & Registration ---------------- */
export function StampDutyCalculator({ tool, onNavigate, onNotify }: CalcProps) {
  const [stateKey, setStateKey] = useState(tool.presetVariant || 'maharashtra');
  const [propertyValue, setPropertyValue] = useState(75_00_000);
  const [buyer, setBuyer] = useState<'male' | 'female' | 'joint'>('female');

  const st = STAMP_DUTY_STATES.find((s) => s.key === stateKey) ?? STAMP_DUTY_STATES[0];
  const dutyRate = buyer === 'female' ? st.femaleRate : buyer === 'joint' ? st.jointRate : st.maleRate;
  const stampDuty = (propertyValue * dutyRate) / 100;
  const rawReg = (propertyValue * st.regRate) / 100;
  const regFee = st.regCap ? Math.min(st.regCap, rawReg) : buyer === 'female' && st.key === 'gujarat' ? 0 : rawReg;
  const totalCost = propertyValue + stampDuty + regFee;

  return (
    <ToolPageShell
      tool={tool}
      onNavigate={onNavigate}
      shareSummary={`${st.name} Stamp Duty (${buyer}): Property ${formatINRCompact(propertyValue)} → Stamp Duty ${formatINR(stampDuty)} (${dutyRate}%) + Reg ${formatINR(regFee)}.`}
      onExportCsv={() => {
        exportGenericCsv(
          `calcsmart-stamp-duty-${st.slug}.csv`,
          ['Item', 'Rate / Rule', 'Amount (INR)'],
          [
            ['Property Value', 'Agreement Value', propertyValue],
            ['Stamp Duty', `${dutyRate}%`, stampDuty],
            ['Registration Fee', st.regCap ? `${st.regRate}% (max ₹${st.regCap})` : `${st.regRate}%`, regFee],
            ['Total Govt. Charges', '', stampDuty + regFee],
            ['All-Inclusive Property Cost', '', totalCost],
          ]
        );
        onNotify(`Exported ${st.name} stamp duty CSV`);
      }}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-slate-700 dark:text-slate-300">State</label>
            <select value={stateKey} onChange={(e) => setStateKey(e.target.value)} className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E141F] px-3 text-sm">
              {STAMP_DUTY_STATES.map((s) => (
                <option key={s.key} value={s.key}>{s.name}</option>
              ))}
            </select>
          </div>
          <NumericField label="Property / Agreement Value" value={propertyValue} onChange={setPropertyValue} prefix="₹" step={1_00_000} slider sliderMin={10_00_000} sliderMax={5_00_00_000} sliderStep={1_00_000} hint={describeLakhsCrores(propertyValue)} />
          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-slate-700 dark:text-slate-300">Buyer Ownership</label>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 dark:bg-[#0E141F] p-1">
              {(['male', 'female', 'joint'] as const).map((b) => (
                <button key={b} type="button" onClick={() => setBuyer(b)} className={`h-8 rounded-md text-xs font-medium capitalize ${buyer === b ? 'bg-white dark:bg-[#1E2738] shadow-xs text-slate-900 dark:text-slate-100' : 'text-slate-600 dark:text-slate-400'}`}>
                  {b}
                </button>
              ))}
            </div>
          </div>
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">{st.note}</p>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div><p className="text-xs text-slate-500">Total Govt. Charges</p><p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-amber-700 dark:text-amber-400">{formatINRCompact(stampDuty + regFee)}</p></div>
            <div><p className="text-xs text-slate-500">Stamp Duty ({dutyRate}%)</p><p className="mt-1 font-mono text-lg font-semibold tabular-nums">{formatINR(stampDuty)}</p></div>
            <div><p className="text-xs text-slate-500">Registration Fee</p><p className="mt-1 font-mono text-lg font-semibold tabular-nums">{formatINR(regFee)}</p></div>
          </div>
          <DonutChart centerLabel="Total Cost" centerValue={formatINRCompact(totalCost)} segments={[{ label: 'Property Value', value: propertyValue, color: '#2563eb' }, { label: 'Stamp Duty', value: stampDuty, color: '#d97706' }, { label: 'Registration', value: regFee, color: '#0d9488' }]} />
        </div>
      </div>
    </ToolPageShell>
  );
}

/* ---------------- 2. Land Area Converter ---------------- */
export function LandAreaConverter({ tool, onNavigate, onNotify }: CalcProps) {
  const defaultFrom =
    tool.presetVariant === 'cent-sqft'
      ? 'cent'
      : tool.presetVariant === 'bigha-acre'
        ? 'bigha-up'
        : tool.presetVariant === 'guntha-sqft'
          ? 'guntha'
          : 'cent';
  const defaultTo = tool.presetVariant === 'bigha-acre' ? 'acre' : 'sqft';

  const [value, setValue] = useState(5);
  const [fromId, setFromId] = useState(defaultFrom);
  const [toId, setToId] = useState(defaultTo);

  const fromUnit = LAND_UNITS.find((u) => u.id === fromId) ?? LAND_UNITS[0];
  const toUnit = LAND_UNITS.find((u) => u.id === toId) ?? LAND_UNITS[0];
  const baseSqft = value * fromUnit.sqft;
  const converted = baseSqft / toUnit.sqft;

  return (
    <ToolPageShell
      tool={tool}
      onNavigate={onNavigate}
      shareSummary={`${value} ${fromUnit.label} = ${formatINNumber(converted, 4)} ${toUnit.label} (${formatINNumber(baseSqft, 2)} sq.ft).`}
      onExportCsv={() => {
        exportGenericCsv(
          'calcsmart-land-conversions.csv',
          ['Unit', 'Region', 'Equivalent Value'],
          LAND_UNITS.map((u) => [u.label, u.region, baseSqft / u.sqft])
        );
        onNotify('Exported all land unit conversions CSV');
      }}
    >
      <div className="space-y-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 grid grid-cols-1 gap-4 md:grid-cols-3 items-end">
          <NumericField label="Enter Area" value={value} onChange={(v) => setValue(Math.max(0, v))} step={0.5} />
          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-slate-700 dark:text-slate-300">From Unit</label>
            <select value={fromId} onChange={(e) => setFromId(e.target.value)} className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E141F] px-3 text-sm">
              {LAND_UNITS.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-slate-700 dark:text-slate-300">To Unit</label>
            <select value={toId} onChange={(e) => setToId(e.target.value)} className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E141F] px-3 text-sm">
              {LAND_UNITS.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-6 text-center space-y-1">
          <p className="text-xs text-slate-500">{value} {fromUnit.label} equals</p>
          <p className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums text-blue-700 dark:text-blue-400">
            {formatINNumber(converted, 4)} <span className="text-lg font-sans font-medium text-slate-600 dark:text-slate-300">{toUnit.label}</span>
          </p>
          <p className="text-xs font-mono text-slate-500">1 {fromUnit.label} = {formatINNumber(fromUnit.sqft / toUnit.sqft, 4)} {toUnit.label}</p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] overflow-hidden">
          <div className="border-b border-slate-200 dark:border-slate-800 px-5 py-3 text-sm font-semibold">
            Instant Regional Equivalence Table
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 divide-slate-100 dark:divide-slate-800">
            {LAND_UNITS.map((u) => (
              <div key={u.id} className="flex items-center justify-between gap-2 px-5 py-3 border-b border-slate-100 dark:border-slate-800/80 text-xs">
                <div>
                  <div className="font-medium text-slate-800 dark:text-slate-200">{u.label}</div>
                  <div className="text-[11px] text-slate-400">{u.region}</div>
                </div>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatINNumber(baseSqft / u.sqft, 4)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ToolPageShell>
  );
}

/* ---------------- 3. Gold Jewellery Price & GST Bill Checker ---------------- */
export function GoldJewelleryCalculator({ tool, onNavigate, onNotify, onSaveSnapshot }: CalcProps) {
  const [rate24K, setRate24K] = useState(8600);
  const [purity, setPurity] = useState<'24K' | '22K' | '18K'>('22K');
  const [grams, setGrams] = useState(10);
  const [makingMode, setMakingMode] = useState<'percent' | 'pergram'>('percent');
  const [makingValue, setMakingValue] = useState(14);
  const [stoneCost, setStoneCost] = useState(0);

  const purityFactor = purity === '24K' ? 1 : purity === '22K' ? 22 / 24 : 18 / 24;
  const effectiveRate = rate24K * purityFactor;
  const goldValue = effectiveRate * grams;
  const makingCharge = makingMode === 'percent' ? (goldValue * makingValue) / 100 : grams * makingValue;
  const subtotal = goldValue + makingCharge + stoneCost;
  const gst = subtotal * 0.03;
  const finalBill = subtotal + gst;

  return (
    <ToolPageShell
      tool={tool}
      onNavigate={onNavigate}
      shareSummary={`${grams}g ${purity} Gold Bill: Gold ${formatINR(goldValue)} + Making ${formatINR(makingCharge)} + 3% GST ${formatINR(gst)} = Final Bill ${formatINR(finalBill)}.`}
      onSaveHistory={
        onSaveSnapshot
          ? () => onSaveSnapshot(`Gold Bill · ${grams}g ${purity}`, 'Final Bill', formatINR(finalBill), `24K rate ₹${rate24K}/g · Making ${formatINR(makingCharge)}`)
          : undefined
      }
      onExportCsv={() => {
        exportGenericCsv(
          'calcsmart-gold-jewellery-bill.csv',
          ['Item', 'Amount (INR)'],
          [
            [`Pure Gold Value (${grams}g × ${purity})`, goldValue],
            ['Making / Wastage Charges', makingCharge],
            ['Stone / Diamond Charges', stoneCost],
            ['Taxable Subtotal', subtotal],
            ['GST (3%)', gst],
            ['Final Jewellery Bill', finalBill],
          ]
        );
        onNotify('Exported Gold GST invoice CSV');
      }}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-4">
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 dark:bg-[#0E141F] p-1">
            {(['24K', '22K', '18K'] as const).map((p) => (
              <button key={p} type="button" onClick={() => setPurity(p)} className={`h-8 rounded-md text-xs font-medium ${purity === p ? 'bg-white dark:bg-[#1E2738] shadow-xs text-slate-900 dark:text-slate-100' : 'text-slate-600 dark:text-slate-400'}`}>
                {p}
              </button>
            ))}
          </div>
          <NumericField label="24K Gold Rate (per gram)" value={rate24K} onChange={setRate24K} prefix="₹" step={50} hint={`Effective ${purity} rate: ${formatINR(effectiveRate, 0)} / g`} />
          <NumericField label="Net Weight (grams)" value={grams} onChange={setGrams} suffix="g" step={0.5} slider sliderMin={0.5} sliderMax={100} sliderStep={0.5} />
          <NumericField
            label="Making / Wastage Charges"
            value={makingValue}
            onChange={setMakingValue}
            prefix={makingMode === 'pergram' ? '₹' : undefined}
            suffix={makingMode === 'percent' ? '%' : '/g'}
            rightElement={
              <div className="inline-flex rounded-md bg-slate-100 dark:bg-[#0E141F] p-0.5 text-[11px]">
                <button type="button" onClick={() => { setMakingMode('percent'); setMakingValue(14); }} className={`px-2 py-0.5 rounded ${makingMode === 'percent' ? 'bg-white dark:bg-[#1E2738] shadow-xs' : 'text-slate-500'}`}>%</button>
                <button type="button" onClick={() => { setMakingMode('pergram'); setMakingValue(750); }} className={`px-2 py-0.5 rounded ${makingMode === 'pergram' ? 'bg-white dark:bg-[#1E2738] shadow-xs' : 'text-slate-500'}`}>₹/g</button>
              </div>
            }
          />
          <NumericField label="Stone / Diamond Charges" value={stoneCost} onChange={setStoneCost} prefix="₹" step={500} />
        </div>
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div><p className="text-xs text-slate-500">Final Bill (incl. 3% GST)</p><p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold tabular-nums">{formatINR(finalBill)}</p></div>
            <div><p className="text-xs text-slate-500">Making Charge</p><p className="mt-1 font-mono text-lg font-semibold tabular-nums">{formatINR(makingCharge)}</p></div>
            <div><p className="text-xs text-slate-500">3% GST</p><p className="mt-1 font-mono text-lg font-semibold tabular-nums text-amber-700 dark:text-amber-400">{formatINR(gst)}</p></div>
          </div>
          <DonutChart centerLabel="Final Bill" centerValue={formatINRCompact(finalBill)} segments={[{ label: 'Gold Value', value: goldValue, color: '#d97706' }, { label: 'Making Charges', value: makingCharge, color: '#2563eb' }, { label: 'Stones', value: stoneCost, color: '#64748b' }, { label: '3% GST', value: gst, color: '#0d9488' }]} />
        </div>
      </div>
    </ToolPageShell>
  );
}

/* ---------------- 4. GST Calculator ---------------- */
export function GSTCalculator({ tool, onNavigate }: CalcProps) {
  const [amount, setAmount] = useState(10000);
  const [rate, setRate] = useState(18);
  const [mode, setMode] = useState<'exclusive' | 'inclusive'>('exclusive');

  const base = mode === 'exclusive' ? amount : amount / (1 + rate / 100);
  const gst = mode === 'exclusive' ? (amount * rate) / 100 : amount - base;
  const total = mode === 'exclusive' ? amount + gst : amount;

  return (
    <ToolPageShell tool={tool} onNavigate={onNavigate} shareSummary={`GST (${rate}% ${mode}): Base ${formatINR(base, 2)}, GST ${formatINR(gst, 2)} (CGST ${formatINR(gst / 2, 2)} + SGST ${formatINR(gst / 2, 2)}), Total ${formatINR(total, 2)}.`}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-4">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 dark:bg-[#0E141F] p-1">
            {(['exclusive', 'inclusive'] as const).map((m) => (
              <button key={m} type="button" onClick={() => setMode(m)} className={`h-8 rounded-md text-xs font-medium capitalize ${mode === m ? 'bg-white dark:bg-[#1E2738] shadow-xs text-slate-900 dark:text-slate-100' : 'text-slate-600 dark:text-slate-400'}`}>
                GST {m}
              </button>
            ))}
          </div>
          <NumericField label="Amount" value={amount} onChange={setAmount} prefix="₹" step={500} />
          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-slate-700 dark:text-slate-300">GST Slab</label>
            <div className="grid grid-cols-4 gap-1.5">
              {[5, 12, 18, 28].map((r) => (
                <button key={r} type="button" onClick={() => setRate(r)} className={`h-9 rounded-lg border text-xs font-mono font-semibold ${rate === r ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400' : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'}`}>
                  {r}%
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div><p className="text-xs text-slate-500">Total Amount</p><p className="mt-1 font-mono text-2xl font-semibold tabular-nums">{formatINR(total, 2)}</p></div>
            <div><p className="text-xs text-slate-500">Net Base</p><p className="mt-1 font-mono text-lg font-semibold tabular-nums">{formatINR(base, 2)}</p></div>
            <div><p className="text-xs text-slate-500">CGST ({rate / 2}%)</p><p className="mt-1 font-mono text-lg font-semibold tabular-nums">{formatINR(gst / 2, 2)}</p></div>
            <div><p className="text-xs text-slate-500">SGST ({rate / 2}%)</p><p className="mt-1 font-mono text-lg font-semibold tabular-nums">{formatINR(gst / 2, 2)}</p></div>
          </div>
          <DonutChart centerLabel="Gross Bill" centerValue={formatINR(total)} segments={[{ label: 'Base Price', value: base, color: '#2563eb' }, { label: 'CGST', value: gst / 2, color: '#0d9488' }, { label: 'SGST', value: gst / 2, color: '#d97706' }]} />
        </div>
      </div>
    </ToolPageShell>
  );
}

/* ---------------- 5. EV vs. Petrol ---------------- */
export function EVvsPetrolCalculator({ tool, onNavigate }: CalcProps) {
  const [evPrice, setEvPrice] = useState(15_50_000);
  const [petrolPrice, setPetrolPrice] = useState(12_00_000);
  const [kmPerYear, setKmPerYear] = useState(15000);
  const [years, setYears] = useState(7);
  const [petrolRate, setPetrolRate] = useState(103);
  const [mileage, setMileage] = useState(16);
  const [elecRate, setElecRate] = useState(8);
  const [evEff, setEvEff] = useState(7.5);

  const petrolPerKm = petrolRate / Math.max(1, mileage);
  const evPerKm = elecRate / Math.max(0.5, evEff);
  const evMaintYr = 4000;
  const petrolMaintYr = 12000;
  const evTotal = evPrice + (evPerKm * kmPerYear + evMaintYr) * years;
  const petrolTotal = petrolPrice + (petrolPerKm * kmPerYear + petrolMaintYr) * years;
  const savings = petrolTotal - evTotal;
  const annualFuelSavings = (petrolPerKm - evPerKm) * kmPerYear + (petrolMaintYr - evMaintYr);
  const breakEvenYears = annualFuelSavings > 0 ? Math.max(0, evPrice - petrolPrice) / annualFuelSavings : Infinity;

  return (
    <ToolPageShell tool={tool} onNavigate={onNavigate} shareSummary={`EV vs Petrol (${years} yrs, ${kmPerYear} km/yr): EV ₹${evPerKm.toFixed(2)}/km vs Petrol ₹${petrolPerKm.toFixed(2)}/km. ${savings >= 0 ? `EV saves ${formatINRCompact(savings)}` : `Petrol cheaper by ${formatINRCompact(-savings)}`}.`}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <NumericField label="EV On-Road Price" value={evPrice} onChange={setEvPrice} prefix="₹" step={50000} />
            <NumericField label="Petrol On-Road" value={petrolPrice} onChange={setPetrolPrice} prefix="₹" step={50000} />
          </div>
          <NumericField label="Annual Driving (km)" value={kmPerYear} onChange={setKmPerYear} suffix="km" step={1000} slider sliderMin={3000} sliderMax={40000} sliderStep={1000} />
          <NumericField label="Ownership Horizon" value={years} onChange={setYears} suffix="yr" slider sliderMin={3} sliderMax={12} sliderStep={1} />
          <div className="grid grid-cols-2 gap-3">
            <NumericField label="Petrol ₹/L" value={petrolRate} onChange={setPetrolRate} prefix="₹" />
            <NumericField label="Mileage km/L" value={mileage} onChange={setMileage} suffix="km/L" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumericField label="Electricity ₹/kWh" value={elecRate} onChange={setElecRate} prefix="₹" />
            <NumericField label="EV Eff. km/kWh" value={evEff} onChange={setEvEff} suffix="km" step={0.5} />
          </div>
        </div>
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-5">
          <div>
            <p className="text-xs text-slate-500">{savings >= 0 ? 'Estimated EV Total Savings' : 'Petrol Cost Advantage'} over {years} Years</p>
            <p className={`mt-1 font-mono text-3xl font-semibold tabular-nums ${savings >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
              {formatINRCompact(Math.abs(savings))}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Break-even in {Number.isFinite(breakEvenYears) ? `${breakEvenYears.toFixed(1)} years` : '—'} · EV ₹{evPerKm.toFixed(2)}/km vs Petrol ₹{petrolPerKm.toFixed(2)}/km
            </p>
          </div>
          <DonutChart centerLabel="EV Total" centerValue={formatINRCompact(evTotal)} segments={[{ label: 'EV Total Cost', value: evTotal, color: '#059669' }, { label: 'Petrol Total Cost', value: petrolTotal, color: '#d97706' }]} />
        </div>
      </div>
    </ToolPageShell>
  );
}

/* ---------------- 6. Electricity Bill (TNEB / BESCOM / MSEDCL / BSES) ---------------- */
export function ElectricityBillCalculator({ tool, onNavigate, onNotify }: CalcProps) {
  const [boardId, setBoardId] = useState(tool.presetVariant || 'tneb');
  const [units, setUnits] = useState(450);

  const board = ELECTRICITY_BOARDS.find((b) => b.id === boardId) ?? ELECTRICITY_BOARDS[0];
  const res = useMemo(() => calculateElectricityBill(board, units), [board, units]);

  return (
    <ToolPageShell
      tool={tool}
      onNavigate={onNavigate}
      shareSummary={`${board.name} Bill for ${units} units (${board.billingCycle}): Estimated ${formatINR(res.total, 2)}.`}
      onExportCsv={() => {
        exportGenericCsv(
          `calcsmart-${board.id}-electricity-bill.csv`,
          ['Slab Range (Units)', 'Units Used', 'Rate (INR/unit)', 'Amount (INR)'],
          res.breakdown.map((b) => [b.range, b.units, b.rate, b.amount])
        );
        onNotify(`Exported ${board.name} bill slab CSV`);
      }}
      breakdownTitle="Slab-wise Tariff Breakdown"
      breakdown={
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0E141F]/60 text-slate-500">
                <th className="py-2 pl-5 pr-3">Slab Range</th>
                <th className="py-2 px-3 text-right">Units</th>
                <th className="py-2 px-3 text-right">Rate</th>
                <th className="py-2 pl-3 pr-5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono tabular-nums">
              {res.breakdown.map((b) => (
                <tr key={b.range}>
                  <td className="py-2 pl-5 pr-3 font-sans">{b.range} units</td>
                  <td className="py-2 px-3 text-right">{b.units}</td>
                  <td className="py-2 px-3 text-right">₹{b.rate.toFixed(2)}</td>
                  <td className="py-2 pl-3 pr-5 text-right font-medium">{formatINR(b.amount, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-slate-700 dark:text-slate-300">Electricity Board</label>
            <select value={boardId} onChange={(e) => setBoardId(e.target.value)} className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E141F] px-3 text-sm">
              {ELECTRICITY_BOARDS.map((b) => <option key={b.id} value={b.id}>{b.name} — {b.state}</option>)}
            </select>
          </div>
          <NumericField label={`Units Consumed (${board.billingCycle})`} value={units} onChange={(v) => setUnits(Math.max(0, v))} suffix="kWh" step={10} slider sliderMin={0} sliderMax={1500} sliderStep={10} />
          <p className="text-xs text-slate-500 dark:text-slate-400">{board.note}</p>
        </div>
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div><p className="text-xs text-slate-500">Estimated Bill</p><p className="mt-1 font-mono text-3xl font-semibold tabular-nums">{formatINR(res.total)}</p></div>
            <div><p className="text-xs text-slate-500">Energy Charges</p><p className="mt-1 font-mono text-lg font-semibold tabular-nums">{formatINR(res.energyCharge)}</p></div>
            <div><p className="text-xs text-slate-500">Avg. Rate / Unit</p><p className="mt-1 font-mono text-lg font-semibold tabular-nums">₹{res.avgPerUnit.toFixed(2)}</p></div>
          </div>
          <p className="text-xs text-slate-500">Fixed charge: {formatINR(res.fixedCharge)} · Billing cycle: {board.billingCycle}</p>
        </div>
      </div>
    </ToolPageShell>
  );
}

/* ---------------- 7. CGPA to Percentage ---------------- */
export function CGPACalculator({ tool, onNavigate }: CalcProps) {
  const initialBoard = tool.presetVariant || 'cbse';
  const [board, setBoard] = useState(initialBoard);
  const [cgpa, setCgpa] = useState(8.4);

  const percent =
    board === 'cbse'
      ? cgpa * 9.5
      : board === 'anna'
        ? cgpa * 10
        : board === 'vtu'
          ? Math.max(0, (cgpa - 0.75) * 10)
          : cgpa * 9.5;

  const label =
    board === 'cbse' ? 'CBSE (CGPA × 9.5)' : board === 'anna' ? 'Anna University (CGPA × 10)' : board === 'vtu' ? 'VTU CBCS ((CGPA − 0.75) × 10)' : 'Mumbai / Standard (× 9.5)';

  return (
    <ToolPageShell tool={tool} onNavigate={onNavigate} shareSummary={`CGPA ${cgpa} (${label}) = ${percent.toFixed(2)}%.`}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-slate-700 dark:text-slate-300">Board / University</label>
            <select value={board} onChange={(e) => setBoard(e.target.value)} className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E141F] px-3 text-sm">
              <option value="cbse">CBSE (CGPA × 9.5)</option>
              <option value="anna">Anna University (CGPA × 10)</option>
              <option value="vtu">VTU CBCS ((CGPA − 0.75) × 10)</option>
              <option value="other">Standard 10-Point (CGPA × 9.5)</option>
            </select>
          </div>
          <NumericField label="Your CGPA (0 – 10)" value={cgpa} onChange={(v) => setCgpa(Math.max(0, Math.min(10, v)))} step={0.1} slider sliderMin={0} sliderMax={10} sliderStep={0.05} />
        </div>
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-6 text-center space-y-2">
          <p className="text-xs text-slate-500">{label}</p>
          <p className="font-mono text-5xl font-semibold tabular-nums text-blue-700 dark:text-blue-400">{Math.min(100, percent).toFixed(2)}%</p>
          <p className="text-xs text-slate-500">
            {percent >= 75 ? 'First Class with Distinction' : percent >= 60 ? 'First Class' : percent >= 50 ? 'Second Class' : 'Pass'}
          </p>
        </div>
      </div>
    </ToolPageShell>
  );
}

/* ---------------- 8. Attendance Margin ---------------- */
export function AttendanceCalculator({ tool, onNavigate }: CalcProps) {
  const [attended, setAttended] = useState(42);
  const [conducted, setConducted] = useState(50);
  const [target, setTarget] = useState(75);

  const safeConducted = Math.max(1, conducted);
  const currentPct = (attended / safeConducted) * 100;
  const t = Math.max(0.01, Math.min(0.99, target / 100));
  const canSkip = currentPct >= target ? Math.floor(attended / t - safeConducted) : 0;
  const mustAttend = currentPct < target ? Math.ceil((t * safeConducted - attended) / (1 - t)) : 0;

  return (
    <ToolPageShell tool={tool} onNavigate={onNavigate} shareSummary={`Attendance: ${attended}/${conducted} (${currentPct.toFixed(1)}%). ${canSkip > 0 ? `You can safely miss ${canSkip} classes.` : `Attend next ${mustAttend} classes to hit ${target}%.`}`}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-4">
          <NumericField label="Classes Attended" value={attended} onChange={(v) => setAttended(Math.max(0, Math.min(conducted, Math.round(v))))} />
          <NumericField label="Total Classes Conducted" value={conducted} onChange={(v) => setConducted(Math.max(1, Math.round(v)))} />
          <NumericField label="Required Target (%)" value={target} onChange={(v) => setTarget(Math.max(50, Math.min(95, v)))} suffix="%" slider sliderMin={50} sliderMax={95} sliderStep={5} />
        </div>
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-6 space-y-4 text-center">
          <p className="text-xs text-slate-500">Current Attendance</p>
          <p className={`font-mono text-5xl font-semibold tabular-nums ${currentPct >= target ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {currentPct.toFixed(1)}%
          </p>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            {currentPct >= target
              ? `You can safely miss ${canSkip} upcoming ${canSkip === 1 ? 'class' : 'classes'} and stay above ${target}%.`
              : `Attend the next ${mustAttend} consecutive ${mustAttend === 1 ? 'class' : 'classes'} to reach ${target}%.`}
          </p>
        </div>
      </div>
    </ToolPageShell>
  );
}

/* ---------------- 9. Age & Date Difference ---------------- */
export function AgeDateDiffCalculator({ tool, onNavigate }: CalcProps) {
  const [fromDate, setFromDate] = useState('1998-05-15');
  const [toDate, setToDate] = useState(new Date().toISOString().slice(0, 10));

  const diff = useMemo(() => {
    const d1 = new Date(fromDate);
    const d2 = new Date(toDate);
    if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return null;
    const start = d1 <= d2 ? d1 : d2;
    const end = d1 <= d2 ? d2 : d1;
    let years = end.getFullYear() - start.getFullYear();
    let months = end.getMonth() - start.getMonth();
    let days = end.getDate() - start.getDate();
    if (days < 0) {
      months--;
      const prevMonth = new Date(end.getFullYear(), end.getMonth(), 0);
      days += prevMonth.getDate();
    }
    if (months < 0) {
      years--;
      months += 12;
    }
    const totalDays = Math.floor((end.getTime() - start.getTime()) / 86_400_000);
    return { years, months, days, totalDays, weeks: Math.floor(totalDays / 7) };
  }, [fromDate, toDate]);

  return (
    <ToolPageShell tool={tool} onNavigate={onNavigate} shareSummary={diff ? `Exact difference: ${diff.years} years, ${diff.months} months, ${diff.days} days (${diff.totalDays.toLocaleString()} total days).` : 'Age & Date Difference'}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-slate-700 dark:text-slate-300">Start Date / Birth Date</label>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E141F] px-3 text-sm font-mono" />
          </div>
          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-slate-700 dark:text-slate-300">End Date / As of</label>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E141F] px-3 text-sm font-mono" />
          </div>
        </div>
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-6 grid grid-cols-3 gap-4 text-center">
          <div><p className="text-xs text-slate-500">Years</p><p className="mt-1 font-mono text-4xl font-semibold tabular-nums text-blue-700 dark:text-blue-400">{diff?.years ?? 0}</p></div>
          <div><p className="text-xs text-slate-500">Months</p><p className="mt-1 font-mono text-4xl font-semibold tabular-nums">{diff?.months ?? 0}</p></div>
          <div><p className="text-xs text-slate-500">Days</p><p className="mt-1 font-mono text-4xl font-semibold tabular-nums">{diff?.days ?? 0}</p></div>
          <div className="col-span-3 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 font-mono">
            {diff?.totalDays.toLocaleString('en-IN')} total days · {diff?.weeks.toLocaleString('en-IN')} weeks
          </div>
        </div>
      </div>
    </ToolPageShell>
  );
}

/* ---------------- 10. Wedding Budget Planner ---------------- */
export function WeddingBudgetCalculator({ tool, onNavigate, onNotify }: CalcProps) {
  const [totalBudget, setTotalBudget] = useState(25_00_000);
  const [venue, setVenue] = useState(25);
  const [catering, setCatering] = useState(28);
  const [gold, setGold] = useState(22);
  const [decorPhoto, setDecorPhoto] = useState(15);

  const allocatedPct = venue + catering + gold + decorPhoto;
  const bufferPct = Math.max(0, 100 - allocatedPct);

  return (
    <ToolPageShell
      tool={tool}
      onNavigate={onNavigate}
      shareSummary={`Indian Wedding Budget ${formatINRCompact(totalBudget)}: Catering ${formatINRCompact((totalBudget * catering) / 100)}, Venue ${formatINRCompact((totalBudget * venue) / 100)}, Gold ${formatINRCompact((totalBudget * gold) / 100)}.`}
      onExportCsv={() => {
        exportGenericCsv(
          'calcsmart-wedding-budget.csv',
          ['Category', 'Share (%)', 'Allocated Amount (INR)'],
          [
            ['Venue & Stay', venue, (totalBudget * venue) / 100],
            ['Catering & Sweets', catering, (totalBudget * catering) / 100],
            ['Gold & Attire', gold, (totalBudget * gold) / 100],
            ['Decor, Music & Photography', decorPhoto, (totalBudget * decorPhoto) / 100],
            ['Contingency Buffer', bufferPct, (totalBudget * bufferPct) / 100],
          ]
        );
        onNotify('Exported wedding budget CSV');
      }}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-4">
          <NumericField label="Total Wedding Budget" value={totalBudget} onChange={setTotalBudget} prefix="₹" step={1_00_000} slider sliderMin={5_00_000} sliderMax={1_50_00_000} sliderStep={1_00_000} hint={describeLakhsCrores(totalBudget)} />
          <NumericField label="Venue & Stay (%)" value={venue} onChange={setVenue} suffix="%" slider sliderMin={5} sliderMax={50} sliderStep={1} />
          <NumericField label="Catering & Food (%)" value={catering} onChange={setCatering} suffix="%" slider sliderMin={5} sliderMax={50} sliderStep={1} />
          <NumericField label="Gold & Jewellery (%)" value={gold} onChange={setGold} suffix="%" slider sliderMin={0} sliderMax={50} sliderStep={1} />
          <NumericField label="Decor & Photography (%)" value={decorPhoto} onChange={setDecorPhoto} suffix="%" slider sliderMin={0} sliderMax={40} sliderStep={1} />
        </div>
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500">Contingency Buffer Remaining</p>
              <p className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${allocatedPct > 100 ? 'text-rose-600' : 'text-emerald-700 dark:text-emerald-400'}`}>
                {allocatedPct > 100 ? `Over by ${allocatedPct - 100}%` : `${formatINRCompact((totalBudget * bufferPct) / 100)} (${bufferPct}%)`}
              </p>
            </div>
          </div>
          <DonutChart
            centerLabel="Total Budget"
            centerValue={formatINRCompact(totalBudget)}
            segments={[
              { label: 'Venue & Stay', value: (totalBudget * venue) / 100, color: '#2563eb' },
              { label: 'Catering', value: (totalBudget * catering) / 100, color: '#d97706' },
              { label: 'Gold & Attire', value: (totalBudget * gold) / 100, color: '#ca8a04' },
              { label: 'Decor & Photo', value: (totalBudget * decorPhoto) / 100, color: '#0d9488' },
              { label: 'Buffer', value: (totalBudget * bufferPct) / 100, color: '#64748b' },
            ]}
          />
        </div>
      </div>
    </ToolPageShell>
  );
}
