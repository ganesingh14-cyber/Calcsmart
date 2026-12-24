import type { CurrencyCode, HistoryItem, TapeEntry } from '../types';

const KEYS = {
  theme: 'caliber_theme',
  currency: 'caliber_currency',
  history: 'caliber_history_v1',
  tape: 'caliber_sci_tape_v1',
};

export function loadTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(KEYS.theme);
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch {
    // ignore storage errors
  }
  return 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(KEYS.theme, theme);
  } catch {
    // ignore
  }
}

export function loadCurrency(): CurrencyCode {
  try {
    const saved = localStorage.getItem(KEYS.currency) as CurrencyCode | null;
    if (saved && ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY'].includes(saved)) {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'USD';
}

export function saveCurrency(currency: CurrencyCode): void {
  try {
    localStorage.setItem(KEYS.currency, currency);
  } catch {
    // ignore
  }
}

export function loadHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(KEYS.history);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(items: HistoryItem[]): void {
  try {
    localStorage.setItem(KEYS.history, JSON.stringify(items.slice(0, 100)));
  } catch {
    // ignore
  }
}

export function loadTape(): TapeEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.tape);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTape(entries: TapeEntry[]): void {
  try {
    localStorage.setItem(KEYS.tape, JSON.stringify(entries.slice(0, 200)));
  } catch {
    // ignore
  }
}
