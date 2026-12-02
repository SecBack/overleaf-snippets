import { scanMathContext } from '../core/math/mathContext';
import { findEditorView } from '../overleaf/cm6Adapter';
import {
  createRunnerState,
  stepTabstop,
  syncSessionAfterInput,
  tryExitMathBlock,
  tryExpandAtCursor,
} from '../overleaf/snippetRunner';
import { createStatusBadge } from '../overleaf/statusBadge';
import { BRIDGE_EVENTS, type ExtensionSettings } from '../shared/types';

export default defineContentScript({
  matches: ['https://*.overleaf.com/*'],
  world: 'MAIN',
  runAt: 'document_idle',
  // Attach capture-phase CodeMirror 6 listeners in Overleaf's page context.
  main() {
    let settings: ExtensionSettings | null = null;
    const state = createRunnerState();
    const badge = createStatusBadge();
    let badgeRaf = 0;

    // Coalesce badge updates to one animation frame per cursor/input event.
    function scheduleBadgeUpdate(target: EventTarget | null): void {
      cancelAnimationFrame(badgeRaf);
      badgeRaf = requestAnimationFrame(() => {
        if (!settings?.enabled || !settings.showStatusBadge) {
          badge.update('text', false);
          return;
        }
        const view = findEditorView(target);
        if (!view) {
          badge.update('text', false);
          return;
        }
        const { mode } = scanMathContext(view.state.doc.toString(), view.state.selection.main.head);
        badge.update(mode, true);
      });
    }

    window.addEventListener(BRIDGE_EVENTS.CONFIG_UPDATE, (ev) => {
      settings = (ev as CustomEvent<ExtensionSettings>).detail;
      scheduleBadgeUpdate(document.activeElement);
    });
    window.dispatchEvent(new CustomEvent(BRIDGE_EVENTS.REQUEST_CONFIG));

    // Snapshot selection/doc length before CM6 mutates the buffer so tabstop offsets can be mapped.
    document.addEventListener('beforeinput', (ev) => {
      if (state.dispatching || state.sessions.length === 0) return;
      const view = findEditorView(ev.target);
      if (!view) return;
      const sel = view.state.selection.main;
      state.pendingEdit = { from: sel.from, to: sel.to, docLen: view.state.doc.length };
    }, true);

    document.addEventListener('input', (ev) => {
      if (state.dispatching || !settings?.enabled) return;
      const inputEv = ev as InputEvent;
      const view = findEditorView(ev.target);
      if (!view) return;

      // Defer one microtask so CodeMirror's MutationObserver finishes committing the keystroke to `view.state.doc`.
      queueMicrotask(() => {
        if (!settings?.enabled) return;
        syncSessionAfterInput(view, state);
        // Only auto-expand on direct typing (`insertText`), never on undo/redo/paste/delete.
        if (inputEv.inputType === 'insertText') {
          tryExpandAtCursor(view, state, settings, true);
        }
        scheduleBadgeUpdate(ev.target);
      });
    }, true);

    document.addEventListener('keydown', (ev) => {
      if (!settings?.enabled) return;
      if (ev.key === 'Escape' && state.sessions.length > 0) {
        state.sessions = [];
        return;
      }
      if (ev.key !== 'Tab' || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const view = findEditorView(ev.target);
      if (!view) return;

      if (ev.shiftKey) {
        if (stepTabstop(view, state, true)) {
          ev.preventDefault();
          ev.stopPropagation();
          scheduleBadgeUpdate(ev.target);
        }
        return;
      }

      // Priority order on Tab: expand Tab snippet -> jump next tabstop -> jump past closing bracket or math block.
      if (
        tryExpandAtCursor(view, state, settings, false) ||
        stepTabstop(view, state, false) ||
        tryExitMathBlock(view, state)
      ) {
        ev.preventDefault();
        ev.stopPropagation();
        scheduleBadgeUpdate(ev.target);
      }
    }, true);

    document.addEventListener('keyup', (ev) => scheduleBadgeUpdate(ev.target), true);
    document.addEventListener('mouseup', (ev) => {
      state.sessions = [];
      scheduleBadgeUpdate(ev.target);
    }, true);
    window.addEventListener('blur', () => {
      state.sessions = [];
      badge.update('text', false);
    });
  },
});
