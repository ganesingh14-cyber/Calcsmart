export type CalculatorTab = 'mortgage' | 'loan' | 'scientific' | 'history';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'JPY';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  decimals: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  USD: { code: 'USD', symbol: '$', label: 'USD ($)', decimals: 2 },
  EUR: { code: 'EUR', symbol: '€', label: 'EUR (€)', decimals: 2 },
  GBP: { code: 'GBP', symbol: '£', label: 'GBP (£)', decimals: 2 },
  CAD: { code: 'CAD', symbol: 'CA$', label: 'CAD (CA$)', decimals: 2 },
  AUD: { code: 'AUD', symbol: 'A$', label: 'AUD (A$)', decimals: 2 },
  JPY: { code: 'JPY', symbol: '¥', label: 'JPY (¥)', decimals: 0 },
};

export interface MortgageInputs {
  homePrice: number;
  downPaymentMode: 'percent' | 'amount';
  downPaymentPercent: number;
  downPaymentAmount: number;
  interestRate: number; // annual %
  loanTermYears: number;
  propertyTaxYearly: number;
  homeInsuranceYearly: number;
  hoaMonthly: number;
  pmiRateYearly: number; // annual % of loan balance while LTV > 80%
  includePmiAuto: boolean;
  extraMonthlyPayment: number;
  startDate: string; // YYYY-MM
}

export interface AmortizationRow {
  period: number;
  year: number;
  dateLabel: string;
  payment: number; // principal + interest + extra
  principal: number;
  extraPayment: number;
  interest: number;
  escrow: number; // tax + insurance + hoa + pmi (0 for standard loan)
  pmi: number;
  totalPayment: number; // payment + escrow
  totalInterestPaid: number;
  totalPrincipalPaid: number;
  balance: number;
}

export interface YearlyAmortizationRow {
  year: number;
  dateLabel: string;
  payment: number;
  principal: number;
  extraPayment: number;
  interest: number;
  escrow: number;
  pmi: number;
  totalPayment: number;
  endingBalance: number;
  cumulativeInterest: number;
  cumulativePrincipal: number;
}

export interface MortgageResult {
  loanAmount: number;
  downPayment: number;
  downPaymentPercent: number;
  ltv: number;
  monthlyPI: number;
  monthlyTax: number;
  monthlyInsurance: number;
  monthlyHoa: number;
  initialMonthlyPmi: number;
  initialTotalMonthly: number; // PI + tax + ins + hoa + pmi
  initialTotalWithExtra: number;
  totalInterest: number;
  totalInterestBaseline: number;
  totalEscrowAndFees: number;
  totalPaid: number;
  payoffMonths: number;
  baselineMonths: number;
  monthsSaved: number;
  interestSaved: number;
  payoffDateLabel: string;
  schedule: AmortizationRow[];
  yearlySchedule: YearlyAmortizationRow[];
  baselineSchedule: { period: number; balance: number }[];
}

export type LoanPresetType = 'auto' | 'personal' | 'business';
export type PaymentFrequency = 'monthly' | 'biweekly' | 'weekly';

export interface LoanInputs {
  presetType: LoanPresetType;
  loanAmount: number;
  downPayment: number;
  feeMode: 'percent' | 'amount';
  feePercent: number;
  feeAmount: number;
  interestRate: number;
  termValue: number;
  termUnit: 'years' | 'months';
  frequency: PaymentFrequency;
  extraPayment: number;
  startDate: string; // YYYY-MM
}

export interface LoanResult {
  amountFinanced: number;
  upfrontFees: number;
  periodicPI: number;
  totalPeriodicPayment: number;
  totalInterest: number;
  totalInterestBaseline: number;
  totalCost: number;
  payoffPeriods: number;
  baselinePeriods: number;
  periodsSaved: number;
  interestSaved: number;
  payoffDateLabel: string;
  periodsPerYear: number;
  schedule: AmortizationRow[];
  yearlySchedule: YearlyAmortizationRow[];
  baselineSchedule: { period: number; balance: number }[];
  rateComparison: {
    rate: number;
    delta: number;
    periodicPayment: number;
    totalInterest: number;
    totalCost: number;
  }[];
}

export type AngleUnit = 'DEG' | 'RAD' | 'GRAD';

export interface TapeEntry {
  id: string;
  expression: string;
  result: string;
  angleUnit: AngleUnit;
  timestamp: string;
  note?: string;
}

export type HistoryItemType = 'mortgage' | 'loan' | 'scientific';

export interface HistoryItem {
  id: string;
  type: HistoryItemType;
  title: string;
  summary: string;
  primaryMetricLabel: string;
  primaryMetricValue: string;
  timestamp: string;
  currency?: CurrencyCode;
  payload: MortgageInputs | LoanInputs | { expression: string; result: string; angleUnit: AngleUnit };
}
