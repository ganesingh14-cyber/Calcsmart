import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  IndianRupee,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  CATEGORIES,
  TOOLS,
  getToolsByCategory,
  searchTools,
  type CategoryId,
} from '../data/catalog';
import { UI_COPY, type LangCode } from '../data/i18n';
import { ToolIcon } from './ToolIcon';

interface HomePageProps {
  lang: LangCode;
  onNavigate: (slug: string) => void;
}

const QUICK_LAUNCH = [
  { label: 'Income Tax', slug: '/tax/income-tax-calculator/' },
  { label: 'Home Loan EMI', slug: '/loans/home-loan-emi-calculator/' },
  { label: 'SIP', slug: '/investments/sip-calculator/' },
  { label: 'Gold Price', slug: '/daily/gold-jewellery-price-calculator/' },
  { label: 'CTC to In-Hand', slug: '/tax/ctc-to-in-hand-salary-calculator/' },
  { label: 'Land Converter', slug: '/property/land-area-converter/' },
];

const SPOTLIGHT_SLUGS = [
  '/daily/gold-jewellery-price-calculator/',
  '/property/stamp-duty-calculator/',
  '/property/land-area-converter/',
  '/education/cgpa-to-percentage-calculator/',
];

const CAT_ACCENT: Record<
  CategoryId,
  { iconBg: string; hoverBorder: string; linkText: string; topBar: string }
> = {
  tax: {
    iconBg: 'bg-indigo-100/90 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
    hoverBorder: 'hover:border-indigo-400 dark:hover:border-indigo-500',
    linkText: 'text-indigo-700 dark:text-indigo-400',
    topBar: 'from-indigo-500 to-blue-500',
  },
  loans: {
    iconBg: 'bg-emerald-100/90 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
    hoverBorder: 'hover:border-emerald-400 dark:hover:border-emerald-500',
    linkText: 'text-emerald-700 dark:text-emerald-400',
    topBar: 'from-emerald-500 to-teal-500',
  },
  investments: {
    iconBg: 'bg-violet-100/90 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
    hoverBorder: 'hover:border-violet-400 dark:hover:border-violet-500',
    linkText: 'text-violet-700 dark:text-violet-400',
    topBar: 'from-violet-500 to-fuchsia-500',
  },
  property: {
    iconBg: 'bg-amber-100/90 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    hoverBorder: 'hover:border-amber-400 dark:hover:border-amber-500',
    linkText: 'text-amber-700 dark:text-amber-400',
    topBar: 'from-amber-500 to-orange-500',
  },
  daily: {
    iconBg: 'bg-rose-100/90 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
    hoverBorder: 'hover:border-rose-400 dark:hover:border-rose-500',
    linkText: 'text-rose-700 dark:text-rose-400',
    topBar: 'from-rose-500 to-pink-500',
  },
  education: {
    iconBg: 'bg-sky-100/90 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
    hoverBorder: 'hover:border-sky-400 dark:hover:border-sky-500',
    linkText: 'text-sky-700 dark:text-sky-400',
    topBar: 'from-sky-500 to-cyan-500',
  },
};

