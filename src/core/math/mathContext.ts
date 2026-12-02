import type { MathMode, MathScanResult } from '../../shared/types';
import {
  currentMode,
  DISPLAY_ENVS,
  INLINE_ENVS,
  readBracedArg,
  TEXT_COMMANDS,
  type StackFrame,
} from './mathConstants';

export interface MathStackResult extends MathScanResult {
  topFrame: StackFrame | null;
}

// Scan `doc` up to `pos` and return the active math mode, comment state, and top stack frame.
export function scanMathStack(doc: string, pos: number): MathStackResult {
  const limit = Math.max(0, Math.min(pos, doc.length));
  const stack: StackFrame[] = [];
  let i = 0;

  while (i < limit) {
    const ch = doc[i];

    if (ch === '\\') {
      if (i + 1 >= limit) break;
      const next = doc.charAt(i + 1);
      // Consume escaped pairs (`\\`, `\$`, `\%`, `\{`, `\}`) together so `\\$` opens math and `\\[2pt]` skips `\[`.
      if (next === '\\' || next === '$' || next === '%' || next === '{' || next === '}') {
        i += 2;
        continue;
      }
      if (next === '(') {
        if (currentMode(stack) === 'text') stack.push({ kind: 'inlineParen' });
        i += 2;
        continue;
      }
      if (next === ')') {
        if (stack[stack.length - 1]?.kind === 'inlineParen') stack.pop();
        i += 2;
        continue;
      }
      if (next === '[') {
        if (currentMode(stack) === 'text') stack.push({ kind: 'displayBracket' });
        i += 2;
        continue;
      }
      if (next === ']') {
        if (stack[stack.length - 1]?.kind === 'displayBracket') stack.pop();
        i += 2;
        continue;
      }

      if (/[a-zA-Z]/.test(next)) {
        let end = i + 1;
        while (end < limit && /[a-zA-Z]/.test(doc.charAt(end))) end++;
        const cmd = doc.slice(i + 1, end);

        if (cmd === 'begin' || cmd === 'end') {
          const arg = readBracedArg(doc, end, limit);
          if (arg) {
            if (cmd === 'begin') {
              if (INLINE_ENVS.has(arg.value)) {
                stack.push({ kind: 'env', envName: arg.value, mode: 'inline' });
              } else if (DISPLAY_ENVS.has(arg.value)) {
                stack.push({ kind: 'env', envName: arg.value, mode: 'display' });
              }
            } else {
              // Unwind stack back to the matching `\begin{env}` frame so unclosed inner frames don't linger.
              for (let s = stack.length - 1; s >= 0; s--) {
                const frame = stack[s];
                if (frame && frame.kind === 'env' && frame.envName === arg.value) {
                  stack.length = s;
                  break;
                }
              }
            }
            i = arg.nextIndex;
            continue;
          }
        } else if (currentMode(stack) !== 'text' && TEXT_COMMANDS.has(cmd)) {
          // Enter text mode for `\text{...}`, `\tag*{...}`, etc. when their opening brace precedes `limit`.
          let k = end;
          if (k < limit && doc[k] === '*') k++;
          while (k < limit && (doc[k] === ' ' || doc[k] === '\t')) k++;
          if (k < limit && doc[k] === '{') {
            stack.push({ kind: 'textCmd', braceDepth: 1 });
            i = k + 1;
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
      // If no newline appears before `limit`, the cursor sits inside an active comment line.
      if (nl === -1 || nl >= limit) {
        return {
          mode: currentMode(stack),
          inComment: true,
          topFrame: stack[stack.length - 1] ?? null,
        };
      }
      i = nl + 1;
      continue;
    }

    if (ch === '$') {
      // Treat `$$` as display delimiter only when both `$` precede the cursor limit.
      if (i + 1 < limit && doc[i + 1] === '$') {
        if (stack[stack.length - 1]?.kind === 'displayDollar') stack.pop();
        else if (currentMode(stack) === 'text') stack.push({ kind: 'displayDollar' });
        i += 2;
      } else {
        if (stack[stack.length - 1]?.kind === 'inlineDollar') stack.pop();
        else if (currentMode(stack) === 'text') stack.push({ kind: 'inlineDollar' });
        i += 1;
      }
      continue;
    }

    const top = stack[stack.length - 1];
    if (ch === '{' && top?.kind === 'textCmd') {
      top.braceDepth++;
    } else if (ch === '}' && top?.kind === 'textCmd') {
      top.braceDepth--;
      if (top.braceDepth === 0) stack.pop();
    }
    i++;
  }

  return {
    mode: currentMode(stack),
    inComment: false,
    topFrame: stack[stack.length - 1] ?? null,
  };
}

// Scan `doc` up to `pos` and return the math mode and comment status.
export function scanMathContext(doc: string, pos: number): MathScanResult {
  const { mode, inComment } = scanMathStack(doc, pos);
  return { mode, inComment };
}

// Convenience helper returning only the active MathMode at `pos`.
export function getMathContext(doc: string, pos: number): MathMode {
  return scanMathStack(doc, pos).mode;
}
