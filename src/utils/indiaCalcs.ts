// Accurate India financial, property, daily utility, and education calculation engines

export interface SlabLine {
  slab: string;
  taxable: number;
  rate: number;
  tax: number;
}

export interface IncomeTaxResult {
  grossIncome: number;
  standardDeduction: number;
  deductionsApplied: number;
  taxableIncome: number;
  baseTax: number;
  rebate87A: number;
  marginalRelief: number;
  surcharge: number;
  cess: number;
  totalTax: number;
  effectiveRate: number;
  netTakeHome: number;
  slabs: SlabLine[];
}

function calcSurcharge(taxAfterRebate: number, taxableIncome: number, regime: 'new' | 'old'): number {
  if (taxableIncome <= 50_00_000) return 0;
  if (taxableIncome <= 1_00_00_000) return taxAfterRebate * 0.1;
  if (taxableIncome <= 2_00_00_000) return taxAfterRebate * 0.15;
  if (taxableIncome <= 5_00_00_000) return taxAfterRebate * 0.25;
  return taxAfterRebate * (regime === 'new' ? 0.25 : 0.37);
}

/**
 * FY 2026-27 (AY 2027-28) New Regime slabs (Budget 2025/2026 structure):
 * 0-4L: 0%, 4-8L: 5%, 8-12L: 10%, 12-16L: 15%, 16-20L: 20%, 20-24L: 25%, >24L: 30%
 * Standard Deduction: ₹75,000 (salaried). Section 87A rebate up to ₹60,000 (tax-free up to ₹12L taxable income) with marginal relief.
 */
export function calculateIncomeTaxNew(
  grossIncome: number,
  isSalaried = true,
  npsEmployer = 0
): IncomeTaxResult {
  const standardDeduction = isSalaried ? 75_000 : 0;
  const deductionsApplied = standardDeduction + Math.max(0, npsEmployer);
  const taxableIncome = Math.max(0, grossIncome - deductionsApplied);

  const brackets: [number, number, number, string][] = [
    [0, 4_00_000, 0, 'Up to ₹4 Lakh'],
    [4_00_000, 8_00_000, 5, '₹4L – ₹8L'],
    [8_00_000, 12_00_000, 10, '₹8L – ₹12L'],
    [12_00_000, 16_00_000, 15, '₹12L – ₹16L'],
    [16_00_000, 20_00_000, 20, '₹16L – ₹20L'],
    [20_00_000, 24_00_000, 25, '₹20L – ₹24L'],
    [24_00_000, Infinity, 30, 'Above ₹24 Lakh'],
  ];

  let baseTax = 0;
  const slabs: SlabLine[] = brackets.map(([lo, hi, rate, label]) => {
    const taxable = Math.max(0, Math.min(taxableIncome, hi) - lo);
    const tax = (taxable * rate) / 100;
    baseTax += tax;
    return { slab: label, taxable, rate, tax };
  });

  // Section 87A rebate + marginal relief just above ₹12L
  let rebate87A = 0;
  let marginalRelief = 0;
  if (taxableIncome <= 12_00_000) {
    rebate87A = Math.min(60_000, baseTax);
  } else {
    const excessOver12L = taxableIncome - 12_00_000;
    if (baseTax > excessOver12L) {
      marginalRelief = baseTax - excessOver12L;
    }
  }

  const taxAfterRelief = Math.max(0, baseTax - rebate87A - marginalRelief);
  const surcharge = calcSurcharge(taxAfterRelief, taxableIncome, 'new');
  const cess = (taxAfterRelief + surcharge) * 0.04;
  const totalTax = taxAfterRelief + surcharge + cess;

  return {
    grossIncome,
    standardDeduction,
    deductionsApplied,
    taxableIncome,
    baseTax,
    rebate87A,
    marginalRelief,
    surcharge,
    cess,
    totalTax,
    effectiveRate: grossIncome > 0 ? (totalTax / grossIncome) * 100 : 0,
    netTakeHome: Math.max(0, grossIncome - totalTax),
    slabs,
  };
}

