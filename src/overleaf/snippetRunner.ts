import { scanMathContext } from '../core/math/mathContext';
import { findMathBlockExit, findMathGroupExit } from '../core/math/mathExit';
import { matchSnippet, type MatchResult } from '../core/engine/snippetEngine';
import { parseTabstops } from '../core/engine/tabstops';
import type { ExtensionSettings } from '../shared/types';
import type { CM6View } from './cm6Adapter';

export interface RunnerState {
  dispatching: boolean;
}

// Create mutable runner state guarding against recursive input events during CodeMirror dispatches.
export function createRunnerState(): RunnerState {
  return { dispatching: false };
}

// Apply a matched snippet via a native CodeMirror transaction and place the cursor at `$0` (or the end).
export function applySnippetMatch(view: CM6View, state: RunnerState, match: MatchResult): void {
  const { text, tabstops } = parseTabstops(match.replacement, match.from);
  const first = tabstops[0];
  state.dispatching = true;
  try {
    view.dispatch({
      changes: { from: match.from, to: match.to, insert: text },
      selection: first ? { anchor: first.from, head: first.to } : { anchor: match.from + text.length },
      scrollIntoView: true,
      userEvent: 'input.snippet',
    });
  } finally {
    state.dispatching = false;
  }
}

// Check if a snippet matches at the cursor and apply it immediately.
export function tryExpandAtCursor(
  view: CM6View,
  state: RunnerState,
  settings: ExtensionSettings,
  autoOnly: boolean,
): boolean {
  const sel = view.state.selection.main;
  if (!sel.empty) return false;
  const doc = view.state.doc.toString();
  const { mode, inComment } = scanMathContext(doc, sel.head);
  const match = matchSnippet({
    doc,
    cursor: sel.head,
    mode,
    inComment,
    snippets: settings.snippets,
    autoOnly,
    autoFraction: autoOnly && settings.autoFraction,
  });
  if (!match) return false;
  applySnippetMatch(view, state, match);
  return true;
}

// Jump the cursor to the next word end, entered bracket, or closing delimiter in math or `\text{...}`.
export function tryExitMathGroup(view: CM6View, state: RunnerState): boolean {
  const sel = view.state.selection.main;
  if (!sel.empty) return false;
  const exitOffset = findMathGroupExit(view.state.doc.toString(), sel.head);
  if (exitOffset === null) return false;
  state.dispatching = true;
  try {
    view.dispatch({ selection: { anchor: exitOffset }, scrollIntoView: true });
  } finally {
    state.dispatching = false;
  }
  return true;
}

// Jump the cursor past the enclosing outer math block delimiter (`$`, `$$`, `\)`, `\]`, `\end{...}`).
export function tryExitMathBlock(view: CM6View, state: RunnerState): boolean {
  const sel = view.state.selection.main;
  if (!sel.empty) return false;
  const exitOffset = findMathBlockExit(view.state.doc.toString(), sel.head);
  if (exitOffset === null) return false;
  state.dispatching = true;
  try {
    view.dispatch({ selection: { anchor: exitOffset }, scrollIntoView: true });
  } finally {
    state.dispatching = false;
  }
  return true;
}
