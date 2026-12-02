export interface AutoFractionMatch {
  from: number;
  to: number;
  replacement: string;
}

const CLOSERS: Record<string, string> = {
  ')': '(',
  ']': '[',
  '}': '{',
};

const STOP_CHARS = new Set([' ', '\t', '\n', '\r', '+', '-', '=', ',', ';', '&', '$', '(', '[', '{']);

// Walk backward from a closing `)`, `]`, or `}` to locate its matching opener, ignoring `\{` / `\}`.
function findMatchingOpen(doc: string, closeIdx: number): number {
  const closeChar = doc.charAt(closeIdx);
  const openChar = CLOSERS[closeChar];
  if (!openChar) return -1;
  let depth = 0;
  for (let i = closeIdx; i >= 0; i--) {
    const ch = doc.charAt(i);
    // Skip escaped braces so `\{` or `\}` inside math doesn't throw off delimiter balance.
    if (i > 0 && doc.charAt(i - 1) === '\\' && (ch === '{' || ch === '}')) {
      i--;
      continue;
    }
    if (ch === closeChar) depth++;
    else if (ch === openChar) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

// Check whether an opening `(` belongs to a function call like `\sin(x)` or `f(x)` rather than grouping.
function isPrecededByFunctionName(doc: string, openIdx: number): boolean {
  if (openIdx <= 0) return false;
  return /[a-zA-Z0-9}]/.test(doc.charAt(openIdx - 1));
}

// Match an expression immediately preceding `/` at `cursor` and return a `\frac{numerator}{$0}$1` replacement.
export function matchAutoFraction(doc: string, cursor: number): AutoFractionMatch | null {
  if (cursor < 2 || cursor > doc.length) return null;
  if (doc.charAt(cursor - 1) !== '/') return null;

  const prev = doc.charAt(cursor - 2);
  // Skip `//` (handled by fraction template), `\/`, and whitespace/operators with no preceding numerator.
  if (prev === '/' || prev === '\\' || STOP_CHARS.has(prev)) return null;

  const end = cursor - 1;
  let pos = end - 1;

  // Standalone balanced `(...)` before `/` strips its outer parens: `(a+b)/` -> `\frac{a+b}{$0}$1`.
  if (doc.charAt(pos) === ')') {
    const open = findMatchingOpen(doc, pos);
    if (open === -1) return null;
    if (!isPrecededByFunctionName(doc, open)) {
      const inner = doc.slice(open + 1, pos);
      return { from: open, to: cursor, replacement: `\\frac{${inner}}{$0}$1` };
    }
  }

  // Otherwise scan backward across chained atoms: identifiers, digits, `\commands`, scripts, and groups.
  let start = end;
  while (pos >= 0) {
    const ch = doc.charAt(pos);
    if (ch === ')' || ch === ']' || ch === '}') {
      const open = findMatchingOpen(doc, pos);
      if (open === -1) break;
      start = open;
      pos = open - 1;
      continue;
    }
    if (STOP_CHARS.has(ch) || ch === '/') break;
    // Include the leading backslash of a LaTeX command (e.g., `\alpha/`) and stop there.
    if (ch === '\\') {
      start = pos;
      break;
    }
    if (/[a-zA-Z0-9_.^']/.test(ch)) {
      start = pos;
      pos--;
      continue;
    }
    break;
  }

  if (start >= end) return null;
  const numerator = doc.slice(start, end);
  return { from: start, to: cursor, replacement: `\\frac{${numerator}}{$0}$1` };
}
