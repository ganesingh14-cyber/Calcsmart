import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Download,
  Printer,
  Share2,
} from 'lucide-react';
import type { ToolDefinition } from '../data/catalog';
import { CATEGORIES, findToolBySlug } from '../data/catalog';

interface ToolPageShellProps {
  tool: ToolDefinition;
  shareSummary: string;
  onNavigate: (slug: string) => void;
  onExportCsv?: () => void;
  onSaveHistory?: () => void;
  children: React.ReactNode;
  breakdown?: React.ReactNode;
  breakdownTitle?: string;
}

export function ToolPageShell({
  tool,
  shareSummary,
  onNavigate,
  onExportCsv,
  onSaveHistory,
  children,
  breakdown,
  breakdownTitle = 'Year-wise / Component Breakdown',
}: ToolPageShellProps) {
  const [openBreakdown, setOpenBreakdown] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const category = CATEGORIES.find((c) => c.id === tool.category);

  // Dynamically update document title, meta description, and FAQPage JSON-LD schema for SEO
  useEffect(() => {
    const prevTitle = document.title;
    document.title = `${tool.title} – CalcSmart India`;

    const metaDesc = document.querySelector('meta[name="description"]');
    const prevDesc = metaDesc?.getAttribute('content') ?? '';
    if (metaDesc) metaDesc.setAttribute('content', tool.description);

    const scriptId = 'calcsmart-faq-jsonld';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: tool.faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.a,
        },
      })),
    };
    script.textContent = JSON.stringify(schema);

    return () => {
      document.title = prevTitle;
      if (metaDesc && prevDesc) metaDesc.setAttribute('content', prevDesc);
      const existing = document.getElementById(scriptId);
      if (existing) existing.remove();
    };
  }, [tool]);

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `${shareSummary}\n\nCalculated on CalcSmart (${tool.title})`
  )}`;

  const relatedTools = tool.related
    .map((s) => findToolBySlug(s))
    .filter((t): t is ToolDefinition => Boolean(t));

  return (
    <article className="space-y-8">
      {/* Breadcrumb + H1 + Action Row */}
      <div className="space-y-3">
        <nav aria-label="Breadcrumb" className="no-print flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
          >
            Home
          </button>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
          {category && (
            <>
              <button
                type="button"
                onClick={() => onNavigate(category.href)}
                className="hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
              >
                {category.label}
              </button>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
            </>
          )}
          <span className="text-slate-800 dark:text-slate-200 truncate">{tool.shortTitle}</span>
        </nav>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
              {tool.title}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {tool.description}{' '}
              <span className="text-slate-400 dark:text-slate-500">· {tool.ruleVersion}</span>
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
            {onSaveHistory && (
              <button
                type="button"
                onClick={onSaveHistory}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131924] px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1E2738] transition-colors whitespace-nowrap"
              >
                <Bookmark className="h-3.5 w-3.5" />
                Save
              </button>
            )}
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-3 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/60 transition-colors whitespace-nowrap"
            >
              <Share2 className="h-3.5 w-3.5" />
              WhatsApp
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131924] px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1E2738] transition-colors whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" />
              Download PDF
            </button>
            {onExportCsv && (
              <button
                type="button"
                onClick={onExportCsv}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-700 dark:bg-blue-600 px-3.5 text-xs font-medium text-white hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Tool Area (Above the Fold) */}
      <div className="print-clean">{children}</div>

      {/* Collapsible Breakdown Table */}
      {breakdown && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] overflow-hidden print-clean">
          <button
            type="button"
            onClick={() => setOpenBreakdown((prev) => !prev)}
            className="flex w-full items-center justify-between px-5 py-4 text-left hover:bg-slate-50/70 dark:hover:bg-[#192231] transition-colors"
          >
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {breakdownTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {openBreakdown ? 'Click to collapse table' : 'Click to expand detailed table'}
              </p>
            </div>
            <span className="no-print text-slate-400">
              {openBreakdown ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </span>
          </button>
          {openBreakdown && (
            <div className="border-t border-slate-200 dark:border-slate-800">{breakdown}</div>
          )}
        </section>
      )}

      {/* How It Works Formula Box (clean surface contrast, no thick left bar) */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 sm:p-6 space-y-3 print-clean">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          How It Works — {tool.formulaTitle}
        </h2>
        <div className="rounded-lg bg-slate-50 dark:bg-[#0B0F17] border border-slate-200/80 dark:border-slate-800 px-4 py-3 font-mono text-xs sm:text-sm text-slate-800 dark:text-slate-200 overflow-x-auto">
          {tool.formulaExpression}
        </div>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 max-w-3xl">
          {tool.formulaExplanation}
        </p>
      </section>

      {/* FAQ Accordion (synced with FAQPage JSON-LD) */}
      <section className="no-print rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Frequently Asked Questions
          </h2>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {tool.faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-slate-50/70 dark:hover:bg-[#192231] transition-colors"
                >
                  <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {faq.q}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="px-5 pb-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400 max-w-3xl">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Related Calculators Strip */}
      {relatedTools.length > 0 && (
        <section className="no-print space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Related Calculators
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {relatedTools.map((rel) => (
              <button
                key={rel.slug}
                type="button"
                onClick={() => onNavigate(rel.slug)}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-4 text-left hover:border-blue-400 dark:hover:border-blue-600 transition-colors"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                    {rel.shortTitle}
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {rel.description}
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400">
                  Open tool <ArrowRight className="h-3 w-3" />
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
