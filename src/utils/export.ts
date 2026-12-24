import type {
  CurrencyCode,
  HistoryItem,
  LoanInputs,
  LoanResult,
  MortgageInputs,
  MortgageResult,
  TapeEntry,
} from '../types';
import { formatCurrency } from './finance';

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '';
  }
  let str = String(value);
  // Mitigate spreadsheet formula injection for untrusted text fields
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsv(headers: string[], rows: (string | number)[][]): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return `\uFEFF${[headerLine, ...bodyLines].join('\r\n')}`;
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export function exportMortgageCsv(
  inputs: MortgageInputs,
  result: MortgageResult,
  mode: 'yearly' | 'monthly',
  currency: CurrencyCode
): void {
  const stamp = new Date().toISOString().slice(0, 10);
  if (mode === 'yearly') {
    const headers = [
      'Year',
      'Calendar Year',
      `Scheduled P&I (${currency})`,
      `Principal (${currency})`,
      `Extra Principal (${currency})`,
      `Interest (${currency})`,
      `Tax/Ins/HOA/PMI (${currency})`,
      `PMI (${currency})`,
      `Total Outflow (${currency})`,
      `Ending Balance (${currency})`,
      `Cumulative Interest (${currency})`,
      `Cumulative Principal (${currency})`,
    ];
    const rows = result.yearlySchedule.map((row) => [
      row.year,
      row.dateLabel,
      r2(row.payment - row.extraPayment),
      r2(row.principal),
      r2(row.extraPayment),
      r2(row.interest),
      r2(row.escrow),
      r2(row.pmi),
      r2(row.totalPayment),
      r2(row.endingBalance),
      r2(row.cumulativeInterest),
      r2(row.cumulativePrincipal),
    ]);
    downloadCsvFile(
      `mortgage-schedule-yearly-${Math.round(inputs.homePrice)}-${stamp}.csv`,
      buildCsv(headers, rows)
    );
    return;
  }

  const headers = [
    'Month',
    'Date',
    `P&I Payment (${currency})`,
    `Principal (${currency})`,
    `Extra Payment (${currency})`,
    `Interest (${currency})`,
    `Escrow & HOA (${currency})`,
    `PMI (${currency})`,
    `Total Payment (${currency})`,
    `Remaining Balance (${currency})`,
    `Cumulative Interest (${currency})`,
  ];
  const rows = result.schedule.map((row) => [
    row.period,
    row.dateLabel,
    r2(row.payment),
    r2(row.principal),
    r2(row.extraPayment),
    r2(row.interest),
    r2(row.escrow),
    r2(row.pmi),
    r2(row.totalPayment),
    r2(row.balance),
    r2(row.totalInterestPaid),
  ]);
  downloadCsvFile(
    `mortgage-schedule-monthly-${Math.round(inputs.homePrice)}-${stamp}.csv`,
    buildCsv(headers, rows)
  );
}

export function exportLoanCsv(
  inputs: LoanInputs,
  result: LoanResult,
  mode: 'yearly' | 'periodic',
  currency: CurrencyCode
): void {
  const stamp = new Date().toISOString().slice(0, 10);
  if (mode === 'yearly') {
    const headers = [
      'Year',
      'Calendar Year',
      `Total Payment (${currency})`,
      `Principal (${currency})`,
      `Extra Payment (${currency})`,
      `Interest (${currency})`,
      `Ending Balance (${currency})`,
      `Cumulative Interest (${currency})`,
    ];
    const rows = result.yearlySchedule.map((row) => [
      row.year,
      row.dateLabel,
      r2(row.payment),
      r2(row.principal),
      r2(row.extraPayment),
      r2(row.interest),
      r2(row.endingBalance),
      r2(row.cumulativeInterest),
    ]);
    downloadCsvFile(
      `${inputs.presetType}-loan-yearly-${Math.round(result.amountFinanced)}-${stamp}.csv`,
      buildCsv(headers, rows)
    );
    return;
  }

  const periodLabel =
    inputs.frequency === 'biweekly' ? 'Payment # (Bi-weekly)' : inputs.frequency === 'weekly' ? 'Payment # (Weekly)' : 'Month #';
  const headers = [
    periodLabel,
    'Date',
    `Payment (${currency})`,
    `Principal (${currency})`,
    `Extra Payment (${currency})`,
    `Interest (${currency})`,
    `Remaining Balance (${currency})`,
    `Cumulative Interest (${currency})`,
  ];
  const rows = result.schedule.map((row) => [
    row.period,
    row.dateLabel,
    r2(row.payment),
    r2(row.principal),
    r2(row.extraPayment),
    r2(row.interest),
    r2(row.balance),
    r2(row.totalInterestPaid),
  ]);
  downloadCsvFile(
    `${inputs.presetType}-loan-schedule-${Math.round(result.amountFinanced)}-${stamp}.csv`,
    buildCsv(headers, rows)
  );
}

