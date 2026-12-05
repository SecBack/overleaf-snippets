import { scanMathStack } from './mathContext';

const END_ENV_RE = /^\\end[ \t]*\{([^}]*)\}/;
const SIBLING_BRACE_RE = /^}(?:[ \t]*[_^])?\{/;
const NEXT_ARG_RE = /^(?:\[[^\]]+\])?(?:[_^])?\{/;
const OPEN_SCRIPT_RE = /^(?:[_^])?\{/;
const RIGHT_DELIM_RE = /^\\right(?:\.|[)\]|]|\\\}|\\rangle(?![a-zA-Z])|\\rfloor(?![a-zA-Z])|\\rceil(?![a-zA-Z]))/;

// Advance past horizontal spaces and tabs on the current line.
function skipSpaces(doc: string, pos: number): number {
  let k = pos;
  while (k < doc.length && (doc[k] === ' ' || doc[k] === '\t')) k++;
  return k;
}

// Find the matching `}` for an opening `{` at `openIdx`, skipping escaped `\{` and `\}`.
function findClosingBrace(doc: string, openIdx: number): number {
  let depth = 1;
  for (let i = openIdx + 1; i < doc.length; i++) {
    const ch = doc[i];
    if (ch === '\\') { i++; continue; }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

// Step past a closing math delimiter, or jump directly into a sibling `{...}` argument/script.
function matchDelimiterExit(doc: string, pos: number): number | null {
  const s = skipSpaces(doc, pos);
  if (s >= doc.length) return null;
  const ch = doc[s];
  if (ch === '}') {
    const sibling = SIBLING_BRACE_RE.exec(doc.slice(s));
    if (sibling) {
      const openIdx = s + sibling[0].length - 1;
      const closeIdx = findClosingBrace(doc, openIdx);
      if (closeIdx !== -1) {
        const inner = doc.slice(openIdx + 1, closeIdx);
        // Land centered in empty/whitespace `{}` or at the end of content inside non-empty `{...}`.
        return /^[ \t]*$/.test(inner)
          ? openIdx + 1 + Math.floor(inner.length / 2)
          : closeIdx;
      }
    }
    return s + 1;
  }
  if (ch === ')' || ch === ']') return s + 1;
  if (doc.startsWith('\\}', s)) return s + 2;
  if ((doc.startsWith('\\rangle', s) || doc.startsWith('\\rfloor', s)) && !/[a-zA-Z]/.test(doc.charAt(s + 7))) {
    return s + 7;
  }
  if (doc.startsWith('\\rceil', s) && !/[a-zA-Z]/.test(doc.charAt(s + 6))) {
    return s + 6;
  }
  const right = RIGHT_DELIM_RE.exec(doc.slice(s));
  return right ? s + right[0].length : null;
}

// Walk from inside a LaTeX command/word/number to its upcoming opening bracket or to the end of the word.
function matchWordOrBracketWalk(doc: string, pos: number): number | null {
  const ch = doc.charAt(pos);
  let wordEnd = -1;

  if (ch === '\\' && /[a-zA-Z]/.test(doc.charAt(pos + 1))) {
    wordEnd = pos + 1;
    while (wordEnd < doc.length && /[a-zA-Z]/.test(doc.charAt(wordEnd))) wordEnd++;
    const cmd = doc.slice(pos + 1, wordEnd);
    // Let outer environment exits handle `\begin` / `\end` rather than jumping into the env name braces.
    if (cmd === 'begin' || cmd === 'end') return null;
  } else if (/[a-zA-Z]/.test(ch)) {
    wordEnd = pos + 1;
    while (wordEnd < doc.length && /[a-zA-Z]/.test(doc.charAt(wordEnd))) wordEnd++;
  } else if (/[0-9]/.test(ch)) {
    wordEnd = pos + 1;
    while (wordEnd < doc.length && /[0-9]/.test(doc.charAt(wordEnd))) wordEnd++;
  }

  if (wordEnd !== -1) {
    const nextArg = NEXT_ARG_RE.exec(doc.slice(wordEnd));
    if (nextArg) return wordEnd + nextArg[0].length;
    const after = doc.charAt(wordEnd);
    if (after === '(' || after === '[') return wordEnd + 1;
    return wordEnd;
  }

  // If immediately before `{`, `^{`, `_{`, `(`, or `[`, step inside it.
  const openScript = OPEN_SCRIPT_RE.exec(doc.slice(pos));
  if (openScript) return pos + openScript[0].length;
  if (ch === '(' || ch === '[') return pos + 1;
  return null;
}

// Walk to the next closing delimiter, sibling script, upcoming bracket, or word end inside math mode.
export function findMathGroupExit(doc: string, pos: number): number | null {
  if (pos < 0 || pos >= doc.length) return null;

  const { mode, inComment, topFrame } = scanMathStack(doc, pos);
  if (inComment || !topFrame) return null;

  if (topFrame.kind === 'textCmd') {
    const s = skipSpaces(doc, pos);
    if (doc[s] === '}') return s + 1;
    if (/[a-zA-Z0-9]/.test(doc.charAt(pos))) {
      let end = pos + 1;
      while (end < doc.length && /[a-zA-Z0-9]/.test(doc.charAt(end))) end++;
      return end;
    }
    return null;
  }
  if (mode === 'text') return null;

  return matchDelimiterExit(doc, pos) ?? matchWordOrBracketWalk(doc, pos);
}

// Jump past the outer math block closing delimiter (`$`, `$$`, `\)`, `\]`, `\end{...}`), or null.
export function findMathBlockExit(doc: string, pos: number): number | null {
  if (pos < 0 || pos >= doc.length) return null;

  const { mode, inComment, topFrame } = scanMathStack(doc, pos);
  if (inComment || mode === 'text' || !topFrame) return null;

  // Skip whitespace (including newlines) between the cursor and the outer math block's closing delimiter.
  let k = pos;
  while (k < doc.length && (doc[k] === ' ' || doc[k] === '\t' || doc[k] === '\n' || doc[k] === '\r')) {
    k++;
  }
  if (k >= doc.length) return null;

  if (topFrame.kind === 'inlineDollar') {
    return doc[k] === '$' && doc[k + 1] !== '$' ? k + 1 : null;
  }
  if (topFrame.kind === 'displayDollar') return doc.startsWith('$$', k) ? k + 2 : null;
  if (topFrame.kind === 'inlineParen') return doc.startsWith('\\)', k) ? k + 2 : null;
  if (topFrame.kind === 'displayBracket') return doc.startsWith('\\]', k) ? k + 2 : null;
  if (topFrame.kind === 'env') {
    const match = END_ENV_RE.exec(doc.slice(k));
    if (!match || match[1]?.trim() !== topFrame.envName) return null;
    return k + match[0].length;
  }
  return null;
}

// Return the cursor offset right after an enclosing closing bracket or math block delimiter, or null.
export function findMathExitOffset(doc: string, pos: number): number | null {
  return findMathGroupExit(doc, pos) ?? findMathBlockExit(doc, pos);
}