/**
 * Old Regime slabs (for age < 60, 60-80, 80+):
 * Standard deduction ₹50,000 (salaried) + 80C/80D/HRA/24b etc.
 */
export function calculateIncomeTaxOld(
  grossIncome: number,
  deductions80C80D = 0,
  hraAndOther = 0,
  isSalaried = true,
  ageGroup: 'below60' | 'senior' | 'super' = 'below60'
): IncomeTaxResult {
  const standardDeduction = isSalaried ? 50_000 : 0;
  const deductionsApplied = standardDeduction + Math.max(0, deductions80C80D) + Math.max(0, hraAndOther);
  const taxableIncome = Math.max(0, grossIncome - deductionsApplied);

  const basicExempt = ageGroup === 'super' ? 5_00_000 : ageGroup === 'senior' ? 3_00_000 : 2_50_000;
  const brackets: [number, number, number, string][] =
    ageGroup === 'super'
      ? [
          [0, 5_00_000, 0, 'Up to ₹5 Lakh'],
          [5_00_000, 10_00_000, 20, '₹5L – ₹10L'],
          [10_00_000, Infinity, 30, 'Above ₹10 Lakh'],
        ]
      : [
          [0, basicExempt, 0, `Up to ₹${(basicExempt / 1_00_000).toFixed(1)}L`],
          [basicExempt, 5_00_000, 5, `₹${(basicExempt / 1_00_000).toFixed(1)}L – ₹5L`],
          [5_00_000, 10_00_000, 20, '₹5L – ₹10L'],
          [10_00_000, Infinity, 30, 'Above ₹10 Lakh'],
        ];

  let baseTax = 0;
  const slabs: SlabLine[] = brackets.map(([lo, hi, rate, label]) => {
    const taxable = Math.max(0, Math.min(taxableIncome, hi) - lo);
    const tax = (taxable * rate) / 100;
    baseTax += tax;
    return { slab: label, taxable, rate, tax };
  });

  const rebate87A = taxableIncome <= 5_00_000 ? Math.min(12_500, baseTax) : 0;
  const taxAfterRebate = Math.max(0, baseTax - rebate87A);
  const surcharge = calcSurcharge(taxAfterRebate, taxableIncome, 'old');
  const cess = (taxAfterRebate + surcharge) * 0.04;
  const totalTax = taxAfterRebate + surcharge + cess;

  return {
    grossIncome,
    standardDeduction,
    deductionsApplied,
    taxableIncome,
    baseTax,
    rebate87A,
    marginalRelief: 0,
    surcharge,
    cess,
    totalTax,
    effectiveRate: grossIncome > 0 ? (totalTax / grossIncome) * 100 : 0,
    netTakeHome: Math.max(0, grossIncome - totalTax),
    slabs,
  };
}

export function calculateHRA(
  basicYearly: number,
  daYearly: number,
  hraReceivedYearly: number,
  rentPaidYearly: number,
  isMetro: boolean
) {
  const salary = basicYearly + daYearly;
  const rule1 = hraReceivedYearly;
  const rule2 = Math.max(0, rentPaidYearly - 0.1 * salary);
  const rule3 = (isMetro ? 0.5 : 0.4) * salary;
  const exempt = Math.max(0, Math.min(rule1, rule2, rule3));
  const taxable = Math.max(0, hraReceivedYearly - exempt);
  return { rule1, rule2, rule3, exempt, taxable };
}

