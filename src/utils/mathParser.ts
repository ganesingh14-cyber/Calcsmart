import type { AngleUnit } from '../types';

/**
 * Safe recursive-descent mathematical expression evaluator.
 * Never uses eval() or Function().
 */

type TokenType = 'NUMBER' | 'IDENT' | 'OP' | 'LPAREN' | 'RPAREN' | 'COMMA' | 'EOF';

interface Token {
  type: TokenType;
  value: string;
}

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  π: Math.PI,
  e: Math.E,
  phi: (1 + Math.sqrt(5)) / 2,
  φ: (1 + Math.sqrt(5)) / 2,
};

function toRadians(x: number, unit: AngleUnit): number {
  if (unit === 'DEG') return (x * Math.PI) / 180;
  if (unit === 'GRAD') return (x * Math.PI) / 200;
  return x;
}

function fromRadians(rad: number, unit: AngleUnit): number {
  if (unit === 'DEG') return (rad * 180) / Math.PI;
  if (unit === 'GRAD') return (rad * 200) / Math.PI;
  return rad;
}

function cleanTrigZero(v: number): number {
  if (Math.abs(v) < 1e-12) return 0;
  return v;
}

function factorial(n: number): number {
  if (!Number.isFinite(n) || n < 0 || Math.floor(n) !== n) {
    throw new Error('Factorial requires a non-negative integer');
  }
  if (n > 170) throw new Error('Overflow (n > 170)');
  let acc = 1;
  for (let i = 2; i <= n; i++) acc *= i;
  return acc;
}

function nCr(n: number, r: number): number {
  if (n < 0 || r < 0 || Math.floor(n) !== n || Math.floor(r) !== r || r > n) {
    throw new Error('Invalid nCr arguments');
  }
  if (r > n - r) r = n - r;
  let result = 1;
  for (let i = 1; i <= r; i++) {
    result = (result * (n - r + i)) / i;
  }
  return result;
}

function nPr(n: number, r: number): number {
  if (n < 0 || r < 0 || Math.floor(n) !== n || Math.floor(r) !== r || r > n) {
    throw new Error('Invalid nPr arguments');
  }
  let result = 1;
  for (let i = 0; i < r; i++) result *= n - i;
  return result;
}

function tokenize(input: string, ansValue: number): Token[] {
  const normalized = input
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/√/g, 'sqrt')
    .replace(/∛/g, 'cbrt')
    .replace(/\s+/g, '');

  const raw: Token[] = [];
  let i = 0;

  while (i < normalized.length) {
    const ch = normalized[i];

    // Numbers including scientific notation (e.g. 1.5e-3 or 2E+4)
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < normalized.length && /[0-9.]/.test(normalized[i])) {
        numStr += normalized[i++];
      }
      if (
        i < normalized.length &&
        (normalized[i] === 'E' || (normalized[i] === 'e' && /[0-9+-]/.test(normalized[i + 1] ?? '')))
      ) {
        numStr += normalized[i++];
        if (i < normalized.length && (normalized[i] === '+' || normalized[i] === '-')) {
          numStr += normalized[i++];
        }
        while (i < normalized.length && /[0-9]/.test(normalized[i])) {
          numStr += normalized[i++];
        }
      }
      if (numStr === '.' || Number.isNaN(Number(numStr))) {
        throw new Error('Invalid number');
      }
      raw.push({ type: 'NUMBER', value: numStr });
      continue;
    }

    // Identifiers (functions, constants, ans, mod, nCr, nPr)
    if (/[a-zA-Zπφ]/.test(ch)) {
      let ident = '';
      while (i < normalized.length && /[a-zA-Zπφ0-9_]/.test(normalized[i])) {
        // Keep trailing digits only for known names like log10/log2
        if (/[0-9]/.test(normalized[i]) && ident !== 'log') break;
        ident += normalized[i++];
      }
      const lower = ident.toLowerCase();
      if (lower === 'mod') {
        raw.push({ type: 'OP', value: 'mod' });
      } else if (lower === 'ans') {
        raw.push({ type: 'NUMBER', value: String(ansValue) });
      } else if (lower === 'ncr' || lower === 'c' && raw.length > 0 && raw[raw.length - 1].type === 'NUMBER') {
        raw.push({ type: 'OP', value: 'nCr' });
      } else if (lower === 'npr' || lower === 'p' && raw.length > 0 && raw[raw.length - 1].type === 'NUMBER') {
        raw.push({ type: 'OP', value: 'nPr' });
      } else {
        raw.push({ type: 'IDENT', value: ident });
      }
      continue;
    }

    if (ch === '(') {
      raw.push({ type: 'LPAREN', value: '(' });
      i++;
      continue;
    }
    if (ch === ')') {
      raw.push({ type: 'RPAREN', value: ')' });
      i++;
      continue;
    }
    if (ch === ',') {
      raw.push({ type: 'COMMA', value: ',' });
      i++;
      continue;
    }
    if ('+-*/^!%'.includes(ch)) {
      raw.push({ type: 'OP', value: ch });
      i++;
      continue;
    }

    throw new Error(`Unexpected symbol "${ch}"`);
  }

  // Insert implicit multiplication tokens (e.g., 2pi, 2(3), (2)(3), 2sin(30))
  const tokens: Token[] = [];
  for (let idx = 0; idx < raw.length; idx++) {
    const curr = raw[idx];
    const prev = tokens[tokens.length - 1];
    if (prev) {
      const prevEndsValue =
        prev.type === 'NUMBER' ||
        prev.type === 'RPAREN' ||
        (prev.type === 'OP' && (prev.value === '!' || prev.value === '%')) ||
        (prev.type === 'IDENT' && prev.value.toLowerCase() in CONSTANTS);

      const currStartsValue =
        curr.type === 'LPAREN' || curr.type === 'IDENT' || curr.type === 'NUMBER';

      if (prevEndsValue && currStartsValue) {
        tokens.push({ type: 'OP', value: '*' });
      }
    }
    tokens.push(curr);
  }

  tokens.push({ type: 'EOF', value: '' });
  return tokens;
}

