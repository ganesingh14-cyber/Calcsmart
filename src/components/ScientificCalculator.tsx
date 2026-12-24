import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, Copy, Delete, Download, RotateCcw, Trash2 } from 'lucide-react';
import type { AngleUnit, TapeEntry } from '../types';
import { evaluateExpression, formatCalcResult } from '../utils/mathParser';
import { exportScientificTapeCsv } from '../utils/export';

interface ScientificCalculatorProps {
  tape: TapeEntry[];
  onTapeChange: (entries: TapeEntry[]) => void;
  initialExpression?: string;
  initialAngleUnit?: AngleUnit;
  onSaveHistory: (expression: string, result: string, angleUnit: AngleUnit) => void;
  onNotify: (msg: string) => void;
}

export function ScientificCalculator({
  tape,
  onTapeChange,
  initialExpression,
  initialAngleUnit,
  onSaveHistory,
  onNotify,
}: ScientificCalculatorProps) {
  const [expression, setExpression] = useState(initialExpression || '');
  const [angleUnit, setAngleUnit] = useState<AngleUnit>(initialAngleUnit || 'DEG');
  const [secondMode, setSecondMode] = useState(false);
  const [lastAns, setLastAns] = useState(0);
  const [memory, setMemory] = useState<number>(0);
  const [hasMemory, setHasMemory] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialExpression !== undefined && initialExpression !== '') {
      setExpression(initialExpression);
      setError(null);
      setJustEvaluated(false);
    }
  }, [initialExpression]);

  useEffect(() => {
    if (initialAngleUnit) setAngleUnit(initialAngleUnit);
  }, [initialAngleUnit]);

  const livePreview = useMemo(() => {
    const trimmed = expression.trim();
    if (!trimmed) return null;
    const res = evaluateExpression(trimmed, angleUnit, lastAns);
    if (res.formatted && !res.error) return res.formatted;
    return null;
  }, [expression, angleUnit, lastAns]);

  const insertToken = useCallback(
    (token: string, isOperator = false) => {
      setError(null);
      setExpression((prev) => {
        if (justEvaluated) {
          setJustEvaluated(false);
          if (isOperator) return `ANS${token}`;
          return token;
        }
        return prev + token;
      });
    },
    [justEvaluated]
  );

  const handleEvaluate = useCallback(() => {
    const trimmed = expression.trim();
    if (!trimmed) return;
    const res = evaluateExpression(trimmed, angleUnit, lastAns);
    if (res.error || res.value === undefined || !res.formatted) {
      setError(res.error || 'Invalid expression');
      return;
    }

    const entry: TapeEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      expression: trimmed,
      result: res.formatted,
      angleUnit,
      timestamp: new Date().toISOString(),
    };

    onTapeChange([entry, ...tape]);
    setLastAns(res.value);
    setExpression(res.formatted);
    setError(null);
    setJustEvaluated(true);
  }, [expression, angleUnit, lastAns, onTapeChange, tape]);

  const handleClear = useCallback(() => {
    setExpression('');
    setError(null);
    setJustEvaluated(false);
  }, []);

  const handleBackspace = useCallback(() => {
    setError(null);
    setJustEvaluated(false);
    setExpression((prev) => prev.slice(0, -1));
  }, []);

  const currentNumericValue = (): number | null => {
    if (!expression.trim()) return lastAns;
    const res = evaluateExpression(expression, angleUnit, lastAns);
    return res.value !== undefined ? res.value : null;
  };

  const handleMemory = (action: 'MC' | 'MR' | 'M+' | 'M-' | 'MS') => {
    if (action === 'MC') {
      setMemory(0);
      setHasMemory(false);
      onNotify('Memory cleared');
      return;
    }
    if (action === 'MR') {
      insertToken(formatCalcResult(memory), false);
      return;
    }
    const val = currentNumericValue();
    if (val === null) {
      setError('Cannot store invalid expression');
      return;
    }
    if (action === 'MS') {
      setMemory(val);
      setHasMemory(true);
      onNotify(`Stored ${formatCalcResult(val)} in memory`);
    } else if (action === 'M+') {
      setMemory((m) => m + val);
      setHasMemory(true);
      onNotify('Added to memory');
    } else if (action === 'M-') {
      setMemory((m) => m - val);
      setHasMemory(true);
      onNotify('Subtracted from memory');
    }
  };

  // Global keyboard handler when scientific tab is visible and not typing in another field
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingNote = target?.dataset?.role === 'note-input';
      const isHeaderSelect = target?.tagName === 'SELECT';
      if (isEditingNote || isHeaderSelect) return;

      // If focused inside the calculator expression input, let browser edit naturally except Enter/Escape
      if (target === inputRef.current) {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleEvaluate();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          handleClear();
        }
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        insertToken(e.key);
      } else if (['+', '-', '*', '/', '^', '%'].includes(e.key)) {
        e.preventDefault();
        insertToken(e.key, true);
      } else if (['.', '(', ')', ',', '!'].includes(e.key)) {
        e.preventDefault();
        insertToken(e.key);
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEvaluate();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleEvaluate, handleClear, handleBackspace, insertToken]);

  const handleCopyValue = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`Copied ${text}`);
    } catch {
      onNotify('Could not access clipboard');
    }
  };

  const handleExportTape = () => {
    if (tape.length === 0) {
      onNotify('No tape entries to export yet');
      return;
    }
    exportScientificTapeCsv(tape);
    onNotify(`Exported ${tape.length} tape entries to CSV`);
  };

  const handleSaveNote = (id: string) => {
    onTapeChange(
      tape.map((item) => (item.id === id ? { ...item, note: noteDraft.trim() || undefined } : item))
    );
    setEditingNoteId(null);
    setNoteDraft('');
  };

  const fnKeyClass =
    'h-11 sm:h-12 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0E141F] text-xs sm:text-[13px] font-medium font-mono text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#192231] active:scale-[0.98] transition-all select-none';
  const numKeyClass =
    'h-11 sm:h-12 rounded-lg border border-slate-200/90 dark:border-slate-700/70 bg-white dark:bg-[#18202E] text-base font-medium font-mono tabular-nums text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#202A3C] active:scale-[0.98] transition-all select-none';
  const opKeyClass =
    'h-11 sm:h-12 rounded-lg border border-blue-200/70 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/35 text-base font-semibold font-mono text-blue-700 dark:text-blue-400 hover:bg-blue-100/80 dark:hover:bg-blue-950/60 active:scale-[0.98] transition-all select-none';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Scientific Calculator
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Trigonometry, logarithms, combinatorics, memory registers, and an exportable calculation tape.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-slate-200/70 dark:bg-[#131924] p-0.5">
            {(['DEG', 'RAD', 'GRAD'] as AngleUnit[]).map((unit) => (
              <button
                key={unit}
                type="button"
                onClick={() => setAngleUnit(unit)}
                className={[
                  'px-3 py-1 rounded-md text-xs font-medium font-mono transition-colors',
                  angleUnit === unit
                    ? 'bg-white dark:bg-[#1E2738] text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200',
                ].join(' ')}
              >
                {unit}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportTape}
            disabled={tape.length === 0}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131924] px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1A2232] disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Export Tape CSV
          </button>
        </div>
      </div>

      {/* 2-Column Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left: Display + Keypad */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-4 sm:p-5 space-y-4">
          {/* Display Well */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-3">
                <span>{angleUnit}</span>
                {hasMemory && (
                  <span className="text-blue-700 dark:text-blue-400">
                    M = {formatCalcResult(memory)}
                  </span>
                )}
                <span>ANS = {formatCalcResult(lastAns)}</span>
              </div>
              <div className="flex items-center gap-1">
                {livePreview && (
                  <button
                    type="button"
                    onClick={() => handleCopyValue(livePreview)}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
                    title="Copy result"
                  >
                    <Copy className="h-3 w-3" />
                    Copy
                  </button>
                )}
                {expression.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      const res = evaluateExpression(expression, angleUnit, lastAns);
                      if (res.formatted && !res.error) {
                        onSaveHistory(expression.trim(), res.formatted, angleUnit);
                      }
                    }}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
                    title="Save to history"
                  >
                    <Bookmark className="h-3 w-3" />
                    Save
                  </button>
                )}
              </div>
            </div>

            <input
              ref={inputRef}
              type="text"
              value={expression}
              onChange={(e) => {
                setExpression(e.target.value);
                setError(null);
                setJustEvaluated(false);
              }}
              placeholder="0"
              aria-label="Calculator expression input"
              className="w-full bg-transparent text-right text-2xl sm:text-3xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50 placeholder:text-slate-300 dark:placeholder:text-slate-700 focus:outline-none"
            />

            <div className="min-h-[22px] text-right font-mono text-sm tabular-nums">
              {error ? (
                <span className="text-rose-600 dark:text-rose-400 font-sans text-xs">{error}</span>
              ) : livePreview && livePreview !== expression.trim() ? (
                <span className="text-slate-500 dark:text-slate-400">= {livePreview}</span>
              ) : (
                <span className="text-slate-400 dark:text-slate-600 text-xs font-sans">
                  Type directly or use keypad · Press Enter to evaluate
                </span>
              )}
            </div>
          </div>

          {/* Memory & Mode Row */}
          <div className="grid grid-cols-6 gap-1.5">
            {(['MC', 'MR', 'M+', 'M-', 'MS'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => handleMemory(m)}
                disabled={m === 'MC' && !hasMemory}
                className="h-8 rounded-md text-[11px] font-mono font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1E2738] disabled:opacity-35 transition-colors"
              >
                {m}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setSecondMode((prev) => !prev)}
              className={[
                'h-8 rounded-md text-[11px] font-mono font-semibold transition-colors',
                secondMode
                  ? 'bg-blue-700 dark:bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1E2738]',
              ].join(' ')}
            >
              2nd
            </button>
          </div>

          {/* Main 5-column Keypad */}
          <div className="grid grid-cols-5 gap-2">
            {/* Row 1 */}
            <button
              type="button"
              onClick={() => insertToken(secondMode ? 'asin(' : 'sin(')}
              className={fnKeyClass}
            >
              {secondMode ? 'sin⁻¹' : 'sin'}
            </button>
            <button
              type="button"
              onClick={() => insertToken(secondMode ? 'acos(' : 'cos(')}
              className={fnKeyClass}
            >
              {secondMode ? 'cos⁻¹' : 'cos'}
            </button>
            <button
              type="button"
              onClick={() => insertToken(secondMode ? 'atan(' : 'tan(')}
              className={fnKeyClass}
            >
              {secondMode ? 'tan⁻¹' : 'tan'}
            </button>
            <button type="button" onClick={() => insertToken('(')} className={fnKeyClass}>
              (
            </button>
            <button type="button" onClick={() => insertToken(')')} className={fnKeyClass}>
              )
            </button>

            {/* Row 2 */}
            <button
              type="button"
              onClick={() => insertToken(secondMode ? 'exp(' : 'ln(')}
              className={fnKeyClass}
            >
              {secondMode ? 'eˣ' : 'ln'}
            </button>
            <button
              type="button"
              onClick={() => insertToken(secondMode ? '10^(' : 'log(')}
              className={fnKeyClass}
            >
              {secondMode ? '10ˣ' : 'log'}
            </button>
            <button
              type="button"
              onClick={() => insertToken(secondMode ? '^3' : '^2', true)}
              className={fnKeyClass}
            >
              {secondMode ? 'x³' : 'x²'}
            </button>
            <button
              type="button"
              onClick={() => insertToken(secondMode ? 'root(' : '^', !secondMode)}
              className={fnKeyClass}
            >
              {secondMode ? 'ⁿ√x' : 'xʸ'}
            </button>
            <button
              type="button"
              onClick={() => insertToken(secondMode ? 'cbrt(' : 'sqrt(')}
              className={fnKeyClass}
            >
              {secondMode ? '∛x' : '√x'}
            </button>

            {/* Row 3 */}
            <button
              type="button"
              onClick={() => insertToken(secondMode ? ' nCr ' : '!', true)}
              className={fnKeyClass}
            >
              {secondMode ? 'nCr' : 'n!'}
            </button>
            <button type="button" onClick={() => insertToken('π')} className={fnKeyClass}>
              π
            </button>
            <button type="button" onClick={() => insertToken('e')} className={fnKeyClass}>
              e
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="h-11 sm:h-12 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-xs sm:text-[13px] font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-100/80 dark:hover:bg-rose-950/55 active:scale-[0.98] transition-all"
            >
              AC
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              aria-label="Backspace"
              className="h-11 sm:h-12 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0E141F] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#192231] active:scale-[0.98] transition-all"
            >
              <Delete className="h-4 w-4" />
            </button>

            {/* Row 4 */}
            <button
              type="button"
              onClick={() => insertToken(secondMode ? ' nPr ' : '1/(', secondMode)}
              className={fnKeyClass}
            >
              {secondMode ? 'nPr' : '1/x'}
            </button>
            <button type="button" onClick={() => insertToken('7')} className={numKeyClass}>
              7
            </button>
            <button type="button" onClick={() => insertToken('8')} className={numKeyClass}>
              8
            </button>
            <button type="button" onClick={() => insertToken('9')} className={numKeyClass}>
              9
            </button>
            <button type="button" onClick={() => insertToken('/', true)} className={opKeyClass}>
              ÷
            </button>

            {/* Row 5 */}
            <button
              type="button"
              onClick={() => insertToken(secondMode ? 'abs(' : ' mod ', secondMode ? false : true)}
              className={fnKeyClass}
            >
              {secondMode ? '|x|' : 'mod'}
            </button>
            <button type="button" onClick={() => insertToken('4')} className={numKeyClass}>
              4
            </button>
            <button type="button" onClick={() => insertToken('5')} className={numKeyClass}>
              5
            </button>
            <button type="button" onClick={() => insertToken('6')} className={numKeyClass}>
              6
            </button>
            <button type="button" onClick={() => insertToken('*', true)} className={opKeyClass}>
              ×
            </button>

            {/* Row 6 */}
            <button
              type="button"
              onClick={() => insertToken(secondMode ? 'sinh(' : 'E', secondMode ? false : true)}
              className={fnKeyClass}
            >
              {secondMode ? 'sinh' : 'EE'}
            </button>
            <button type="button" onClick={() => insertToken('1')} className={numKeyClass}>
              1
            </button>
            <button type="button" onClick={() => insertToken('2')} className={numKeyClass}>
              2
            </button>
            <button type="button" onClick={() => insertToken('3')} className={numKeyClass}>
              3
            </button>
            <button type="button" onClick={() => insertToken('-', true)} className={opKeyClass}>
              −
            </button>

            {/* Row 7 */}
            <button type="button" onClick={() => insertToken('ANS')} className={fnKeyClass}>
              ANS
            </button>
            <button type="button" onClick={() => insertToken('0')} className={numKeyClass}>
              0
            </button>
            <button type="button" onClick={() => insertToken('.')} className={numKeyClass}>
              .
            </button>
            <button
              type="button"
              onClick={() => insertToken(secondMode ? ',' : '%', !secondMode)}
              className={fnKeyClass}
            >
              {secondMode ? ',' : '%'}
            </button>
            <button type="button" onClick={() => insertToken('+', true)} className={opKeyClass}>
              +
            </button>

            {/* Row 8: Full-width Evaluate row with extra useful functions */}
            <button type="button" onClick={() => insertToken('cosh(')} className={fnKeyClass}>
              cosh
            </button>
            <button type="button" onClick={() => insertToken('tanh(')} className={fnKeyClass}>
              tanh
            </button>
            <button type="button" onClick={() => insertToken('log2(')} className={fnKeyClass}>
              log₂
            </button>
            <button
              type="button"
              onClick={handleEvaluate}
              className="col-span-2 h-11 sm:h-12 rounded-lg bg-blue-700 dark:bg-blue-600 text-base font-semibold font-mono text-white hover:bg-blue-800 dark:hover:bg-blue-500 active:scale-[0.98] transition-all"
            >
              =
            </button>
          </div>
        </div>

        {/* Right: Calculation Tape */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] flex flex-col overflow-hidden lg:min-h-[545px] lg:max-h-[615px]">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Calculation Tape
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {tape.length} {tape.length === 1 ? 'entry' : 'entries'}
              </p>
            </div>
            {tape.length > 0 && (
              <div className="flex items-center gap-2">
                {confirmClear ? (
                  <div className="flex items-center gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        onTapeChange([]);
                        setConfirmClear(false);
                        onNotify('Tape cleared');
                      }}
                      className="px-2 py-1 rounded bg-rose-600 text-white font-medium hover:bg-rose-700"
                    >
                      Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                    title="Clear tape"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear
                  </button>
                )}
              </div>
            )}
          </div>

          {tape.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Your tape is empty
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-[240px]">
                Every expression you evaluate is recorded here so you can annotate, reuse, or export to CSV.
              </p>
              <button
                type="button"
                onClick={() => {
                  setExpression('sin(30)^2 + cos(30)^2');
                  setAngleUnit('DEG');
                }}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1E2738]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Try an example
              </button>
            </div>
          ) : (
            <ul className="flex-1 divide-y divide-slate-100 dark:divide-slate-800/80 overflow-y-auto">
              {tape.map((entry) => (
                <li
                  key={entry.id}
                  className="px-5 py-3 hover:bg-slate-50/70 dark:hover:bg-[#192231] transition-colors group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setExpression(entry.expression);
                        setAngleUnit(entry.angleUnit);
                        setError(null);
                        setJustEvaluated(false);
                      }}
                      className="text-left min-w-0 flex-1"
                      title="Load expression"
                    >
                      <div className="font-mono text-xs text-slate-500 dark:text-slate-400 truncate">
                        {entry.expression}
                      </div>
                      <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        = {entry.result}
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0 pt-0.5">
                      <button
                        type="button"
                        onClick={() => handleCopyValue(entry.result)}
                        className="p-1.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Copy result"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onSaveHistory(entry.expression, entry.result, entry.angleUnit)}
                        className="p-1.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Save to history"
                      >
                        <Bookmark className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onTapeChange(tape.filter((t) => t.id !== entry.id))}
                        className="p-1.5 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Delete entry"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-400 dark:text-slate-500">
                    <span>
                      {entry.angleUnit} · {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {editingNoteId === entry.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleSaveNote(entry.id);
                        }}
                        className="flex items-center gap-1 flex-1 max-w-[200px]"
                      >
                        <input
                          type="text"
                          data-role="note-input"
                          autoFocus
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          onBlur={() => handleSaveNote(entry.id)}
                          placeholder="Add note..."
                          className="w-full rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0E141F] px-1.5 py-0.5 text-[11px] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-600"
                        />
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteId(entry.id);
                          setNoteDraft(entry.note || '');
                        }}
                        className="truncate max-w-[180px] hover:text-slate-700 dark:hover:text-slate-300"
                      >
                        {entry.note ? entry.note : 'Add note'}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
