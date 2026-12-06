import { scanMathStack } from './mathContext';

const END_ENV_RE = /^\\end[ \t]*\{([^}]*)\}/;
const BEGIN_END_RE = /^\\(?:begin|end)(?![a-zA-Z])/;
const BEGIN_END_BEFORE_RE = /\\(?:begin|end)[ \t]*$/;
const NEXT_BRACE_RE = /^(?:\[[^\]]+\])?(?:[_^])?\{([ \t]*)/;
const CLOSING_DELIM_RE =
  /^(?:[}\])]|\\\}|\\(?:rangle|rfloor|rceil)(?![a-zA-Z])|\\right(?:\.|[)\]|]|\\\}|\\(?:rangle|rfloor|rceil)(?![a-zA-Z])))/;
const HAS_WORD_CHAR_RE = /[a-zA-Z0-9]|\\[a-zA-Z]/;

// Check whether the character at `idx` is preceded by an odd number of backslashes (e.g., `\{` vs `\\{`).
function isEscaped(doc: string, idx: number): boolean {
  let slashes = 0;
  for (let i = idx - 1; i >= 0 && doc[i] === '\\'; i--) slashes++;
  return slashes % 2 === 1;
}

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

// Jump directly to a nested `{` or out/across the enclosing `{...}` when inside braces (e.g., `\sum_{i=1}^{n}`).
function findEnclosingBraceWalk(doc: string, pos: number): number | null {
  let depth = 0;
  let openIdx = -1;
  for (let i = pos - 1; i >= 0; i--) {
    const ch = doc[i];
    if (ch === '$' && !isEscaped(doc, i)) break;
    if ((ch === '(' || ch === '[') && i > 0 && doc[i - 1] === '\\' && !isEscaped(doc, i - 1)) break;
    if (ch === '}' && !isEscaped(doc, i)) depth++;
    else if (ch === '{' && !isEscaped(doc, i)) {
      if (depth === 0) { openIdx = i; break; }
      depth--;
    }
  }
  if (openIdx === -1 || BEGIN_END_BEFORE_RE.test(doc.slice(Math.max(0, openIdx - 16), openIdx))) return null;

  depth = 0;
  for (let i = pos; i < doc.length; i++) {
    const ch = doc[i];
    if (ch === '$' && !isEscaped(doc, i)) return null;
    if (ch === '{' && !isEscaped(doc, i)) {
      if (depth === 0) return i + 1;
      depth++;
    } else if (ch === '}' && !isEscaped(doc, i)) {
      if (depth === 0) return matchDelimiterAt(doc, i);
      depth--;
    }
  }
  return null;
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

// Read the end offset of a contiguous non-space math word (e.g., `x_i`, `2\pi`, `\sigma_0`) at `pos`, or -1.
function readWordEnd(doc: string, pos: number): number {
  let end = pos;
  while (end < doc.length && !isWordStop(doc, end)) {
    const next = doc.charAt(end + 1);
    // Keep two-char escaped symbols (like `\_` or `\,`) intact without crossing whitespace or EOF.
    end += doc.charAt(end) === '\\' && next !== '' && !/[a-zA-Z\s]/.test(next) ? 2 : 1;
  }
  // Reject punctuation-only spans (like standalone `+` or `=`) so space scanning skips to the next term.
  return end > pos && HAS_WORD_CHAR_RE.test(doc.slice(pos, end)) ? end : -1;
}

// Walk across a math expression: closing delimiter -> enclosing brace jump -> word/bracket -> next token.
function walkMathToken(doc: string, pos: number): number | null {
  let s = pos;
  while (s < doc.length && (doc[s] === ' ' || doc[s] === '\t')) s++;
  const delimExit = matchDelimiterAt(doc, s);
  if (delimExit !== null) return delimExit;

  const braceJump = findEnclosingBraceWalk(doc, pos);
  if (braceJump !== null) return braceJump;

  const wordEnd = readWordEnd(doc, pos);
  if (wordEnd !== -1) return enterBracket(doc, wordEnd, true);

  const bracket = enterBracket(doc, pos, true);
  if (bracket > pos) return bracket;

  // Between spaces or operators on the same line, advance to the start of the next word, bracket, or delimiter.
  for (let k = pos; k < doc.length; k++) {
    const c = doc.charAt(k);
    if (c === '\n' || c === '\r' || c === '$' || c === '&') return null;
    if (c === '\\') {
      const next = doc.charAt(k + 1);
      if (next === '\\' || next === ')' || next === ']' || BEGIN_END_RE.test(doc.slice(k))) return null;
    }
    const delim = matchDelimiterAt(doc, k);
    if (delim !== null) return delim;
    const enter = enterBracket(doc, k, true);
    if (enter > k) return enter;
    if (readWordEnd(doc, k) !== -1) return k;
  }
  return null;
}

// Walk to the next word, bracket, or closing delimiter inside math mode or `\text{...}`.
export function findMathGroupExit(doc: string, pos: number): number | null {
  if (pos < 0 || pos >= doc.length) return null;
  const { mode, inComment, topFrame } = scanMathStack(doc, pos);
  if (inComment || !topFrame) return null;
  if (topFrame.kind === 'textCmd') return findEnclosingBraceWalk(doc, pos);
  return mode === 'text' ? null : walkMathToken(doc, pos);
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