class Parser {
  private pos = 0;
  constructor(
    private tokens: Token[],
    private angleUnit: AngleUnit
  ) {}

  private peek(): Token {
    return this.tokens[this.pos] ?? { type: 'EOF', value: '' };
  }

  private consume(): Token {
    return this.tokens[this.pos++] ?? { type: 'EOF', value: '' };
  }

  parse(): number {
    if (this.peek().type === 'EOF') throw new Error('Enter an expression');
    const result = this.parseExpression();
    if (this.peek().type !== 'EOF') {
      throw new Error('Unexpected trailing input');
    }
    if (!Number.isFinite(result)) {
      throw new Error('Math error (undefined or overflow)');
    }
    return result;
  }

  private parseExpression(): number {
    let left = this.parseTerm();
    while (this.peek().type === 'OP' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.consume().value;
      const right = this.parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  private parseTerm(): number {
    let left = this.parseCombinatorial();
    while (
      this.peek().type === 'OP' &&
      (this.peek().value === '*' || this.peek().value === '/' || this.peek().value === 'mod')
    ) {
      const op = this.consume().value;
      const right = this.parseCombinatorial();
      if (op === '*') left *= right;
      else if (op === '/') {
        if (right === 0) throw new Error('Cannot divide by zero');
        left /= right;
      } else {
        if (right === 0) throw new Error('Cannot modulo by zero');
        left = left % right;
      }
    }
    return left;
  }

  private parseCombinatorial(): number {
    let left = this.parseUnary();
    while (this.peek().type === 'OP' && (this.peek().value === 'nCr' || this.peek().value === 'nPr')) {
      const op = this.consume().value;
      const right = this.parseUnary();
      left = op === 'nCr' ? nCr(left, right) : nPr(left, right);
    }
    return left;
  }

  private parseUnary(): number {
    if (this.peek().type === 'OP' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.consume().value;
      const val = this.parseUnary();
      return op === '-' ? -val : val;
    }
    return this.parsePower();
  }

  private parsePower(): number {
    const base = this.parsePostfix();
    if (this.peek().type === 'OP' && this.peek().value === '^') {
      this.consume();
      const exp = this.parseUnary();
      const val = Math.pow(base, exp);
      if (Number.isNaN(val)) throw new Error('Invalid power domain');
      return val;
    }
    return base;
  }

  private parsePostfix(): number {
    let val = this.parsePrimary();
    while (this.peek().type === 'OP' && (this.peek().value === '!' || this.peek().value === '%')) {
      const op = this.consume().value;
      if (op === '!') val = factorial(val);
      else val = val / 100;
    }
    return val;
  }

  private parsePrimary(): number {
    const tok = this.peek();

    if (tok.type === 'NUMBER') {
      this.consume();
      return Number(tok.value);
    }

    if (tok.type === 'LPAREN') {
      this.consume();
      const val = this.parseExpression();
      if (this.peek().type !== 'RPAREN') {
        throw new Error('Missing closing parenthesis');
      }
      this.consume();
      return val;
    }

    if (tok.type === 'IDENT') {
      this.consume();
      const name = tok.value.toLowerCase();

      if (name in CONSTANTS) {
        return CONSTANTS[name];
      }

      // Function call
      const args: number[] = [];
      if (this.peek().type === 'LPAREN') {
        this.consume();
        if (this.peek().type !== 'RPAREN') {
          args.push(this.parseExpression());
          while (this.peek().type === 'COMMA') {
            this.consume();
            args.push(this.parseExpression());
          }
        }
        if (this.peek().type !== 'RPAREN') {
          throw new Error('Missing closing parenthesis');
        }
        this.consume();
      } else {
        // Allow shorthand like sin 30
        args.push(this.parseUnary());
      }

      return this.callFunction(name, args);
    }

    throw new Error('Incomplete expression');
  }

  private callFunction(name: string, args: number[]): number {
    const need1 = () => {
      if (args.length < 1) throw new Error(`${name}() expects an argument`);
      return args[0];
    };

    switch (name) {
      case 'sin':
        return cleanTrigZero(Math.sin(toRadians(need1(), this.angleUnit)));
      case 'cos':
        return cleanTrigZero(Math.cos(toRadians(need1(), this.angleUnit)));
      case 'tan': {
        const rad = toRadians(need1(), this.angleUnit);
        const c = Math.cos(rad);
        if (Math.abs(c) < 1e-12) throw new Error('Undefined (tan asymptote)');
        return cleanTrigZero(Math.sin(rad) / c);
      }
      case 'asin': {
        const x = need1();
        if (x < -1 || x > 1) throw new Error('asin domain is [-1, 1]');
        return fromRadians(Math.asin(x), this.angleUnit);
      }
      case 'acos': {
        const x = need1();
        if (x < -1 || x > 1) throw new Error('acos domain is [-1, 1]');
        return fromRadians(Math.acos(x), this.angleUnit);
      }
      case 'atan':
        return fromRadians(Math.atan(need1()), this.angleUnit);
      case 'sinh':
        return Math.sinh(need1());
      case 'cosh':
        return Math.cosh(need1());
      case 'tanh':
        return Math.tanh(need1());
      case 'asinh':
        return Math.asinh(need1());
      case 'acosh': {
        const x = need1();
        if (x < 1) throw new Error('acosh domain is [1, ∞)');
        return Math.acosh(x);
      }
      case 'atanh': {
        const x = need1();
        if (x <= -1 || x >= 1) throw new Error('atanh domain is (-1, 1)');
        return Math.atanh(x);
      }
      case 'log':
      case 'log10': {
        const x = need1();
        if (x <= 0) throw new Error('log requires positive input');
        return Math.log10(x);
      }
      case 'log2': {
        const x = need1();
        if (x <= 0) throw new Error('log2 requires positive input');
        return Math.log2(x);
      }
      case 'ln': {
        const x = need1();
        if (x <= 0) throw new Error('ln requires positive input');
        return Math.log(x);
      }
      case 'exp':
        return Math.exp(need1());
      case 'sqrt': {
        const x = need1();
        if (x < 0) throw new Error('sqrt requires non-negative input');
        return Math.sqrt(x);
      }
      case 'cbrt':
        return Math.cbrt(need1());
      case 'abs':
        return Math.abs(need1());
      case 'floor':
        return Math.floor(need1());
      case 'ceil':
        return Math.ceil(need1());
      case 'round':
        return Math.round(need1());
      case 'fact':
        return factorial(need1());
      case 'pow':
        if (args.length < 2) throw new Error('pow(a, b) expects 2 arguments');
        return Math.pow(args[0], args[1]);
      case 'root': {
        if (args.length < 2) throw new Error('root(x, n) expects 2 arguments');
        const [x, n] = args;
        if (n === 0) throw new Error('0th root is undefined');
        if (x < 0 && n % 2 === 0) throw new Error('Even root of negative number');
        return x < 0 ? -Math.pow(-x, 1 / n) : Math.pow(x, 1 / n);
      }
      default:
        throw new Error(`Unknown function "${name}"`);
    }
  }
}

export function evaluateExpression(
  expression: string,
  angleUnit: AngleUnit,
  ansValue = 0
): { value?: number; formatted?: string; error?: string } {
  try {
    const trimmed = expression.trim();
    if (!trimmed) return { error: 'Enter an expression' };
    const tokens = tokenize(trimmed, ansValue);
    const parser = new Parser(tokens, angleUnit);
    const val = parser.parse();
    return { value: val, formatted: formatCalcResult(val) };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Invalid expression' };
  }
}

export function formatCalcResult(value: number): string {
  if (!Number.isFinite(value)) return 'Error';
  if (Object.is(value, -0) || Math.abs(value) < 1e-14) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e12 || abs < 1e-7) {
    return value.toExponential(8).replace(/\.?0+e/, 'e');
  }
  const rounded = Number(value.toPrecision(12));
  return rounded.toString();
}
