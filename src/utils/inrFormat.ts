/**
 * Native Indian numbering system formatting (en-IN):
 * Lakhs (1,00,000) and Crores (1,00,00,000).
 */

export function formatINR(value: number, decimals = 0): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
}

export function formatINRCompact(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  if (abs >= 1_00_00_000) {
    return `${sign}₹${(abs / 1_00_00_000).toFixed(2)} Cr`;
  }
  if (abs >= 1_00_000) {
    return `${sign}₹${(abs / 1_00_000).toFixed(2)} L`;
  }
  if (abs >= 1_000) {
    return `${sign}₹${(abs / 1_000).toFixed(1)}k`;
  }
  return `${sign}₹${Math.round(abs)}`;
}

export function formatINNumber(value: number, maxDecimals = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  }).format(safe);
}

export function describeLakhsCrores(value: number): string {
  const abs = Math.abs(Number.isFinite(value) ? value : 0);
  if (abs >= 1_00_00_000) return `${(abs / 1_00_00_000).toFixed(2)} Crore`;
  if (abs >= 1_00_000) return `${(abs / 1_00_000).toFixed(2)} Lakh`;
  if (abs >= 1_000) return `${(abs / 1_000).toFixed(1)} Thousand`;
  return `${Math.round(abs)}`;
}

export function exportGenericCsv(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
): void {
  const escape = (v: string | number) => {
    if (typeof v === 'number') return Number.isFinite(v) ? String(Math.round(v * 100) / 100) : '';
    let s = String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const content = `\uFEFF${[headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\r\n')}`;
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
