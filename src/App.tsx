/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Menu,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import type { AngleUnit, HistoryItem, TapeEntry } from './types';
import {
  CATEGORIES,
  NAV_GROUPS,
  findToolBySlug,
  getToolsByCategory,
  type NavGroupId,
  type ToolDefinition,
} from './data/catalog';
import { LANG_OPTIONS, type LangCode } from './data/i18n';
import {
  loadHistory,
  loadTape,
  loadTheme,
  saveHistory,
  saveTape,
  saveTheme,
} from './utils/storage';
import { HomePage } from './components/HomePage';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { InfoModal, type InfoModalType } from './components/InfoModal';
import { ScientificCalculator } from './components/ScientificCalculator';
import { HistoryView } from './components/HistoryView';
import { Toast } from './components/Toast';
import { ToolPageShell } from './components/ToolPageShell';
import {
  CTCToInHandCalculator,
  CapitalGainsCalculator,
  HRACalculator,
  IncomeTaxCalculator,
  RentReceiptGenerator,
} from './components/calculators/TaxCalculators';
import {
  BrokerageCalculator,
  EMICalculator,
  FDCalculator,
  NPSCalculator,
  PPFCalculator,
  PrepaymentCalculator,
  RDCalculator,
  SIPCalculator,
  SSYCalculator,
  SWPCalculator,
} from './components/calculators/LoanInvestmentCalculators';
import {
  AgeDateDiffCalculator,
  AttendanceCalculator,
  CGPACalculator,
  ElectricityBillCalculator,
  EVvsPetrolCalculator,
  GoldJewelleryCalculator,
  GSTCalculator,
  LandAreaConverter,
  StampDutyCalculator,
  WeddingBudgetCalculator,
} from './components/calculators/PropertyDailyEduCalculators';

function normalizePath(path: string): string {
  if (!path || path === '/') return '/';
  const cleaned = path.split('?')[0].split('#')[0];
  return cleaned.endsWith('/') ? cleaned : `${cleaned}/`;
}