export function calculateEMI(principal: number, annualRate: number, months: number) {
  const safeP = Math.max(0, principal);
  const safeM = Math.max(1, Math.round(months));
  const r = Math.max(0, annualRate) / 12 / 100;
  const emi = r === 0 ? safeP / safeM : (safeP * r * Math.pow(1 + r, safeM)) / (Math.pow(1 + r, safeM) - 1);
  const totalPayment = emi * safeM;
  const totalInterest = Math.max(0, totalPayment - safeP);

  const yearly: { year: number; principal: number; interest: number; balance: number }[] = [];
  let bal = safeP;
  for (let y = 1; y <= Math.ceil(safeM / 12); y++) {
    let yp = 0;
    let yi = 0;
    for (let m = 1; m <= 12 && bal > 0.01; m++) {
      const interest = bal * r;
      const prin = Math.min(bal, emi - interest);
      bal = Math.max(0, bal - prin);
      yp += prin;
      yi += interest;
    }
    yearly.push({ year: y, principal: yp, interest: yi, balance: bal });
  }
  return { emi, totalInterest, totalPayment, yearly };
}

export function calculatePrepayment(
  principal: number,
  annualRate: number,
  years: number,
  extraMonthly: number,
  lumpSumOnce = 0
) {
  const totalMonths = Math.max(1, Math.round(years * 12));
  const r = Math.max(0, annualRate) / 12 / 100;
  const base = calculateEMI(principal, annualRate, totalMonths);
  const emi = base.emi;

  let bal = Math.max(0, principal - lumpSumOnce);
  let totalInterest = 0;
  let months = 0;
  const yearly: { year: number; principal: number; interest: number; balance: number }[] = [];

  for (let y = 1; y <= years && bal > 0.01; y++) {
    let yp = 0;
    let yi = 0;
    for (let m = 1; m <= 12 && bal > 0.01; m++) {
      months++;
      const interest = bal * r;
      const prin = Math.min(bal, emi - interest + extraMonthly);
      bal = Math.max(0, bal - prin);
      totalInterest += interest;
      yp += prin;
      yi += interest;
    }
    yearly.push({ year: y, principal: yp, interest: yi, balance: bal });
  }

  return {
    emi,
    baselineMonths: totalMonths,
    newMonths: months,
    monthsSaved: Math.max(0, totalMonths - months),
    baselineInterest: base.totalInterest,
    newInterest: totalInterest,
    interestSaved: Math.max(0, base.totalInterest - totalInterest),
    yearly,
  };
}

export function calculateSIP(monthlyInvestment: number, annualReturn: number, years: number, stepUpPercent = 0) {
  const r = Math.max(0, annualReturn) / 12 / 100;
  let balance = 0;
  let invested = 0;
  let currentSip = monthlyInvestment;
  const yearly: { year: number; invested: number; returns: number; value: number }[] = [];

  for (let y = 1; y <= years; y++) {
    for (let m = 1; m <= 12; m++) {
      invested += currentSip;
      balance = (balance + currentSip) * (1 + r);
    }
    yearly.push({
      year: y,
      invested,
      returns: Math.max(0, balance - invested),
      value: balance,
    });
    currentSip = currentSip * (1 + stepUpPercent / 100);
  }

  return {
    invested,
    returns: Math.max(0, balance - invested),
    futureValue: balance,
    yearly,
  };
}

export function calculateFD(principal: number, rate: number, years: number, compoundsPerYear = 4) {
  const r = Math.max(0, rate) / 100;
  const maturity = principal * Math.pow(1 + r / compoundsPerYear, compoundsPerYear * years);
  const yearly = Array.from({ length: Math.max(1, Math.ceil(years)) }, (_, i) => {
    const y = i + 1;
    const val = principal * Math.pow(1 + r / compoundsPerYear, compoundsPerYear * Math.min(y, years));
    return { year: y, principal, interest: Math.max(0, val - principal), value: val };
  });
  return { invested: principal, interest: Math.max(0, maturity - principal), maturity, yearly };
}

export function calculateRD(monthly: number, rate: number, years: number) {
  const months = Math.max(1, Math.round(years * 12));
  const r = Math.max(0, rate) / 100 / 4; // quarterly compounding standard in Indian banks
  let maturity = 0;
  for (let k = 1; k <= months; k++) {
    const remainingQuarters = (months - k + 1) / 3;
    maturity += monthly * Math.pow(1 + r, remainingQuarters);
  }
  const invested = monthly * months;
  return { invested, interest: Math.max(0, maturity - invested), maturity };
}

