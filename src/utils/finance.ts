import type {
  AmortizationRow,
  CurrencyCode,
  LoanInputs,
  LoanResult,
  MortgageInputs,
  MortgageResult,
  PaymentFrequency,
  YearlyAmortizationRow,
} from '../types';
import { CURRENCIES } from '../types';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatCurrency(value: number, currency: CurrencyCode = 'USD', compact = false): string {
  const cfg = CURRENCIES[currency];
  const safeVal = Number.isFinite(value) ? value : 0;

  if (compact && Math.abs(safeVal) >= 1_000_000) {
    return `${safeVal < 0 ? '-' : ''}${cfg.symbol}${(Math.abs(safeVal) / 1_000_000).toFixed(2)}M`;
  }
  if (compact && Math.abs(safeVal) >= 1_000) {
    const thousands = Math.abs(safeVal) / 1_000;
    return `${safeVal < 0 ? '-' : ''}${cfg.symbol}${thousands >= 100 ? thousands.toFixed(0) : thousands.toFixed(1)}k`;
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: cfg.code,
    minimumFractionDigits: cfg.decimals,
    maximumFractionDigits: cfg.decimals,
  }).format(safeVal);
}

export function formatCurrencyWhole(value: number, currency: CurrencyCode = 'USD'): string {
  const cfg = CURRENCIES[currency];
  const safeVal = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: cfg.code,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(safeVal);
}

export function getCurrentMonthISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function parseStartDate(startDate: string): { year: number; monthIndex: number } {
  const parts = startDate.split('-');
  const y = parseInt(parts[0] ?? '', 10);
  const m = parseInt(parts[1] ?? '', 10);
  if (Number.isFinite(y) && Number.isFinite(m) && m >= 1 && m <= 12) {
    return { year: y, monthIndex: m - 1 };
  }
  const now = new Date();
  return { year: now.getFullYear(), monthIndex: now.getMonth() };
}

function formatMonthOffset(startDate: string, monthsAhead: number): string {
  const { year, monthIndex } = parseStartDate(startDate);
  const totalMonths = year * 12 + monthIndex + monthsAhead;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12;
  return `${MONTH_NAMES[targetMonth]} ${targetYear}`;
}

function formatPeriodOffset(startDate: string, periodIndex: number, frequency: PaymentFrequency): string {
  if (frequency === 'monthly') {
    return formatMonthOffset(startDate, periodIndex);
  }
  const { year, monthIndex } = parseStartDate(startDate);
  const base = new Date(year, monthIndex, 1);
  const days = frequency === 'biweekly' ? periodIndex * 14 : periodIndex * 7;
  base.setDate(base.getDate() + days);
  return `${MONTH_NAMES[base.getMonth()]} ${base.getFullYear()}`;
}

export function calcPeriodicPayment(principal: number, periodicRate: number, totalPeriods: number): number {
  if (principal <= 0 || totalPeriods <= 0) return 0;
  if (periodicRate <= 0) return principal / totalPeriods;
  const factor = Math.pow(1 + periodicRate, totalPeriods);
  return (principal * (periodicRate * factor)) / (factor - 1);
}

function groupYearly(schedule: AmortizationRow[], periodsPerYear: number): YearlyAmortizationRow[] {
  const map = new Map<number, YearlyAmortizationRow>();

  for (const row of schedule) {
    const yearNum = Math.ceil(row.period / periodsPerYear);
    const existing = map.get(yearNum);
    if (!existing) {
      map.set(yearNum, {
        year: yearNum,
        dateLabel: row.dateLabel.split(' ')[1] || `Year ${yearNum}`,
        payment: row.payment,
        principal: row.principal,
        extraPayment: row.extraPayment,
        interest: row.interest,
        escrow: row.escrow,
        pmi: row.pmi,
        totalPayment: row.totalPayment,
        endingBalance: row.balance,
        cumulativeInterest: row.totalInterestPaid,
        cumulativePrincipal: row.totalPrincipalPaid,
      });
    } else {
      existing.payment += row.payment;
      existing.principal += row.principal;
      existing.extraPayment += row.extraPayment;
      existing.interest += row.interest;
      existing.escrow += row.escrow;
      existing.pmi += row.pmi;
      existing.totalPayment += row.totalPayment;
      existing.endingBalance = row.balance;
      existing.cumulativeInterest = row.totalInterestPaid;
      existing.cumulativePrincipal = row.totalPrincipalPaid;
    }
  }

  return Array.from(map.values());
}