export function exportLoanRateComparisonCsv(
  inputs: LoanInputs,
  result: LoanResult,
  currency: CurrencyCode
): void {
  const stamp = new Date().toISOString().slice(0, 10);
  const headers = [
    'APR (%)',
    'Rate Difference (%)',
    `Payment per Period (${currency})`,
    `Total Interest (${currency})`,
    `Total Cost incl. Fees (${currency})`,
  ];
  const rows = result.rateComparison.map((r) => [
    r.rate,
    r.delta,
    r2(r.periodicPayment),
    r2(r.totalInterest),
    r2(r.totalCost),
  ]);
  downloadCsvFile(`${inputs.presetType}-loan-rate-comparison-${stamp}.csv`, buildCsv(headers, rows));
}

export function exportScientificTapeCsv(entries: TapeEntry[]): void {
  const stamp = new Date().toISOString().slice(0, 10);
  const headers = ['Timestamp', 'Angle Mode', 'Expression', 'Result', 'Note'];
  const rows = entries.map((e) => [
    new Date(e.timestamp).toLocaleString(),
    e.angleUnit,
    e.expression,
    e.result,
    e.note ?? '',
  ]);
  downloadCsvFile(`scientific-tape-${stamp}.csv`, buildCsv(headers, rows));
}

export function exportHistoryCsv(items: HistoryItem[]): void {
  const stamp = new Date().toISOString().slice(0, 10);
  const headers = ['Date', 'Calculator', 'Title', 'Primary Metric', 'Value', 'Summary'];
  const rows = items.map((item) => [
    new Date(item.timestamp).toLocaleString(),
    item.type.charAt(0).toUpperCase() + item.type.slice(1),
    item.title,
    item.primaryMetricLabel,
    item.primaryMetricValue,
    item.summary,
  ]);
  downloadCsvFile(`caliber-history-${stamp}.csv`, buildCsv(headers, rows));
}

export function buildMortgageSummaryText(
  inputs: MortgageInputs,
  result: MortgageResult,
  currency: CurrencyCode
): string {
  return [
    `Mortgage Calculation Summary`,
    `Home Price: ${formatCurrency(inputs.homePrice, currency)}`,
    `Down Payment: ${formatCurrency(result.downPayment, currency)} (${result.downPaymentPercent.toFixed(1)}%)`,
    `Loan Amount: ${formatCurrency(result.loanAmount, currency)} at ${inputs.interestRate}% APR for ${inputs.loanTermYears} years`,
    `Monthly Total: ${formatCurrency(result.initialTotalWithExtra, currency)} (P&I: ${formatCurrency(result.monthlyPI, currency)})`,
    `Total Interest: ${formatCurrency(result.totalInterest, currency)}`,
    `Estimated Payoff: ${result.payoffDateLabel}`,
    result.interestSaved > 0 ? `Interest Saved with Extra Payments: ${formatCurrency(result.interestSaved, currency)}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildLoanSummaryText(
  inputs: LoanInputs,
  result: LoanResult,
  currency: CurrencyCode
): string {
  const freqLabel = inputs.frequency === 'biweekly' ? 'Bi-weekly' : inputs.frequency === 'weekly' ? 'Weekly' : 'Monthly';
  return [
    `${inputs.presetType.charAt(0).toUpperCase() + inputs.presetType.slice(1)} Loan Summary`,
    `Amount Financed: ${formatCurrency(result.amountFinanced, currency)} at ${inputs.interestRate}% APR`,
    `Term: ${inputs.termValue} ${inputs.termUnit} (${freqLabel} payments)`,
    `${freqLabel} Payment: ${formatCurrency(result.totalPeriodicPayment, currency)}`,
    `Total Interest: ${formatCurrency(result.totalInterest, currency)}`,
    `Total Cost (incl. fees): ${formatCurrency(result.totalCost, currency)}`,
    `Estimated Payoff: ${result.payoffDateLabel}`,
  ].join('\n');
}
