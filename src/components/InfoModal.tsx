import { useState } from 'react';
import { X } from 'lucide-react';

export type InfoModalType = 'about' | 'disclaimer' | 'privacy' | 'contact' | 'suggest' | null;

interface InfoModalProps {
  type: InfoModalType;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function InfoModal({ type, onClose, onNotify }: InfoModalProps) {
  const [suggestion, setSuggestion] = useState('');
  const [category, setCategory] = useState('Tax & Salary');

  if (!type) return null;

  const titles: Record<Exclude<InfoModalType, null>, string> = {
    about: 'About CalcSmart',
    disclaimer: 'Financial Disclaimer',
    privacy: 'Privacy Policy',
    contact: 'Contact CalcSmart',
    suggest: 'Suggest a Calculator',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-[2px] px-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131924] shadow-xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {titles[type]}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300 space-y-3">
          {type === 'about' && (
            <p>
              CalcSmart builds fast, transparent calculators tailored for India—spanning FY 2026–27 tax regimes,
              home loan planning, mutual fund compounding, gold jewellery billing, regional land units, and university grading.
            </p>
          )}
          {type === 'disclaimer' && (
            <p>
              All outputs are illustrative estimates generated locally in your browser and do not constitute
              tax, legal, or financial advice. Verify final tax filings, stamp duty ready-reckoner values, and
              bank schedules with a qualified Chartered Accountant or official authority.
            </p>
          )}
          {type === 'privacy' && (
            <p>
              CalcSmart runs 100% client-side. Numbers you type into any calculator—income, property values,
              rent receipts, or calculation history—stay strictly on your own browser via localStorage and are never uploaded to any server.
            </p>
          )}
          {type === 'contact' && (
            <p>
              Spotted a slab update or regional land unit variation? Send feedback through the &ldquo;Suggest a Calculator&rdquo;
              form so we can keep every formula accurate.
            </p>
          )}
          {type === 'suggest' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!suggestion.trim()) return;
                try {
                  const prev = JSON.parse(localStorage.getItem('calcsmart_suggestions') || '[]');
                  prev.unshift({ category, suggestion: suggestion.trim(), date: new Date().toISOString() });
                  localStorage.setItem('calcsmart_suggestions', JSON.stringify(prev.slice(0, 50)));
                } catch {
                  // ignore
                }
                setSuggestion('');
                onClose();
                onNotify('Suggestion saved locally. Thank you!');
              }}
              className="space-y-3"
            >
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E141F] px-3 text-xs text-slate-800 dark:text-slate-100"
                >
                  <option>Tax &amp; Salary</option>
                  <option>Loans &amp; Banking</option>
                  <option>Investments &amp; Govt.</option>
                  <option>Property &amp; Land</option>
                  <option>Daily Utilities</option>
                  <option>Education &amp; General</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Calculator or regional unit idea
                </label>
                <textarea
                  rows={3}
                  value={suggestion}
                  onChange={(e) => setSuggestion(e.target.value)}
                  placeholder="e.g., Kerala KSRTC pension, Rajasthan Bigha variant, AP stamp duty..."
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E141F] p-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                />
              </div>
              <button
                type="submit"
                className="w-full h-9 rounded-lg bg-blue-700 dark:bg-blue-600 text-xs font-medium text-white hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors"
              >
                Submit Suggestion
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
