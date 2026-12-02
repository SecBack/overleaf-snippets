import { scanMathStack } from './mathContext';

const END_ENV_RE = /^\\end[ \t]*\{([^}]*)\}/;
const RIGHT_DELIM_RE = /^\\right(?:\.|[)\]|]|\\\}|\\rangle(?![a-zA-Z])|\\rfloor(?![a-zA-Z])|\\rceil(?![a-zA-Z]))/;

// Advance past horizontal spaces and tabs on the current line.
function skipSpaces(doc: string, pos: number): number {
  let k = pos;
  while (k < doc.length && (doc[k] === ' ' || doc[k] === '\t')) k++;
  return k;
}

// Match an immediate same-line closing math grouping delimiter (`}`, `)`, `]`, `\}`, `\rangle`, `\right)`).
function findGroupExit(doc: string, pos: number): number | null {
  const s = skipSpaces(doc, pos);
  if (s >= doc.length) return null;
  const ch = doc[s];
  if (ch === '}' || ch === ')' || ch === ']') return s + 1;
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

// Return the cursor offset right after an enclosing closing bracket or math block delimiter, or null.
export function findMathExitOffset(doc: string, pos: number): number | null {
  if (pos < 0 || pos >= doc.length) return null;

  const { mode, inComment, topFrame } = scanMathStack(doc, pos);
  if (inComment || !topFrame) return null;

  // Inside `\text{...}` (or similar text commands within math), allow Tab to step past its closing `}`.
  if (topFrame.kind === 'textCmd') {
    const s = skipSpaces(doc, pos);
    return doc[s] === '}' ? s + 1 : null;
  }
  if (mode === 'text') return null;

  // Step over nested closing brackets/delimiters inside math before checking outer math block delimiters.
  const groupExit = findGroupExit(doc, pos);
  if (groupExit !== null) return groupExit;

  // Skip whitespace (including newlines) between the cursor and the outer math block's closing delimiter.
  let k = pos;
  while (k < doc.length && (doc[k] === ' ' || doc[k] === '\t' || doc[k] === '\n' || doc[k] === '\r')) {
    k++;
  }
  if (k >= doc.length) return null;

  if (topFrame.kind === 'inlineDollar') {
    // Require a single `$` rather than `$$` so we only exit an inline math delimiter.
    return doc[k] === '$' && doc[k + 1] !== '$' ? k + 1 : null;
  }
  if (topFrame.kind === 'displayDollar') {
    return doc.startsWith('$$', k) ? k + 2 : null;
  }
  if (topFrame.kind === 'inlineParen') {
    return doc.startsWith('\\)', k) ? k + 2 : null;
  }
  if (topFrame.kind === 'displayBracket') {
    return doc.startsWith('\\]', k) ? k + 2 : null;
  }
  if (topFrame.kind === 'env') {
    const match = END_ENV_RE.exec(doc.slice(k));
    if (!match || match[1]?.trim() !== topFrame.envName) return null;
    return k + match[0].length;
  }

  return null;
}
