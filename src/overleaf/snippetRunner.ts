import { scanMathContext } from '../core/math/mathContext';
import { findMathBlockExit, findMathGroupExit } from '../core/math/mathExit';
import { matchSnippet, type MatchResult } from '../core/engine/snippetEngine';
import {
  createTabstopSession,
  diffSingleEdit,
  mapTabstopSession,
  nextTabstop,
  parseTabstops,
  prevTabstop,
  type Tabstop,
  type TabstopSession,
} from '../core/engine/tabstops';
import type { ExtensionSettings } from '../shared/types';
import type { CM6View } from './cm6Adapter';

export interface RunnerState {
  sessions: TabstopSession[];
  dispatching: boolean;
  lastDoc: string | null;
}

// Create mutable runner state tracking nested tabstop sessions, document snapshot, and dispatch guard.
export function createRunnerState(): RunnerState {
  return { sessions: [], dispatching: false, lastDoc: null };
}

// Reset all active tabstop sessions and clear the cached document snapshot.
export function clearRunnerSessions(state: RunnerState): void {
  state.sessions = [];
  state.lastDoc = null;
}

// Move the CodeMirror selection to a tabstop range while suppressing recursive input listeners.
export function selectTabstop(view: CM6View, state: RunnerState, tabstop: Tabstop): void {
  state.dispatching = true;
  try {
    view.dispatch({ selection: { anchor: tabstop.from, head: tabstop.to }, scrollIntoView: true });
  } finally {
    state.dispatching = false;
  }
}

// Recompute all stacked tabstop offsets by diffing the current CodeMirror document against `state.lastDoc`.
export function syncSessionsWithDoc(view: CM6View, state: RunnerState): void {
  if (state.sessions.length === 0) {
    state.lastDoc = null;
    return;
  }
  const currentDoc = view.state.doc.toString();
  if (state.lastDoc !== null && state.lastDoc !== currentDoc) {
    // Diffing against the last known doc handles typing, Backspace, Delete, and auto-closing pairs uniformly.
    const edit = diffSingleEdit(state.lastDoc, currentDoc);
    if (edit) {
      state.sessions = state.sessions.map((s) =>
        mapTabstopSession(s, edit.from, edit.to, edit.insertedLength),
      );
    }
  }
  state.lastDoc = currentDoc;
}

// Apply a matched snippet via a native CodeMirror transaction while keeping outer tabstop sessions intact.
export function applySnippetMatch(view: CM6View, state: RunnerState, match: MatchResult): void {
  syncSessionsWithDoc(view, state);
  const { text, tabstops } = parseTabstops(match.replacement, match.from);
  const first = tabstops[0];
  // Remap all enclosing sessions first so outer exit tabstops shift past the newly expanded text.
  state.sessions = state.sessions.map((s) =>
    mapTabstopSession(s, match.from, match.to, text.length),
  );
  // Push a new inner session only when multiple stops exist; single/zero-stop snippets keep outer stops alive.
  if (tabstops.length > 1) {
    const inner = createTabstopSession(tabstops);
    if (inner) state.sessions.push(inner);
  }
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
  state.lastDoc = state.sessions.length > 0 ? view.state.doc.toString() : null;
}

// Check if a snippet matches at the cursor and apply it immediately.
export function tryExpandAtCursor(
  view: CM6View,
  state: RunnerState,
  settings: ExtensionSettings,
  autoOnly: boolean,
): boolean {
  syncSessionsWithDoc(view, state);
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

// Advance forward or backward within the innermost active tabstop session.
export function stepTabstop(view: CM6View, state: RunnerState, backwards: boolean): boolean {
  syncSessionsWithDoc(view, state);
  const top = state.sessions[state.sessions.length - 1];
  if (!top) return false;
  if (backwards) {
    const prev = prevTabstop(top);
    if (!prev) return false;
    state.sessions[state.sessions.length - 1] = prev.session;
    selectTabstop(view, state, prev.tabstop);
    return true;
  }
  const next = nextTabstop(top);
  // Pop the innermost session once its final tabstop is reached so subsequent Tabs resume outer stops.
  if (next.session) state.sessions[state.sessions.length - 1] = next.session;
  else state.sessions.pop();
  if (state.sessions.length === 0) state.lastDoc = null;
  selectTabstop(view, state, next.tabstop);
  return true;
}

// Jump the cursor past an immediate closing math bracket, word end, or upcoming script brace.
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
