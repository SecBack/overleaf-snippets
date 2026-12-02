import type { MathMode } from '../../shared/types';

export type StackFrame =
  | { kind: 'inlineDollar' }
  | { kind: 'displayDollar' }
  | { kind: 'inlineParen' }
  | { kind: 'displayBracket' }
  | { kind: 'env'; envName: string; mode: 'inline' | 'display' }
  | { kind: 'textCmd'; braceDepth: number };

export const INLINE_ENVS = new Set(['math']);

export const DISPLAY_ENVS = new Set([
  'displaymath', 'displaymath*',
  'equation', 'equation*',
  'align', 'align*',
  'gather', 'gather*',
  'multline', 'multline*',
  'flalign', 'flalign*',
  'alignat', 'alignat*',
  'eqnarray', 'eqnarray*',
]);

export const TEXT_COMMANDS = new Set([
  'text', 'mathrm', 'intertext', 'shortintertext', 'label',
  'textrm', 'textbf', 'textit', 'mbox', 'hbox', 'tag',
]);

// Derive the effective math/text mode from the top frame of the context stack.
export function currentMode(stack: StackFrame[]): MathMode {
  const top = stack[stack.length - 1];
  if (!top) return 'text';
  // Text-mode commands (\text{...}, etc.) exit math until their braces close or a nested $ opens.
  if (top.kind === 'textCmd') return 'text';
  if (top.kind === 'inlineDollar' || top.kind === 'inlineParen') return 'inline';
  if (top.kind === 'displayDollar' || top.kind === 'displayBracket') return 'display';
  if (top.kind === 'env') return top.mode;
  return 'text';
}

// Parse a single-line `{arg}` immediately after `\begin` or `\end`, returning null if incomplete before limit.
export function readBracedArg(
  doc: string,
  start: number,
  limit: number,
): { value: string; nextIndex: number } | null {
  let k = start;
  while (k < limit && (doc[k] === ' ' || doc[k] === '\t')) k++;
  if (k >= limit || doc[k] !== '{') return null;
  const close = doc.indexOf('}', k + 1);
  // Require the closing brace to appear strictly before the cursor limit so half-typed environments do not activate.
  if (close === -1 || close >= limit) return null;
  return { value: doc.slice(k + 1, close).trim(), nextIndex: close + 1 };
}
