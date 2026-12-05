export interface CM6SelectionRange {
  head: number;
  from: number;
  to: number;
  empty: boolean;
}

export interface CM6Rect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface CM6View {
  state: {
    doc: {
      length: number;
      toString(): string;
    };
    selection: {
      main: CM6SelectionRange;
    };
  };
  scrollDOM?: HTMLElement;
  coordsAtPos?(pos: number, side?: -1 | 1): CM6Rect | null;
  dispatch(spec: {
    changes?: { from: number; to: number; insert: string };
    selection?: { anchor: number; head?: number };
    scrollIntoView?: boolean;
    userEvent?: string;
  }): void;
}

// Locate Overleaf's underlying CodeMirror 6 EditorView via `.cm-content`'s `cmView.view` reference.
export function findEditorView(target: EventTarget | null): CM6View | null {
  const el = target instanceof Element ? target : document.activeElement;
  if (!el) return null;
  const content = el.closest('.cm-content') ?? el.querySelector('.cm-content');
  if (!content) return null;
  // CodeMirror 6 attaches its internal `cmView.view` handle on the `.cm-content` DOM node in the MAIN world.
  const cmView = (content as unknown as { cmView?: { view?: CM6View } }).cmView;
  const view = cmView?.view;
  if (!view || typeof view.dispatch !== 'function' || !view.state?.doc) {
    return null;
  }
  return view;
}
