export interface Tabstop {
  index: number;
  from: number;
  to: number;
}

const TABSTOP_RE = /\$\{(\d+):([^}]*)\}|\$(\d+)/g;
const EMPTY_BRACKET_RE = /(\\\{|\{|\(|\[)([ \t]*)(\\\}|\}|\)|\])/g;
const BRACKET_PAIRS: Record<string, string> = {
  '{': '}',
  '\\{': '\\}',
  '(': ')',
  '[': ']',
};

// Infer initial cursor placement inside empty `{}`, `\{\}`, `()`, `[]` pairs when no `$0`/`$1` markers exist.
function inferBracketTabstops(text: string, insertStart: number): Tabstop[] {
  const inferred: Tabstop[] = [];
  for (const match of text.matchAll(EMPTY_BRACKET_RE)) {
    const open = match[1] ?? '';
    const inner = match[2] ?? '';
    const close = match[3] ?? '';
    if (BRACKET_PAIRS[open] !== close) continue;
    const matchStart = match.index ?? 0;
    // Place the cursor in the middle of any inner spacing (`{  }` -> `{ | }`) or directly between `{}`.
    const pos = insertStart + matchStart + open.length + Math.floor(inner.length / 2);
    inferred.push({ index: inferred.length, from: pos, to: pos });
  }
  if (inferred.length === 0) return [];
  const endPos = insertStart + text.length;
  inferred.push({ index: inferred.length, from: endPos, to: endPos });
  return inferred;
}

// Strip `$0`/`${n:default}` markers from `replacement` and compute absolute document offsets sorted by index.
export function parseTabstops(
  replacement: string,
  insertStart: number,
): { text: string; tabstops: Tabstop[] } {
  const parsed: Tabstop[] = [];
  let text = '';
  let lastIndex = 0;

  for (const match of replacement.matchAll(TABSTOP_RE)) {
    const matchStart = match.index ?? 0;
    text += replacement.slice(lastIndex, matchStart);
    const numStr = match[1] ?? match[3];
    const defaultVal = match[2] ?? '';
    const from = insertStart + text.length;
    text += defaultVal;
    const to = insertStart + text.length;
    parsed.push({ index: Number(numStr), from, to });
    lastIndex = matchStart + match[0].length;
  }

  text += replacement.slice(lastIndex);
  if (parsed.length === 0) {
    return { text, tabstops: inferBracketTabstops(text, insertStart) };
  }
  // Sort ascending (`$0`, `$1`, `$2`, ...) so initial selection targets `$0`.
  parsed.sort((a, b) => a.index - b.index);
  return { text, tabstops: parsed };
}