export function calculateSWP(corpus: number, monthlyWithdrawal: number, annualReturn: number, years: number) {
  const r = Math.max(0, annualReturn) / 12 / 100;
  let bal = corpus;
  let totalWithdrawn = 0;
  let monthsLasted = 0;
  const yearly: { year: number; withdrawn: number; balance: number }[] = [];

  for (let y = 1; y <= years; y++) {
    for (let m = 1; m <= 12; m++) {
      if (bal <= 0) break;
      bal = bal * (1 + r);
      const draw = Math.min(bal, monthlyWithdrawal);
      bal -= draw;
      totalWithdrawn += draw;
      monthsLasted++;
    }
    yearly.push({ year: y, withdrawn: totalWithdrawn, balance: Math.max(0, bal) });
  }
  return { totalWithdrawn, remainingBalance: Math.max(0, bal), monthsLasted, yearly };
}

export function calculatePPF(yearlyDeposit: number, years = 15, rate = 7.1) {
  let bal = 0;
  let invested = 0;
  const r = rate / 100;
  const yearly: { year: number; invested: number; interest: number; value: number }[] = [];
  for (let y = 1; y <= years; y++) {
    invested += yearlyDeposit;
    bal = (bal + yearlyDeposit) * (1 + r);
    yearly.push({ year: y, invested, interest: Math.max(0, bal - invested), value: bal });
  }
  return { invested, interest: Math.max(0, bal - invested), maturity: bal, yearly };
}

export function calculateSSY(yearlyDeposit: number, girlAge: number, rate = 8.2) {
  // Deposit for 15 years, matures at 21 years from opening
  let bal = 0;
  let invested = 0;
  const r = rate / 100;
  const yearly: { year: number; age: number; invested: number; value: number }[] = [];
  for (let y = 1; y <= 21; y++) {
    const dep = y <= 15 ? yearlyDeposit : 0;
    invested += dep;
    bal = (bal + dep) * (1 + r);
    yearly.push({ year: y, age: girlAge + y, invested, value: bal });
  }
  return { invested, interest: Math.max(0, bal - invested), maturity: bal, maturityAge: girlAge + 21, yearly };
}

export function calculateBrokerage(
  segment: 'delivery' | 'intraday' | 'futures' | 'options',
  buyPrice: number,
  sellPrice: number,
  quantity: number
) {
  const buyTurnover = buyPrice * quantity;
  const sellTurnover = sellPrice * quantity;
  const totalTurnover = buyTurnover + sellTurnover;
  const grossPnL = sellTurnover - buyTurnover;

  let brokerage = 0;
  let stt = 0;
  let exchangeTxn = 0;
  let stampDuty = 0;

  if (segment === 'delivery') {
    brokerage = 0;
    stt = totalTurnover * 0.001;
    exchangeTxn = totalTurnover * 0.0000307;
    stampDuty = buyTurnover * 0.00015;
  } else if (segment === 'intraday') {
    brokerage = Math.min(20, buyTurnover * 0.0003) + Math.min(20, sellTurnover * 0.0003);
    stt = sellTurnover * 0.00025;
    exchangeTxn = totalTurnover * 0.0000307;
    stampDuty = buyTurnover * 0.00003;
  } else if (segment === 'futures') {
    brokerage = 40;
    stt = sellTurnover * 0.0002;
    exchangeTxn = totalTurnover * 0.0000183;
    stampDuty = buyTurnover * 0.00002;
  } else {
    brokerage = 40;
    stt = sellTurnover * 0.001;
    exchangeTxn = totalTurnover * 0.0003503;
    stampDuty = buyTurnover * 0.00003;
  }

  const sebi = totalTurnover * 0.000001;
  const gst = (brokerage + exchangeTxn + sebi) * 0.18;
  const totalCharges = brokerage + stt + exchangeTxn + stampDuty + sebi + gst;
  const netPnL = grossPnL - totalCharges;
  const breakeven = quantity > 0 ? totalCharges / quantity : 0;

  return {
    totalTurnover,
    grossPnL,
    brokerage,
    stt,
    exchangeTxn,
    stampDuty,
    sebi,
    gst,
    totalCharges,
    netPnL,
    breakeven,
  };
}