export function calculateMortgage(inputs: MortgageInputs): MortgageResult {
  const homePrice = Math.max(0, Number.isFinite(inputs.homePrice) ? inputs.homePrice : 0);
  const rawDown =
    inputs.downPaymentMode === 'percent'
      ? (homePrice * Math.max(0, Math.min(100, inputs.downPaymentPercent || 0))) / 100
      : Math.max(0, Math.min(homePrice, inputs.downPaymentAmount || 0));

  const downPayment = Math.min(homePrice, rawDown);
  const downPaymentPercent = homePrice > 0 ? (downPayment / homePrice) * 100 : 0;
  const loanAmount = Math.max(0, homePrice - downPayment);
  const ltv = homePrice > 0 ? (loanAmount / homePrice) * 100 : 0;

  const termYears = Math.max(1, Math.min(50, Math.round(inputs.loanTermYears || 30)));
  const totalMonths = termYears * 12;
  const annualRate = Math.max(0, Number.isFinite(inputs.interestRate) ? inputs.interestRate : 0);
  const monthlyRate = annualRate / 100 / 12;

  const monthlyPI = calcPeriodicPayment(loanAmount, monthlyRate, totalMonths);
  const monthlyTax = Math.max(0, inputs.propertyTaxYearly || 0) / 12;
  const monthlyInsurance = Math.max(0, inputs.homeInsuranceYearly || 0) / 12;
  const monthlyHoa = Math.max(0, inputs.hoaMonthly || 0);
  const extraMonthly = Math.max(0, inputs.extraMonthlyPayment || 0);
  const pmiRateMonthly = Math.max(0, inputs.pmiRateYearly || 0) / 100 / 12;

  // Baseline schedule (no extra payment) for savings comparison
  let baseBalance = loanAmount;
  let totalInterestBaseline = 0;
  let baselineMonths = 0;
  const baselineSchedule: { period: number; balance: number }[] = [];

  for (let m = 1; m <= totalMonths && baseBalance > 0.01; m++) {
    const interest = baseBalance * monthlyRate;
    const scheduledPrincipal = Math.min(baseBalance, monthlyPI - interest);
    baseBalance = Math.max(0, baseBalance - scheduledPrincipal);
    totalInterestBaseline += interest;
    baselineMonths = m;
    baselineSchedule.push({ period: m, balance: baseBalance });
  }

  // Actual schedule (with extra payment and auto-expiring PMI once balance <= 80% of homePrice)
  const schedule: AmortizationRow[] = [];
  let balance = loanAmount;
  let totalInterest = 0;
  let totalPrincipalPaid = 0;
  let totalEscrowAndFees = 0;

  for (let m = 1; m <= totalMonths && balance > 0.01; m++) {
    const interest = balance * monthlyRate;
    const currentLtv = homePrice > 0 ? (balance / homePrice) * 100 : 0;
    const pmi = inputs.includePmiAuto && currentLtv > 80.01 ? balance * pmiRateMonthly : 0;

    let scheduledPrincipal = monthlyPI - interest;
    let extra = extraMonthly;

    if (scheduledPrincipal + extra >= balance) {
      if (scheduledPrincipal >= balance) {
        scheduledPrincipal = balance;
        extra = 0;
      } else {
        extra = balance - scheduledPrincipal;
      }
    }

    const totalPrincipalThisMonth = scheduledPrincipal + extra;
    balance = Math.max(0, balance - totalPrincipalThisMonth);
    totalInterest += interest;
    totalPrincipalPaid += totalPrincipalThisMonth;

    const escrow = monthlyTax + monthlyInsurance + monthlyHoa + pmi;
    totalEscrowAndFees += escrow;

    const payment = interest + scheduledPrincipal + extra;
    schedule.push({
      period: m,
      year: Math.ceil(m / 12),
      dateLabel: formatMonthOffset(inputs.startDate, m - 1),
      payment,
      principal: scheduledPrincipal,
      extraPayment: extra,
      interest,
      escrow,
      pmi,
      totalPayment: payment + escrow,
      totalInterestPaid: totalInterest,
      totalPrincipalPaid,
      balance,
    });
  }

  const initialMonthlyPmi =
    inputs.includePmiAuto && ltv > 80.01 ? loanAmount * pmiRateMonthly : 0;
  const initialTotalMonthly =
    monthlyPI + monthlyTax + monthlyInsurance + monthlyHoa + initialMonthlyPmi;

  const payoffMonths = schedule.length;
  const monthsSaved = Math.max(0, baselineMonths - payoffMonths);
  const interestSaved = Math.max(0, totalInterestBaseline - totalInterest);
  const payoffDateLabel =
    payoffMonths > 0
      ? schedule[payoffMonths - 1].dateLabel
      : formatMonthOffset(inputs.startDate, 0);

  return {
    loanAmount,
    downPayment,
    downPaymentPercent,
    ltv,
    monthlyPI,
    monthlyTax,
    monthlyInsurance,
    monthlyHoa,
    initialMonthlyPmi,
    initialTotalMonthly,
    initialTotalWithExtra: initialTotalMonthly + (loanAmount > 0 ? extraMonthly : 0),
    totalInterest,
    totalInterestBaseline,
    totalEscrowAndFees,
    totalPaid: loanAmount + totalInterest + totalEscrowAndFees,
    payoffMonths,
    baselineMonths,
    monthsSaved,
    interestSaved,
    payoffDateLabel,
    schedule,
    yearlySchedule: groupYearly(schedule, 12),
    baselineSchedule,
  };
}

