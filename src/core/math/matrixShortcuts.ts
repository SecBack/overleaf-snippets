import { readBracedArg } from './mathConstants';
import { scanMathStack } from './mathContext';

const GRID_ENVS = new Set([
  'matrix', 'matrix*', 'pmatrix', 'pmatrix*', 'bmatrix', 'bmatrix*',
  'Bmatrix', 'Bmatrix*', 'vmatrix', 'vmatrix*', 'Vmatrix', 'Vmatrix*',
  'smallmatrix', 'psmallmatrix', 'psmallmatrix*', 'bsmallmatrix', 'bsmallmatrix*',
  'Bsmallmatrix', 'Bsmallmatrix*', 'vsmallmatrix', 'vsmallmatrix*', 'Vsmallmatrix', 'Vsmallmatrix*',
  'cases', 'cases*', 'dcases', 'dcases*', 'rcases', 'rcases*',
  'array', 'subarray', 'aligned', 'alignedat', 'split',
  'align', 'align*', 'flalign', 'flalign*', 'alignat', 'alignat*', 'eqnarray', 'eqnarray*',
  'tabular', 'tabular*', 'tabularx', 'tabulary', 'longtable', 'supertabular',
]);

const TRAILING_ROW_BREAK_RE = /\\\\(?:\[[^\]]*\])?$/;
const BEGIN_LINE_RE = /\\begin[ \t]*\{[^}]+\}(?:[ \t]*(?:\[[^\]]*\]|\{[^}]*\}))*$/;

// Return the innermost enclosing matrix, align, cases, or table environment name at `pos`, or null.
export function findEnclosingGridEnv(doc: string, pos: number): string | null {
  const limit = Math.max(0, Math.min(pos, doc.length));
  const { inComment, topFrame } = scanMathStack(doc, limit);
  // Never fire inside active `%` comments or inside text commands like `\text{...}` or `\intertext{...}`.
  if (inComment || topFrame?.kind === 'textCmd') return null;

  const envStack: string[] = [];
  let i = 0;
  while (i < limit) {
    const ch = doc[i];
    if (ch === '\\') {
      if (i + 1 >= limit) break;
      const next = doc.charAt(i + 1);
      if (next === '\\' || next === '%') { i += 2; continue; }
      if (/[a-zA-Z]/.test(next)) {
        let end = i + 1;
        while (end < limit && /[a-zA-Z]/.test(doc.charAt(end))) end++;
        const cmd = doc.slice(i + 1, end);
        if (cmd === 'begin' || cmd === 'end') {
          const arg = readBracedArg(doc, end, limit);
          if (arg) {
            if (cmd === 'begin') envStack.push(arg.value);
            else {
              for (let s = envStack.length - 1; s >= 0; s--) {
                if (envStack[s] === arg.value) { envStack.length = s; break; }
              }
            }
            i = arg.nextIndex;
            continue;
          }
        }
        i = end;
        continue;
      }
      i += 2;
      continue;
    }
    if (ch === '%') {
      const nl = doc.indexOf('\n', i + 1);
      if (nl === -1 || nl >= limit) break;
      i = nl + 1;
      continue;
    }
    i++;
  }

  const innermost = envStack[envStack.length - 1];
  return innermost && GRID_ENVS.has(innermost) ? innermost : null;
}

// Return the column separator (` & ` or `& `) to insert on Tab inside a grid environment, or null.
export function getGridTabInsert(doc: string, pos: number): string | null {
  if (!findEnclosingGridEnv(doc, pos)) return null;
  const lineStart = doc.lastIndexOf('\n', pos - 1) + 1;
  if (pos <= lineStart) return '& ';
  const prev = doc[pos - 1];
  // Avoid adding a duplicate leading space after indentation or an existing space.
  return prev === ' ' || prev === '\t' ? '& ' : ' & ';
}

// Return ` \\` plus newline and current line indentation when pressing Enter on a grid row, or null.
export function getGridEnterInsert(doc: string, pos: number): string | null {
  if (!findEnclosingGridEnv(doc, pos)) return null;
  const lineStart = doc.lastIndexOf('\n', pos - 1) + 1;
  const lineBefore = doc.slice(lineStart, pos);
  const indent = /^[ \t]*/.exec(lineBefore)?.[0] ?? '';
  const trimmed = lineBefore.trim();
  // Let normal Enter run on empty lines, after an existing `\\`, or immediately after `\begin{...}`.
  if (!trimmed || TRAILING_ROW_BREAK_RE.test(trimmed) || BEGIN_LINE_RE.test(trimmed)) {
    return null;
  }
  const hasTrailingSpace = lineBefore.endsWith(' ') || lineBefore.endsWith('\t');
  return `${hasTrailingSpace ? '\\\\' : ' \\\\'}\n${indent}`;
}

// Scan forward from `pos` to return the offset right after the enclosing grid environment's `\end{...}`.
export function findGridEnvExitOffset(doc: string, pos: number): number | null {
  const envName = findEnclosingGridEnv(doc, pos);
  if (!envName) return null;

  let depth = 1;
  let i = pos;
  while (i < doc.length) {
    const ch = doc[i];
    if (ch === '\\') {
      if (i + 1 >= doc.length) break;
      const next = doc.charAt(i + 1);
      if (next === '\\' || next === '%') { i += 2; continue; }
      if (/[a-zA-Z]/.test(next)) {
        let end = i + 1;
        while (end < doc.length && /[a-zA-Z]/.test(doc.charAt(end))) end++;
        const cmd = doc.slice(i + 1, end);
        if (cmd === 'begin' || cmd === 'end') {
          const arg = readBracedArg(doc, end, doc.length);
          if (arg && arg.value === envName) {
            if (cmd === 'begin') depth++;
            else {
              depth--;
              if (depth === 0) return arg.nextIndex;
            }
            i = arg.nextIndex;
            continue;
          }
        }
        i = end;
        continue;
      }
      i += 2;
      continue;
    }
    if (ch === '%') {
      const nl = doc.indexOf('\n', i + 1);
      if (nl === -1) break;
      i = nl + 1;
      continue;
    }
    i++;
  }

  return null;
}