export interface StampDutyState {
  key: string;
  name: string;
  slug: string;
  maleRate: number;
  femaleRate: number;
  jointRate: number;
  regRate: number;
  regCap?: number;
  note: string;
}

export const STAMP_DUTY_STATES: StampDutyState[] = [
  { key: 'maharashtra', name: 'Maharashtra', slug: 'maharashtra', maleRate: 6, femaleRate: 5, jointRate: 5.5, regRate: 1, regCap: 30_000, note: 'Includes 1% Metro/LBT cess in Mumbai/Pune; registration capped at ₹30,000 for properties above ₹30L.' },
  { key: 'tamil-nadu', name: 'Tamil Nadu', slug: 'tamil-nadu', maleRate: 7, femaleRate: 7, jointRate: 7, regRate: 2, note: 'Standard Tamil Nadu stamp duty 7% + 2% registration fee (reduced from 4% in select slabs).' },
  { key: 'karnataka', name: 'Karnataka', slug: 'karnataka', maleRate: 5.6, femaleRate: 5.6, jointRate: 5.6, regRate: 1, note: 'Includes 5% base stamp duty + cess & surcharge for properties above ₹45 Lakh (2%–3% for lower slabs).' },
  { key: 'delhi', name: 'Delhi', slug: 'delhi', maleRate: 6, femaleRate: 4, jointRate: 5, regRate: 1, note: '2% concession for female buyers in NCT Delhi.' },
  { key: 'uttar-pradesh', name: 'Uttar Pradesh', slug: 'uttar-pradesh', maleRate: 7, femaleRate: 6, jointRate: 6.5, regRate: 1, note: '₹10,000 concession on stamp duty for women buyers (up to ₹10L value).' },
  { key: 'telangana', name: 'Telangana', slug: 'telangana', maleRate: 5.5, femaleRate: 5.5, jointRate: 5.5, regRate: 0.5, note: 'Includes stamp duty (4%), transfer duty (1.5%), and registration (0.5%).' },
  { key: 'gujarat', name: 'Gujarat', slug: 'gujarat', maleRate: 4.9, femaleRate: 4.9, jointRate: 4.9, regRate: 1, note: 'Registration fee of 1% is waived for female sole buyers in Gujarat.' },
];

export interface LandUnit {
  id: string;
  label: string;
  region: string;
  sqft: number;
}

export const LAND_UNITS: LandUnit[] = [
  { id: 'sqft', label: 'Square Feet (sq.ft)', region: 'Pan-India', sqft: 1 },
  { id: 'sqm', label: 'Square Meter (sq.m)', region: 'Metric / RERA', sqft: 10.7639 },
  { id: 'sqyd', label: 'Square Yard / Gaj', region: 'North & West India', sqft: 9 },
  { id: 'cent', label: 'Cent', region: 'Tamil Nadu & Kerala', sqft: 435.6 },
  { id: 'ground', label: 'Ground', region: 'Chennai / Tamil Nadu', sqft: 2400 },
  { id: 'guntha', label: 'Guntha / Gunta', region: 'MH, KA, TS, AP', sqft: 1089 },
  { id: 'acre', label: 'Acre', region: 'Pan-India', sqft: 43560 },
  { id: 'hectare', label: 'Hectare', region: 'Revenue Records', sqft: 107639.1 },
  { id: 'bigha-up', label: 'Bigha (Pucca / UP)', region: 'UP, Rajasthan, Bihar', sqft: 27225 },
  { id: 'bigha-wb', label: 'Bigha (West Bengal)', region: 'WB, Assam, Tripura', sqft: 14400 },
  { id: 'katha', label: 'Katha (WB)', region: 'West Bengal & East', sqft: 720 },
  { id: 'marla', label: 'Marla', region: 'Punjab & Haryana', sqft: 272.25 },
  { id: 'kanal', label: 'Kanal', region: 'Punjab, Haryana, J&K', sqft: 5445 },
];

