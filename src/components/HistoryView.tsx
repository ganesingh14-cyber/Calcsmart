import { useMemo, useState } from 'react';
import { ArrowUpRight, Copy, Download, Search, Trash2 } from 'lucide-react';
import type { CalculatorTab, HistoryItem, HistoryItemType } from '../types';
import { exportHistoryCsv } from '../utils/export';

interface HistoryViewProps {
  items: HistoryItem[];
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onRestore: (item: HistoryItem) => void;
  onNavigate: (tab: CalculatorTab) => void;
  onNotify: (msg: string) => void;
}

export function HistoryView({
  items,
  onDelete,
  onClearAll,
  onRestore,
  onNavigate,
  onNotify,
}: HistoryViewProps) {
  const [filter, setFilter] = useState<'all' | HistoryItemType>('all');
  const [query, setQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filter !== 'all' && item.type !== filter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.primaryMetricValue.toLowerCase().includes(q) ||
        item.type.includes(q)
      );
    });
  }, [items, filter, query]);

  const handleExport = () => {
    if (filtered.length === 0) {
      onNotify('No history entries to export');
      return;
    }
    exportHistoryCsv(filtered);
    onNotify(`Exported ${filtered.length} history records to CSV`);
  };

  const handleCopy = async (item: HistoryItem) => {
    try {
      await navigator.clipboard.writeText(
        `${item.title}\n${item.primaryMetricLabel}: ${item.primaryMetricValue}\n${item.summary}`
      );
      onNotify('Copied saved snapshot');
    } catch {
      onNotify('Could not access clipboard');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Saved History
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Reopen past mortgage, loan, and scientific snapshots or export everything to CSV.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={filtered.length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-700 dark:bg-blue-600 px-3.5 text-xs font-medium text-white hover:bg-blue-800 dark:hover:bg-blue-500 disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>

          {items.length > 0 && (
            confirmClear ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                    onNotify('Cleared all saved history');
                  }}
                  className="h-9 px-3 rounded-lg bg-rose-600 text-xs font-medium text-white hover:bg-rose-700"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131924] px-3 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 transition-colors whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear All
              </button>
            )
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center rounded-lg bg-slate-200/70 dark:bg-[#131924] p-0.5 self-start">
          {(['all', 'mortgage', 'loan', 'scientific'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={[
                'px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap',
                filter === key
                  ? 'bg-white dark:bg-[#1E2738] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200',
              ].join(' ')}
            >
              {key}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search saved snapshots..."
            aria-label="Search saved history"
            className="h-9 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131924] pl-9 pr-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
          />
        </div>
      </div>

      {/* List */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] overflow-hidden">
        {items.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              No saved calculations yet
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Use the Save button inside any calculator to keep scenarios for comparison and bulk CSV export.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('mortgage')}
                className="h-9 px-4 rounded-lg bg-blue-700 dark:bg-blue-600 text-xs font-medium text-white hover:bg-blue-800 dark:hover:bg-blue-500"
              >
                Open Mortgage
              </button>
              <button
                type="button"
                onClick={() => onNavigate('loan')}
                className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1E2738]"
              >
                Open Loan
              </button>
              <button
                type="button"
                onClick={() => onNavigate('scientific')}
                className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1E2738]"
              >
                Open Scientific
              </button>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            No saved records match your filter.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filtered.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/70 dark:hover:bg-[#192231] transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="capitalize font-medium text-slate-700 dark:text-slate-300">
                      {item.type}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {new Date(item.timestamp).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}{' '}
                      {new Date(item.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {item.title}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {item.summary}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <div className="text-left sm:text-right">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.primaryMetricLabel}
                    </div>
                    <div className="font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {item.primaryMetricValue}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onRestore(item)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1A2232] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#222C40]"
                    >
                      Open
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(item)}
                      className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Copy snapshot"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Delete snapshot"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