export function HomePage({ lang, onNavigate }: HomePageProps) {
  const copy = UI_COPY[lang];
  const [query, setQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [expandedCats, setExpandedCats] = useState<Partial<Record<CategoryId, boolean>>>({});
  const searchWrapRef = useRef<HTMLDivElement | null>(null);

  const results = useMemo(() => searchTools(query), [query]);
  const popularTools = useMemo(() => TOOLS.filter((t) => t.popular).slice(0, 8), []);
  const spotlightTools = useMemo(
    () => SPOTLIGHT_SLUGS.map((s) => TOOLS.find((t) => t.slug === s)).filter((t): t is NonNullable<typeof t> => Boolean(t)),
    []
  );

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setShowDropdown(true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && results[activeIdx]) {
      e.preventDefault();
      setShowDropdown(false);
      onNavigate(results[activeIdx].slug);
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
    }
  };

  return (
    <div className="space-y-14 sm:space-y-16">
      {/* 1. Hero Section */}
      <section className="pt-4 sm:pt-8 text-center max-w-3xl mx-auto space-y-6">
        <div className="space-y-3">
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.12] text-balance bg-gradient-to-r from-indigo-900 via-blue-700 to-emerald-700 dark:from-white dark:via-sky-200 dark:to-emerald-300 bg-clip-text text-transparent">
            {copy.heroTitle}
          </h1>
          <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 max-w-xl mx-auto leading-relaxed">
            {copy.heroSub}
          </p>
        </div>

        {/* Oversized Instant Search Bar */}
        <div ref={searchWrapRef} className="relative mx-auto max-w-2xl text-left">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-4 h-5 w-5 text-slate-400" />
            <input
              type="text"
              value={query}
              onFocus={() => setShowDropdown(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowDropdown(true);
              }}
              onKeyDown={handleKeyDown}
              placeholder={copy.searchPlaceholder}
              aria-label="Search calculators"
              className="h-14 w-full rounded-xl border border-indigo-200/80 dark:border-slate-700/90 bg-white/90 dark:bg-[#111726]/85 backdrop-blur-md pl-12 pr-4 text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 dark:focus:border-sky-400 transition-all"
            />
          </div>

          {showDropdown && (
            <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131924] shadow-lg overflow-hidden">
              {results.length === 0 ? (
                <div className="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  No calculator matched &ldquo;{query}&rdquo;. Try Income Tax, SIP, Gold, or Bigha.
                </div>
              ) : (
                <ul className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
                  {results.map((tool, idx) => (
                    <li key={tool.slug}>
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIdx(idx)}
                        onClick={() => {
                          setShowDropdown(false);
                          onNavigate(tool.slug);
                        }}
                        className={[
                          'flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors',
                          idx === activeIdx
                            ? 'bg-blue-50/70 dark:bg-blue-950/40'
                            : 'hover:bg-slate-50 dark:hover:bg-[#1A2232]',
                        ].join(' ')}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-[#0E141F] text-slate-700 dark:text-slate-300">
                            <ToolIcon iconKey={tool.iconKey} />
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                              {tool.title}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {tool.description}
                            </div>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Quick-Launch Shortcuts */}
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs sm:text-[13px] text-slate-600 dark:text-slate-400">
          <span className="text-slate-400 dark:text-slate-500">Popular:</span>
          {QUICK_LAUNCH.map((item, idx) => (
            <span key={item.slug} className="inline-flex items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate(item.slug)}
                className="font-medium text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap"
              >
                {item.label}
              </button>
              {idx < QUICK_LAUNCH.length - 1 && (
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                  ·
                </span>
              )}
            </span>
          ))}
        </div>
      </section>

      {/* 2. Most Popular Tools Grid (4x2) */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {copy.popularTitle}
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {popularTools.length} featured tools
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {popularTools.map((tool) => {
            const accent = CAT_ACCENT[tool.category];
            return (
              <button
                key={tool.slug}
                type="button"
                onClick={() => onNavigate(tool.slug)}
                className={`group flex flex-col justify-between rounded-xl border border-white/80 dark:border-slate-800/90 bg-white/85 dark:bg-[#111827]/80 backdrop-blur-md p-5 text-left shadow-xs ${accent.hoverBorder} transition-all`}
              >
                <div>
                  <div className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${accent.iconBg} transition-colors`}>
                    <ToolIcon iconKey={tool.iconKey} className="h-[18px] w-[18px]" />
                  </div>
                  <h3 className="mt-4 text-[15px] font-semibold text-slate-900 dark:text-slate-100 group-hover:text-indigo-700 dark:group-hover:text-sky-300 transition-colors">
                    {tool.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400 line-clamp-2">
                    {tool.description}
                  </p>
                </div>
                <div className={`mt-4 flex items-center justify-between text-xs font-medium ${accent.linkText}`}>
                  <span>Open calculator</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. India Niche Spotlight Band */}
      <section className="rounded-2xl border border-amber-200/70 dark:border-indigo-800/60 bg-gradient-to-br from-amber-50/90 via-rose-50/75 to-indigo-50/90 dark:from-[#1f192d]/85 dark:via-[#161c33]/85 dark:to-[#0f242c]/85 backdrop-blur-md px-5 py-7 sm:px-8 sm:py-8 space-y-5 shadow-xs">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              {copy.spotlightTitle}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              Tailored specifically for Indian bills, property registrations, regional land measurements, and university grading.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {spotlightTools.map((tool) => {
            const accent = CAT_ACCENT[tool.category];
            return (
              <button
                key={tool.slug}
                type="button"
                onClick={() => onNavigate(tool.slug)}
                className={`group flex flex-col justify-between rounded-xl border border-white/80 dark:border-slate-700/70 bg-white/85 dark:bg-[#111827]/80 backdrop-blur-sm p-4 text-left ${accent.hoverBorder} transition-colors`}
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-amber-700 dark:group-hover:text-amber-300 transition-colors">
                    {tool.title}
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {tool.ruleVersion}
                  </p>
                </div>
                <span className={`mt-3 inline-flex items-center gap-1 text-xs font-medium ${accent.linkText}`}>
                  Launch <ArrowRight className="h-3 w-3" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Browse by Category (6 blocks, top 4 tools + View all) */}
      <section className="space-y-5">
        <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {copy.categoriesTitle}
        </h2>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((cat) => {
            const allInCat = getToolsByCategory(cat.id, false);
            const isExpanded = Boolean(expandedCats[cat.id]);
            const visibleTools = isExpanded ? allInCat : allInCat.slice(0, 4);
            const accent = CAT_ACCENT[cat.id];
            return (
              <div
                key={cat.id}
                className={`flex flex-col overflow-hidden rounded-xl border border-white/80 dark:border-slate-800/90 bg-white/85 dark:bg-[#111827]/80 backdrop-blur-md shadow-xs ${accent.hoverBorder} transition-colors`}
              >
                <div className={`h-1 w-full bg-gradient-to-r ${accent.topBar}`} />
                <div className="flex flex-col flex-1 p-5">
                  <div className="border-b border-slate-100 dark:border-slate-800 pb-3 mb-3">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {cat.label}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      {cat.description}
                    </p>
                  </div>

                  <ul className="space-y-1 flex-1">
                    {visibleTools.map((tool) => (
                      <li key={tool.slug}>
                        <button
                          type="button"
                          onClick={() => onNavigate(tool.slug)}
                          className="group flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-[13px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-[#1A2232] hover:text-slate-900 dark:hover:text-white transition-colors"
                        >
                          <span className="truncate">{tool.shortTitle}</span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-300 dark:text-slate-600 group-hover:text-slate-700 dark:group-hover:text-slate-200 transition-colors" />
                        </button>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    {allInCat.length > 4 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedCats((prev) => ({ ...prev, [cat.id]: !isExpanded }))
                        }
                        className={`inline-flex items-center gap-1 text-xs font-medium ${accent.linkText} hover:underline`}
                      >
                        {isExpanded ? 'Show fewer' : `${copy.viewAll} (${allInCat.length})`}
                        {!isExpanded && <ArrowRight className="h-3 w-3" />}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onNavigate(cat.href)}
                        className={`inline-flex items-center gap-1 text-xs font-medium ${accent.linkText} hover:underline`}
                      >
                        {copy.viewAll} <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Trust & Privacy Strip (3-column) */}
      <section className="border-t border-slate-200/70 dark:border-slate-800/80 pt-10">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100/90 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="h-[18px] w-[18px]" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {copy.trust1}
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Salary, tax, and property values never leave your device. Zero accounts or tracking.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-100/90 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300">
              <CalendarCheck className="h-[18px] w-[18px]" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {copy.trust2}
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Covers New vs. Old regime slabs, Section 87A rebate, capital gains, PPF &amp; SSY rates.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100/90 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300">
              <IndianRupee className="h-[18px] w-[18px]" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {copy.trust3}
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Native en-IN formatting across every slider, donut chart, PDF print, and CSV export.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