export interface ElectricityBoard {
  id: string;
  name: string;
  state: string;
  billingCycle: string;
  slabs: { limit: number; rate: number }[];
  fixedCharge: number;
  note: string;
}

export const ELECTRICITY_BOARDS: ElectricityBoard[] = [
  {
    id: 'tneb',
    name: 'TNEB / TANGEDCO',
    state: 'Tamil Nadu',
    billingCycle: 'Bi-monthly (2 months)',
    slabs: [
      { limit: 100, rate: 0 },
      { limit: 200, rate: 2.35 },
      { limit: 400, rate: 4.7 },
      { limit: 500, rate: 6.3 },
      { limit: 600, rate: 8.4 },
      { limit: 800, rate: 9.45 },
      { limit: 1000, rate: 10.5 },
      { limit: Infinity, rate: 11.55 },
    ],
    fixedCharge: 0,
    note: 'First 100 units free for domestic connections (bi-monthly cycle). Illustrative tariff slabs.',
  },
  {
    id: 'bescom',
    name: 'BESCOM',
    state: 'Karnataka',
    billingCycle: 'Monthly',
    slabs: [
      { limit: 100, rate: 5.9 },
      { limit: Infinity, rate: 5.9 },
    ],
    fixedCharge: 120,
    note: 'Flat domestic energy tariff ₹5.90/unit + fixed kW charge (Gruha Jyothi subsidy varies by eligible baseline).',
  },
  {
    id: 'msedcl',
    name: 'MSEDCL (Mahavitaran)',
    state: 'Maharashtra',
    billingCycle: 'Monthly',
    slabs: [
      { limit: 100, rate: 4.71 },
      { limit: 300, rate: 10.29 },
      { limit: 500, rate: 14.55 },
      { limit: Infinity, rate: 16.74 },
    ],
    fixedCharge: 128,
    note: 'Residential LT-I illustrative slabs excluding electricity duty & wheeling charges.',
  },
  {
    id: 'bses',
    name: 'BSES Rajdhani / Yamuna',
    state: 'Delhi',
    billingCycle: 'Monthly',
    slabs: [
      { limit: 200, rate: 3.0 },
      { limit: 400, rate: 4.5 },
      { limit: 800, rate: 6.5 },
      { limit: 1200, rate: 7.0 },
      { limit: Infinity, rate: 8.0 },
    ],
    fixedCharge: 125,
    note: 'Standard residential tariff prior to state subsidy rebate (0–200 units subsidy eligible).',
  },
];

export function calculateElectricityBill(board: ElectricityBoard, units: number) {
  let remaining = Math.max(0, units);
  let prevLimit = 0;
  let energyCharge = 0;
  const breakdown: { range: string; units: number; rate: number; amount: number }[] = [];

  for (const slab of board.slabs) {
    if (remaining <= 0) break;
    const width = slab.limit === Infinity ? remaining : slab.limit - prevLimit;
    const used = Math.min(remaining, width);
    const amount = used * slab.rate;
    energyCharge += amount;
    breakdown.push({
      range: slab.limit === Infinity ? `Above ${prevLimit}` : `${prevLimit + 1} – ${slab.limit}`,
      units: used,
      rate: slab.rate,
      amount,
    });
    remaining -= used;
    prevLimit = slab.limit;
  }

  return {
    energyCharge,
    fixedCharge: board.fixedCharge,
    total: energyCharge + board.fixedCharge,
    avgPerUnit: units > 0 ? (energyCharge + board.fixedCharge) / units : 0,
    breakdown,
  };
}
