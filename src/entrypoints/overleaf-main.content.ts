import { scanMathContext } from '../core/math/mathContext';
import { findMathBlockExit, findMathGroupExit } from '../core/math/mathExit';
import { getGridTabInsert } from '../core/math/matrixShortcuts';
import { findEditorView } from '../overleaf/cm6Adapter';
import { tryExitGridEnv, tryGridEnter, tryGridTab } from '../overleaf/gridRunner';
import {
  createRunnerState,
  tryExitMathBlock,
  tryExitMathGroup,
  tryExpandAtCursor,
} from '../overleaf/snippetRunner';
import { createStatusBadge } from '../overleaf/statusBadge';
import { createTabstopOverlay } from '../overleaf/tabstopOverlay';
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
    const overlay = createTabstopOverlay();
    let uiRaf = 0;

    // Coalesce status badge and Tab-jump marker updates to one animation frame per event.
    function scheduleUiUpdate(target: EventTarget | null): void {
      cancelAnimationFrame(uiRaf);
      uiRaf = requestAnimationFrame(() => {
        if (!settings?.enabled) {
          badge.update('text', false);
          overlay.clear();
          return;
        }
        const view = findEditorView(target);
        if (!view) {
          badge.update('text', false);
          overlay.clear();
          return;
        }
        const doc = view.state.doc.toString();
        const sel = view.state.selection.main;
        const { mode } = scanMathContext(doc, sel.head);
        const walkTarget = sel.empty
          ? findMathGroupExit(doc, sel.head) ??
            (getGridTabInsert(doc, sel.head) === null ? findMathBlockExit(doc, sel.head) : null)
          : null;
        const upcoming = walkTarget !== null ? [{ index: 0, from: walkTarget, to: walkTarget }] : [];

        badge.update(mode, settings.showStatusBadge, upcoming.length > 0);
        overlay.update(view, upcoming, settings.showTabstopMarkers);
      });
    }

    window.addEventListener(BRIDGE_EVENTS.CONFIG_UPDATE, (ev) => {
      settings = (ev as CustomEvent<ExtensionSettings>).detail;
      scheduleUiUpdate(document.activeElement);
    });
    window.dispatchEvent(new CustomEvent(BRIDGE_EVENTS.REQUEST_CONFIG));

    document.addEventListener('input', (ev) => {
      if (state.dispatching || !settings?.enabled) return;
      const inputEv = ev as InputEvent;
      const view = findEditorView(ev.target);
      if (!view) return;

      // Defer one microtask so CodeMirror's MutationObserver finishes committing the keystroke to `view.state.doc`.
      queueMicrotask(() => {
        if (!settings?.enabled) return;
        // Only auto-expand on direct typing (`insertText`), never on undo/redo/paste/delete.
        if (inputEv.inputType === 'insertText') {
          tryExpandAtCursor(view, state, settings, true);
        }
        scheduleUiUpdate(ev.target);
      });
    }, true);

    document.addEventListener('keydown', (ev) => {
      if (!settings?.enabled || ev.ctrlKey || ev.metaKey || ev.altKey) return;

      if (ev.key === 'Enter') {
        const view = findEditorView(ev.target);
        if (!view) return;
        const handled = ev.shiftKey ? tryExitGridEnv(view, state) : tryGridEnter(view, state);
        if (handled) {
          ev.preventDefault();
          ev.stopPropagation();
          scheduleUiUpdate(ev.target);
        }
        return;
      }

      if (ev.key !== 'Tab' || ev.shiftKey) return;
      const view = findEditorView(ev.target);
      if (!view) return;

      // Priority on Tab: Tab snippet -> math word/bracket walk -> grid `&` -> outer math block exit.
      if (
        tryExpandAtCursor(view, state, settings, false) ||
        tryExitMathGroup(view, state) ||
        tryGridTab(view, state) ||
        tryExitMathBlock(view, state)
      ) {
        ev.preventDefault();
        ev.stopPropagation();
        scheduleUiUpdate(ev.target);
      }
    }, true);

    document.addEventListener('keyup', (ev) => scheduleUiUpdate(ev.target), true);
    document.addEventListener('mouseup', (ev) => scheduleUiUpdate(ev.target), true);
    document.addEventListener('scroll', () => {
      if (settings?.enabled && settings.showTabstopMarkers) scheduleUiUpdate(document.activeElement);
    }, { capture: true, passive: true });
    window.addEventListener('resize', () => {
      if (settings?.enabled && settings.showTabstopMarkers) scheduleUiUpdate(document.activeElement);
    });
    window.addEventListener('blur', () => {
      overlay.clear();
      badge.update('text', false);
    });
  },
});
