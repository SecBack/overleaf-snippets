import { scanMathStack } from './mathContext';

const END_ENV_RE = /^\\end[ \t]*\{([^}]*)\}/;
const BEGIN_END_RE = /^\\(?:begin|end)(?![a-zA-Z])/;
const NEXT_BRACE_RE = /^(?:\[[^\]]+\])?(?:[_^])?\{([ \t]*)/;
const CLOSING_DELIM_RE =
  /^(?:[}\])]|\\\}|\\(?:rangle|rfloor|rceil)(?![a-zA-Z])|\\right(?:\.|[)\]|]|\\\}|\\(?:rangle|rfloor|rceil)(?![a-zA-Z])))/;

// Enter a `{`, `_{`, `^{`, or `[...]{` bracket at `pos` (plus `(`, `[`, `\{` when `allowParen`), or return `pos`.
function enterBracket(doc: string, pos: number, allowParen: boolean): number {
  const brace = NEXT_BRACE_RE.exec(doc.slice(pos));
  if (brace) {
    const openEnd = pos + brace[0].length;
    const spaces = brace[1] ?? '';
    // Center in empty spaced `{  }` when followed immediately by `}`, otherwise land right after `{`.
    return doc[openEnd] === '}' ? openEnd - spaces.length + Math.floor(spaces.length / 2) : openEnd - spaces.length;
  }
  if (!allowParen) return pos;
  if (doc.startsWith('\\{', pos)) return pos + 2;
  const ch = doc.charAt(pos);
  return ch === '(' || ch === '[' ? pos + 1 : pos;
}

// Match a closing delimiter at `s` and enter any immediately following `{` / `_{` / `^{` script group.
function matchDelimiterAt(doc: string, s: number): number | null {
  const match = CLOSING_DELIM_RE.exec(doc.slice(s));
  return match ? enterBracket(doc, s + match[0].length, false) : null;
}

// Return true when `pos` starts a boundary where a contiguous non-space math word must stop.
function isWordStop(doc: string, pos: number): boolean {
  const ch = doc.charAt(pos);
  if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || '{}()[]$&'.includes(ch)) return true;
  // Stop before `_{` / `^{` so braced scripts jump inside `{|}`, while bare `x_i` reads as one word.
  if ((ch === '_' || ch === '^') && doc.charAt(pos + 1) === '{') return true;
  if (ch !== '\\') return false;
  const next = doc.charAt(pos + 1);
  if (next === '\\' || next === ')' || next === ']' || next === '{') return true;
  return CLOSING_DELIM_RE.test(doc.slice(pos)) || BEGIN_END_RE.test(doc.slice(pos));
}

// Read the end offset of a contiguous non-space math word (e.g., `x_i`, `2\pi`, `-`) at `pos`, or -1.
function readWordEnd(doc: string, pos: number): number {
  let end = pos;
  while (end < doc.length && !isWordStop(doc, end)) {
    const next = doc.charAt(end + 1);
    // Keep two-char escaped symbols (like `\_` or `\,`) intact without crossing whitespace or EOF.
    end += doc.charAt(end) === '\\' && next !== '' && !/[a-zA-Z\s]/.test(next) ? 2 : 1;
  }
  return end > pos ? end : -1;
}

// Advance from `pos` past horizontal spaces to the next delimiter exit, word end, or bracket interior.
function walkMathToken(doc: string, pos: number): number | null {
  let s = pos;
  while (s < doc.length && (doc[s] === ' ' || doc[s] === '\t')) s++;
  if (s >= doc.length) return null;

  const delimExit = matchDelimiterAt(doc, s);
  if (delimExit !== null) return delimExit;

  const wordEnd = readWordEnd(doc, s);
  if (wordEnd !== -1) return enterBracket(doc, wordEnd, true);

  const bracket = enterBracket(doc, s, true);
  return bracket > s ? bracket : null;
}

// Walk to the next word, bracket, or closing delimiter inside math mode or `\text{...}`.
export function findMathGroupExit(doc: string, pos: number): number | null {
  if (pos < 0 || pos >= doc.length) return null;
  const { mode, inComment, topFrame } = scanMathStack(doc, pos);
  if (inComment || !topFrame || (mode === 'text' && topFrame.kind !== 'textCmd')) return null;
  return walkMathToken(doc, pos);
}

// Jump past the outer math block closing delimiter (`$`, `$$`, `\)`, `\]`, `\end{...}`), or null.
export function findMathBlockExit(doc: string, pos: number): number | null {
  if (pos < 0 || pos >= doc.length) return null;
  const { mode, inComment, topFrame } = scanMathStack(doc, pos);
  if (inComment || mode === 'text' || !topFrame) return null;

  let k = pos;
  while (k < doc.length && (doc[k] === ' ' || doc[k] === '\t' || doc[k] === '\n' || doc[k] === '\r')) k++;
  if (k >= doc.length) return null;

  if (topFrame.kind === 'inlineDollar') return doc[k] === '$' && doc[k + 1] !== '$' ? k + 1 : null;
  if (topFrame.kind === 'displayDollar') return doc.startsWith('$$', k) ? k + 2 : null;
  if (topFrame.kind === 'inlineParen') return doc.startsWith('\\)', k) ? k + 2 : null;
  if (topFrame.kind === 'displayBracket') return doc.startsWith('\\]', k) ? k + 2 : null;
  if (topFrame.kind === 'env') {
    const match = END_ENV_RE.exec(doc.slice(k));
    return match && match[1]?.trim() === topFrame.envName ? k + match[0].length : null;
  }
  return null;
}

// Return the cursor offset right after an enclosing closing bracket or math block delimiter, or null.
export function findMathExitOffset(doc: string, pos: number): number | null {
  return findMathGroupExit(doc, pos) ?? findMathBlockExit(doc, pos);
}