export default function App() {
  const [route, setRoute] = useState<string>(() => normalizePath(window.location.pathname));
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [lang, setLang] = useState<LangCode>(() => {
    try {
      const saved = localStorage.getItem('calcsmart_lang') as LangCode | null;
      if (saved && ['EN', 'HI', 'TA', 'TE'].includes(saved)) return saved;
    } catch {
      // ignore
    }
    return 'EN';
  });

  const [openMenu, setOpenMenu] = useState<NavGroupId | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<InfoModalType>(null);
  const [tape, setTape] = useState<TapeEntry[]>(() => loadTape());
  const [history, setHistory] = useState<HistoryItem[]>(() => loadHistory());
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const navRef = useRef<HTMLDivElement | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const navigate = useCallback((slug: string) => {
    const next = normalizePath(slug);
    if (next !== normalizePath(window.location.pathname)) {
      window.history.pushState({}, '', next);
    }
    setRoute(next);
    setOpenMenu(null);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(normalizePath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem('calcsmart_lang', lang);
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    saveTape(tape);
  }, [tape]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  // Global Cmd+K / Ctrl+K shortcut for instant search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Close mega-menu on outside click
  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const addHistorySnapshot = useCallback(
    (
      type: HistoryItem['type'],
      title: string,
      primaryMetricLabel: string,
      primaryMetricValue: string,
      summary: string
    ) => {
      const item: HistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type,
        title,
        summary,
        primaryMetricLabel,
        primaryMetricValue,
        timestamp: new Date().toISOString(),
        payload: { expression: title, result: primaryMetricValue, angleUnit: 'DEG' as AngleUnit },
      };
      setHistory((prev) => [item, ...prev]);
      notify('Saved to History');
    },
    [notify]
  );

  const activeTool = route !== '/' && route !== '/history/' ? findToolBySlug(route) : undefined;

  const renderCalculator = (tool: ToolDefinition) => {
    const common = {
      tool,
      onNavigate: navigate,
      onNotify: notify,
      onSaveSnapshot: (title: string, label: string, value: string, summary: string) =>
        addHistorySnapshot(tool.category === 'loans' ? 'loan' : 'mortgage', title, label, value, summary),
    };

    switch (tool.id) {
      case 'income-tax':
        return <IncomeTaxCalculator key={tool.slug} {...common} />;
      case 'ctc-in-hand':
        return <CTCToInHandCalculator key={tool.slug} {...common} />;
      case 'hra':
        return <HRACalculator key={tool.slug} {...common} />;
      case 'rent-receipt':
        return <RentReceiptGenerator key={tool.slug} {...common} />;
      case 'capital-gains':
        return <CapitalGainsCalculator key={tool.slug} {...common} />;
      case 'home-loan-emi':
      case 'car-loan-emi':
      case 'personal-loan-emi':
        return <EMICalculator key={tool.slug} {...common} />;
      case 'home-loan-prepayment':
        return <PrepaymentCalculator key={tool.slug} {...common} />;
      case 'fd':
        return <FDCalculator key={tool.slug} {...common} />;
      case 'rd':
        return <RDCalculator key={tool.slug} {...common} />;
      case 'sip':
      case 'step-up-sip':
        return <SIPCalculator key={tool.slug} {...common} />;
      case 'swp':
        return <SWPCalculator key={tool.slug} {...common} />;
      case 'ppf':
        return <PPFCalculator key={tool.slug} {...common} />;
      case 'nps':
        return <NPSCalculator key={tool.slug} {...common} />;
      case 'ssy':
        return <SSYCalculator key={tool.slug} {...common} />;
      case 'brokerage':
        return <BrokerageCalculator key={tool.slug} {...common} />;
      case 'stamp-duty':
      case 'stamp-duty-mh':
      case 'stamp-duty-tn':
      case 'stamp-duty-ka':
        return <StampDutyCalculator key={tool.slug} {...common} />;
      case 'land-converter':
      case 'cent-to-sqft':
      case 'bigha-to-acre':
      case 'guntha-to-sqft':
        return <LandAreaConverter key={tool.slug} {...common} />;
      case 'gold-gst':
        return <GoldJewelleryCalculator key={tool.slug} {...common} />;
      case 'gst':
        return <GSTCalculator key={tool.slug} {...common} />;
      case 'ev-vs-petrol':
        return <EVvsPetrolCalculator key={tool.slug} {...common} />;
      case 'electricity':
      case 'tneb':
      case 'bescom':
        return <ElectricityBillCalculator key={tool.slug} {...common} />;
      case 'cgpa':
      case 'cgpa-cbse':
      case 'cgpa-anna':
      case 'cgpa-vtu':
        return <CGPACalculator key={tool.slug} {...common} />;
      case 'attendance':
        return <AttendanceCalculator key={tool.slug} {...common} />;
      case 'age-diff':
        return <AgeDateDiffCalculator key={tool.slug} {...common} />;
      case 'wedding-budget':
        return <WeddingBudgetCalculator key={tool.slug} {...common} />;
      case 'scientific':
        return (
          <ToolPageShell
            tool={tool}
            onNavigate={navigate}
            shareSummary="CalcSmart Scientific Calculator — Trigonometry, logs, factorials & exportable calculation tape."
          >
            <ScientificCalculator
              tape={tape}
              onTapeChange={setTape}
              onNotify={notify}
              onSaveHistory={(expression, result, angleUnit) =>
                addHistorySnapshot('scientific', expression, 'Result', result, `Evaluated in ${angleUnit} mode`)
              }
            />
          </ToolPageShell>
        );
      default:
        return <HomePage lang={lang} onNavigate={navigate} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col text-slate-900 dark:text-slate-100 transition-colors duration-150">
      {/* Sticky Top Navigation Bar */}
      <header
        ref={navRef}
        className="sticky top-0 z-40 h-14 border-b border-slate-200/70 dark:border-slate-800/80 bg-white/75 dark:bg-[#0b1020]/75 backdrop-blur-md"
      >
        <div className="mx-auto flex h-full max-w-[1240px] items-center justify-between gap-4 px-4 sm:px-6">
          {/* Left: CalcSmart wordmark + crisp IN mark */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-baseline gap-1.5 whitespace-nowrap shrink-0 focus:outline-none"
          >
            <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-indigo-700 via-blue-600 to-emerald-600 dark:from-indigo-400 dark:via-sky-400 dark:to-emerald-400 bg-clip-text text-transparent">
              CalcSmart
            </span>
            <span className="text-[11px] font-mono font-semibold text-amber-600 dark:text-amber-400">
              IN
            </span>
          </button>

          {/* Center: 5 Mega-Menu Categories */}
          <nav aria-label="Calculator categories" className="hidden lg:flex items-center gap-1">
            {NAV_GROUPS.map((group) => {
              const isOpen = openMenu === group.id;
              return (
                <div key={group.id} className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenMenu(isOpen ? null : group.id)}
                    aria-expanded={isOpen}
                    className={[
                      'inline-flex h-9 items-center gap-1 rounded-lg px-3 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors',
                      isOpen
                        ? 'bg-slate-100 dark:bg-[#1A2232] text-slate-900 dark:text-slate-50'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-[#131924] hover:text-slate-900 dark:hover:text-slate-50',
                    ].join(' ')}
                  >
                    {group.label}
                    <ChevronDown
                      className={`h-3.5 w-3.5 opacity-60 transition-transform duration-150 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="absolute left-0 top-[calc(100%+8px)] w-72 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131924] p-2 shadow-xl">
                      <ul className="space-y-0.5">
                        {group.slugs.map((slug) => {
                          if (slug === '/history/') {
                            return (
                              <li key={slug}>
                                <button
                                  type="button"
                                  onClick={() => navigate('/history/')}
                                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1E2738]"
                                >
                                  <span>Saved History &amp; Exports</span>
                                  {history.length > 0 && (
                                    <span className="font-mono text-[11px] text-slate-400">
                                      {history.length}
                                    </span>
                                  )}
                                </button>
                              </li>
                            );
                          }
                          const tool = findToolBySlug(slug);
                          if (!tool) return null;
                          return (
                            <li key={slug}>
                              <button
                                type="button"
                                onClick={() => navigate(tool.slug)}
                                className="flex w-full flex-col rounded-lg px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-[#1E2738] transition-colors"
                              >
                                <span className="text-[13px] font-medium text-slate-900 dark:text-slate-100">
                                  {tool.shortTitle}
                                </span>
                                <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                  {tool.ruleVersion}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Right: Search, Language Toggle, Dark Mode, Mobile Menu */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search calculators"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#131924] px-2.5 sm:px-3 text-xs text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700 transition-colors whitespace-nowrap"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search</span>
              <span className="hidden xl:inline font-mono text-[10px] text-slate-400">⌘K</span>
            </button>

            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => setLang(e.target.value as LangCode)}
              className="hidden sm:block h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] px-2 text-xs font-mono font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-600"
            >
              {LANG_OPTIONS.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.native}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1E2738] transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] text-slate-700 dark:text-slate-200"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-x-0 top-14 bottom-0 z-40 overflow-y-auto bg-white dark:bg-[#0B0F17] border-t border-slate-200 dark:border-slate-800 px-4 py-5 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <span className="text-xs font-medium text-slate-500">Language</span>
              <div className="inline-flex rounded-lg bg-slate-100 dark:bg-[#131924] p-0.5">
                {LANG_OPTIONS.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => setLang(l.code)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium ${
                      lang === l.code
                        ? 'bg-white dark:bg-[#1E2738] text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    {l.native}
                  </button>
                ))}
              </div>
            </div>

            {NAV_GROUPS.map((group) => (
              <div key={group.id} className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {group.label}
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                  {group.slugs.map((slug) => {
                    if (slug === '/history/') {
                      return (
                        <li key={slug}>
                          <button
                            type="button"
                            onClick={() => navigate('/history/')}
                            className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#131924]"
                          >
                            Saved History ({history.length})
                          </button>
                        </li>
                      );
                    }
                    const tool = findToolBySlug(slug);
                    if (!tool) return null;
                    return (
                      <li key={slug}>
                        <button
                          type="button"
                          onClick={() => navigate(tool.slug)}
                          className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#131924]"
                        >
                          {tool.shortTitle}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 sm:px-6 py-8 sm:py-10">
        {route === '/history/' ? (
          <HistoryView
            items={history}
            onDelete={(id) => {
              setHistory((prev) => prev.filter((item) => item.id !== id));
              notify('Deleted saved record');
            }}
            onClearAll={() => setHistory([])}
            onRestore={() => navigate('/')}
            onNavigate={(tab) => {
              if (tab === 'mortgage') navigate('/loans/home-loan-emi-calculator/');
              else if (tab === 'loan') navigate('/loans/car-loan-emi-calculator/');
              else if (tab === 'scientific') navigate('/daily/scientific-calculator/');
              else navigate('/history/');
            }}
            onNotify={notify}
          />
        ) : activeTool ? (
          renderCalculator(activeTool)
        ) : (
          <HomePage lang={lang} onNavigate={navigate} />
        )}
      </main>

      {/* Clean Sitemap Footer */}
      <footer className="border-t border-white/60 dark:border-slate-800/80 bg-white/70 dark:bg-[#0b1020]/70 backdrop-blur-md">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-12 space-y-10">
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-6">
            {CATEGORIES.map((cat) => (
              <div key={cat.id} className="space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {cat.label}
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                  {getToolsByCategory(cat.id, false)
                    .slice(0, 5)
                    .map((t) => (
                      <li key={t.slug}>
                        <button
                          type="button"
                          onClick={() => navigate(t.slug)}
                          className="text-left hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
                        >
                          {t.shortTitle}
                        </button>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-4 border-t border-slate-100 dark:border-slate-800 pt-6 sm:flex-row sm:items-center sm:justify-between text-xs text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="font-semibold text-slate-800 dark:text-slate-200">CalcSmart IN</span>
              <button type="button" onClick={() => setInfoModal('about')} className="hover:text-slate-900 dark:hover:text-slate-100">About</button>
              <button type="button" onClick={() => setInfoModal('disclaimer')} className="hover:text-slate-900 dark:hover:text-slate-100">Disclaimer (Not Financial Advice)</button>
              <button type="button" onClick={() => setInfoModal('privacy')} className="hover:text-slate-900 dark:hover:text-slate-100">Privacy Policy</button>
              <button type="button" onClick={() => setInfoModal('contact')} className="hover:text-slate-900 dark:hover:text-slate-100">Contact</button>
              <button type="button" onClick={() => setInfoModal('suggest')} className="font-medium text-blue-700 dark:text-blue-400 hover:underline">Suggest a Calculator</button>
            </div>
            <div>All calculations run privately in your browser.</div>
          </div>
        </div>
      </footer>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} onSelect={navigate} />
      <InfoModal type={infoModal} onClose={() => setInfoModal(null)} onNotify={notify} />
      <Toast message={toast} />
    </div>
  );
}
