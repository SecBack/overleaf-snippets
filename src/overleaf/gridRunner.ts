import { mapTabstopSession } from '../core/engine/tabstops';
import {
  findGridEnvExitOffset,
  getGridEnterInsert,
  getGridTabInsert,
} from '../core/math/matrixShortcuts';
import type { CM6View } from './cm6Adapter';
import { clearRunnerSessions, syncSessionsWithDoc, type RunnerState } from './snippetRunner';

// Insert text at the cursor via a native CodeMirror transaction and remap any active outer tabstop sessions.
function insertGridText(view: CM6View, state: RunnerState, pos: number, insert: string): void {
  syncSessionsWithDoc(view, state);
  state.sessions = state.sessions.map((s) => mapTabstopSession(s, pos, pos, insert.length));
  state.dispatching = true;
  try {
    view.dispatch({
      changes: { from: pos, to: pos, insert },
      selection: { anchor: pos + insert.length },
      scrollIntoView: true,
      userEvent: 'input.matrix',
    });
  } finally {
    state.dispatching = false;
  }
  state.lastDoc = state.sessions.length > 0 ? view.state.doc.toString() : null;
}

// Insert a column separator (` & ` or `& `) when Tab is pressed inside a matrix/align/table environment.
export function tryGridTab(view: CM6View, state: RunnerState): boolean {
  const sel = view.state.selection.main;
  if (!sel.empty) return false;
  const insert = getGridTabInsert(view.state.doc.toString(), sel.head);
  if (insert === null) return false;
  insertGridText(view, state, sel.head, insert);
  return true;
}

// Insert ` \\` and preserve line indentation when Enter is pressed on a row inside a grid environment.
export function tryGridEnter(view: CM6View, state: RunnerState): boolean {
  const sel = view.state.selection.main;
  if (!sel.empty) return false;
  const insert = getGridEnterInsert(view.state.doc.toString(), sel.head);
  if (insert === null) return false;
  insertGridText(view, state, sel.head, insert);
  return true;
}

// Jump past the enclosing grid environment's `\end{...}` on Shift+Enter.
export function tryExitGridEnv(view: CM6View, state: RunnerState): boolean {
  const sel = view.state.selection.main;
  if (!sel.empty) return false;
  const exitOffset = findGridEnvExitOffset(view.state.doc.toString(), sel.head);
  if (exitOffset === null) return false;
  // Clear tracked inner sessions once the cursor jumps outside the environment.
  clearRunnerSessions(state);
  state.dispatching = true;
  try {
    view.dispatch({ selection: { anchor: exitOffset }, scrollIntoView: true });
  } finally {
    state.dispatching = false;
  }
  return true;
}
