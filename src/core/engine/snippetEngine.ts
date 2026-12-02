import type { MathMode, Snippet } from '../../shared/types';
import { matchAutoFraction } from './autoFraction';

export interface MatchInput {
  doc: string;
  cursor: number;
  mode: MathMode;
  inComment?: boolean;
  snippets: Snippet[];
  autoOnly: boolean;
  autoFraction: boolean;
}

export interface MatchResult {
  from: number;
  to: number;
  replacement: string;
  snippetId: string;
}

const MAX_REGEX_WINDOW = 200;
const WORD_CHAR_RE = /[a-zA-Z0-9_\\]/;
const regexCache = new Map<string, RegExp>();

// Compile and cache a `$`-anchored suffix regex so patterns only match right before the cursor.
function getSuffixRegex(pattern: string): RegExp | null {
  let cached = regexCache.get(pattern);
  if (!cached) {
    try {
      cached = new RegExp(`(?:${pattern})$`);
      regexCache.set(pattern, cached);
    } catch {
      return null;
    }
  }
  return cached;
}

// Check whether a snippet's mode flags (`m`, `M`, `n`, `t`) permit expansion in `mode`.
function matchesMode(options: string, mode: MathMode): boolean {
  const hasM = options.includes('m');
  const hasUpperM = options.includes('M');
  const hasN = options.includes('n');
  const hasT = options.includes('t');
  // Snippets with no mode flag are allowed in any context.
  if (!hasM && !hasUpperM && !hasN && !hasT) return true;
  if (mode === 'inline') return hasM || hasN;
  if (mode === 'display') return hasM || hasUpperM;
  return hasT;
}

// Replace `[[0]]`, `[[1]]`, ... placeholders with captured regex groups.
function expandCaptureGroups(template: string, match: RegExpExecArray): string {
  return template.replace(/\[\[(\d+)\]\]/g, (_, idxStr: string) => {
    const idx = Number(idxStr);
    return match[idx] ?? '';
  });
}

// Ensure word-boundary (`w`) triggers are not preceded by letters, digits, `_`, or `\`.
function hasWordBoundary(doc: string, matchFrom: number): boolean {
  if (matchFrom <= 0) return true;
  return !WORD_CHAR_RE.test(doc.charAt(matchFrom - 1));
}

// Find the highest-priority enabled snippet (or auto-fraction) matching right before `cursor`.
export function matchSnippet(input: MatchInput): MatchResult | null {
  const { doc, cursor, mode, inComment = false, snippets, autoOnly, autoFraction } = input;
  if (inComment || cursor <= 0 || cursor > doc.length) return null;

  // Sort by descending priority while preserving original array order on ties.
  const sorted = snippets
    .map((s, idx) => ({ s, idx }))
    .filter(({ s }) => s.enabled)
    .sort((a, b) => (b.s.priority ?? 0) - (a.s.priority ?? 0) || a.idx - b.idx);

  // Limit regex scanning to a bounded tail window for consistent keystroke latency on large files.
  const windowStart = Math.max(0, cursor - MAX_REGEX_WINDOW);
  const windowText = doc.slice(windowStart, cursor);

  for (const { s } of sorted) {
    if (!s.trigger) continue;
    if (autoOnly && !s.options.includes('A')) continue;
    if (!matchesMode(s.options, mode)) continue;

    if (s.options.includes('r')) {
      const rx = getSuffixRegex(s.trigger);
      if (!rx) continue;
      const m = rx.exec(windowText);
      if (!m || m[0].length === 0) continue;
      const from = windowStart + m.index;
      if (s.options.includes('w') && !hasWordBoundary(doc, from)) continue;
      return {
        from,
        to: cursor,
        replacement: expandCaptureGroups(s.replacement, m),
        snippetId: s.id,
      };
    }

    const trigLen = s.trigger.length;
    if (cursor < trigLen) continue;
    const from = cursor - trigLen;
    if (doc.slice(from, cursor) !== s.trigger) continue;
    if (s.options.includes('w') && !hasWordBoundary(doc, from)) continue;

    return { from, to: cursor, replacement: s.replacement, snippetId: s.id };
  }

  // Fallback to smart auto-fractions after explicit snippets so `//` always takes precedence.
  if (autoOnly && autoFraction && mode !== 'text') {
    const frac = matchAutoFraction(doc, cursor);
    if (frac) return { ...frac, snippetId: 'auto-fraction' };
  }

  return null;
}
