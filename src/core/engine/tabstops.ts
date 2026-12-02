export interface Tabstop {
  index: number;
  from: number;
  to: number;
}

export interface TabstopSession {
  tabstops: Tabstop[];
  current: number;
}

const TABSTOP_RE = /\$\{(\d+):([^}]*)\}|\$(\d+)/g;
const EMPTY_BRACKET_RE = /(\\\{|\{|\(|\[)([ \t]*)(\\\}|\}|\)|\])/g;
const BRACKET_PAIRS: Record<string, string> = {
  '{': '}',
  '\\{': '\\}',
  '(': ')',
  '[': ']',
};

// Infer tabstops inside empty `{}`, `\{\}`, `()`, `[]` pairs when no explicit `$0`/`$1` markers exist.
function inferBracketTabstops(text: string, insertStart: number): Tabstop[] {
  const inferred: Tabstop[] = [];
  for (const match of text.matchAll(EMPTY_BRACKET_RE)) {
    const open = match[1] ?? '';
    const inner = match[2] ?? '';
    const close = match[3] ?? '';
    // Ensure opener and closer match (e.g., avoid pairing `(` with `\}`).
    if (BRACKET_PAIRS[open] !== close) continue;
    const matchStart = match.index ?? 0;
    // Place the cursor in the middle of any inner spacing (`{  }` -> `{ | }`) or directly between `{}`.
    const pos = insertStart + matchStart + open.length + Math.floor(inner.length / 2);
    inferred.push({ index: inferred.length, from: pos, to: pos });
  }
  if (inferred.length === 0) return [];
  // Append a final stop after the full replacement so Tab exits the enclosing brackets.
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
    // Compute offsets relative to `insertStart` after stripping prior tabstop markers.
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
  // Sort ascending (`$0`, `$1`, `$2`, ...) so Tab walks placeholders in numeric order.
  parsed.sort((a, b) => a.index - b.index);
  return { text, tabstops: parsed };
}

// Create an active tabstop session starting at index 0, or null if no tabstops exist.
export function createTabstopSession(tabstops: Tabstop[]): TabstopSession | null {
  if (tabstops.length === 0) return null;
  return { tabstops, current: 0 };
}

// Return the currently focused tabstop in the session.
export function currentTabstop(session: TabstopSession): Tabstop | null {
  return session.tabstops[session.current] ?? null;
}

// Advance to the next tabstop, ending the session once the final placeholder is reached.
export function nextTabstop(
  session: TabstopSession,
): { tabstop: Tabstop; session: TabstopSession | null } {
  const nextIdx = session.current + 1;
  const target = session.tabstops[nextIdx];
  if (!target) {
    const fallback = session.tabstops[session.tabstops.length - 1] ?? { index: 0, from: 0, to: 0 };
    return { tabstop: fallback, session: null };
  }
  const nextSession = { ...session, current: nextIdx };
  const isFinal = nextIdx === session.tabstops.length - 1;
  return {
    tabstop: target,
    session: isFinal ? null : nextSession,
  };
}

// Move backward to the previous tabstop, or return null if already at the first one.
export function prevTabstop(
  session: TabstopSession,
): { tabstop: Tabstop; session: TabstopSession } | null {
  if (session.current <= 0) return null;
  const prevIdx = session.current - 1;
  const target = session.tabstops[prevIdx];
  if (!target) return null;
  return {
    tabstop: target,
    session: { ...session, current: prevIdx },
  };
}

// Shift a single offset across a document replacement `[changeFrom, changeTo) -> insertedLength`.
function mapOffset(pos: number, changeFrom: number, changeTo: number, insertedLength: number): number {
  if (pos <= changeFrom) return pos;
  // Offsets past the edited range shift by the net length delta.
  if (pos >= changeTo) return pos + (insertedLength - (changeTo - changeFrom));
  return changeFrom + insertedLength;
}

// Remap all tracked tabstop ranges after the user types or deletes inside the editor.
export function mapTabstopSession(
  session: TabstopSession,
  changeFrom: number,
  changeTo: number,
  insertedLength: number,
): TabstopSession {
  return {
    current: session.current,
    tabstops: session.tabstops.map((t) => ({
      index: t.index,
      from: mapOffset(t.from, changeFrom, changeTo, insertedLength),
      to: mapOffset(t.to, changeFrom, changeTo, insertedLength),
    })),
  };
}