export function getPeriodsPerYear(frequency: PaymentFrequency): number {
  if (frequency === 'biweekly') return 26;
  if (frequency === 'weekly') return 52;
  return 12;
}

export function calculateLoan(inputs: LoanInputs): LoanResult {
  const grossAmount = Math.max(0, Number.isFinite(inputs.loanAmount) ? inputs.loanAmount : 0);
  const downPayment = Math.max(0, Math.min(grossAmount, inputs.downPayment || 0));
  const netPrincipal = Math.max(0, grossAmount - downPayment);
  const upfrontFees =
    inputs.feeMode === 'percent'
      ? (netPrincipal * Math.max(0, inputs.feePercent || 0)) / 100
      : Math.max(0, inputs.feeAmount || 0);

  const amountFinanced = netPrincipal;
  const periodsPerYear = getPeriodsPerYear(inputs.frequency);
  const termMonths =
    inputs.termUnit === 'years'
      ? Math.max(1, (inputs.termValue || 1) * 12)
      : Math.max(1, Math.round(inputs.termValue || 12));
  const termYears = termMonths / 12;
  const totalPeriods = Math.max(1, Math.round(termYears * periodsPerYear));

  const annualRate = Math.max(0, Number.isFinite(inputs.interestRate) ? inputs.interestRate : 0);
  const periodicRate = annualRate / 100 / periodsPerYear;
  const extraPayment = Math.max(0, inputs.extraPayment || 0);

  const periodicPI = calcPeriodicPayment(amountFinanced, periodicRate, totalPeriods);

  // Baseline (no extra payment)
  let baseBalance = amountFinanced;
  let totalInterestBaseline = 0;
  let baselinePeriods = 0;
  const baselineSchedule: { period: number; balance: number }[] = [];
  for (let p = 1; p <= totalPeriods && baseBalance > 0.01; p++) {
    const interest = baseBalance * periodicRate;
    const principal = Math.min(baseBalance, periodicPI - interest);
    baseBalance = Math.max(0, baseBalance - principal);
    totalInterestBaseline += interest;
    baselinePeriods = p;
    baselineSchedule.push({ period: p, balance: baseBalance });
  }

  // Actual schedule
  const schedule: AmortizationRow[] = [];
  let balance = amountFinanced;
  let totalInterest = 0;
  let totalPrincipalPaid = 0;

  for (let p = 1; p <= totalPeriods && balance > 0.01; p++) {
    const interest = balance * periodicRate;
    let scheduledPrincipal = periodicPI - interest;
    let extra = extraPayment;

    if (scheduledPrincipal + extra >= balance) {
      if (scheduledPrincipal >= balance) {
        scheduledPrincipal = balance;
        extra = 0;
      } else {
        extra = balance - scheduledPrincipal;
      }
    }

    const totalPrincipal = scheduledPrincipal + extra;
    balance = Math.max(0, balance - totalPrincipal);
    totalInterest += interest;
    totalPrincipalPaid += totalPrincipal;
    const payment = interest + scheduledPrincipal + extra;

    schedule.push({
      period: p,
      year: Math.ceil(p / periodsPerYear),
      dateLabel: formatPeriodOffset(inputs.startDate, p - 1, inputs.frequency),
      payment,
      principal: scheduledPrincipal,
      extraPayment: extra,
      interest,
      escrow: 0,
      pmi: 0,
      totalPayment: payment,
      totalInterestPaid: totalInterest,
      totalPrincipalPaid,
      balance,
    });
  }

  const payoffPeriods = schedule.length;
  const periodsSaved = Math.max(0, baselinePeriods - payoffPeriods);
  const interestSaved = Math.max(0, totalInterestBaseline - totalInterest);
  const payoffDateLabel =
    payoffPeriods > 0
      ? schedule[payoffPeriods - 1].dateLabel
      : formatPeriodOffset(inputs.startDate, 0, inputs.frequency);

  // Rate sensitivity table (-1%, -0.5%, 0%, +0.5%, +1%)
  const deltas = [-1, -0.5, 0, 0.5, 1];
  const rateComparison = deltas
    .map((delta) => {
      const rate = Math.max(0, Number((annualRate + delta).toFixed(2)));
      const pRate = rate / 100 / periodsPerYear;
      const pPay = calcPeriodicPayment(amountFinanced, pRate, totalPeriods);
      const tPaid = pPay * totalPeriods;
      const tInterest = Math.max(0, tPaid - amountFinanced);
      return {
        rate,
        delta,
        periodicPayment: pPay,
        totalInterest: tInterest,
        totalCost: tPaid + upfrontFees,
      };
    })
    .filter((row, idx, arr) => arr.findIndex((r) => r.rate === row.rate) === idx);

  return {
    amountFinanced,
    upfrontFees,
    periodicPI,
    totalPeriodicPayment: periodicPI + (amountFinanced > 0 ? extraPayment : 0),
    totalInterest,
    totalInterestBaseline,
    totalCost: amountFinanced + totalInterest + upfrontFees,
    payoffPeriods,
    baselinePeriods,
    periodsSaved,
    interestSaved,
    payoffDateLabel,
    periodsPerYear,
    schedule,
    yearlySchedule: groupYearly(schedule, periodsPerYear),
    baselineSchedule,
    rateComparison,
  };
}

export function formatDurationMonths(months: number): string {
  const safe = Math.max(0, Math.round(months));
  const y = Math.floor(safe / 12);
  const m = safe % 12;
  if (y === 0) return `${m} mo`;
  if (m === 0) return `${y} yr`;
  return `${y} yr ${m} mo`;
}

export function formatDurationPeriods(periods: number, frequency: PaymentFrequency): string {
  if (frequency === 'monthly') return formatDurationMonths(periods);
  const ppy = getPeriodsPerYear(frequency);
  const months = (periods / ppy) * 12;
  return formatDurationMonths(months);
}
