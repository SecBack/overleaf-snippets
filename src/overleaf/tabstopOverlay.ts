import type { Tabstop } from '../core/engine/tabstops';
import type { CM6Rect, CM6View } from './cm6Adapter';

const OVERLAY_ID = 'oms-tabstop-overlay';

// Check whether a screen-space rect overlaps the editor's visible scroll viewport.
function isWithinViewport(rect: CM6Rect, clip: DOMRect | undefined): boolean {
  if (!clip) return true;
  return rect.bottom > clip.top && rect.top < clip.bottom && rect.right > clip.left && rect.left < clip.right;
}

// Build a subtle translucent amber cursor bar (or underline highlight for a range) outside `.cm-content`.
function renderMarker(
  container: HTMLDivElement,
  startRect: CM6Rect,
  endRect: CM6Rect | null,
  isNext: boolean,
): void {
  const height = Math.max(12, startRect.bottom - startRect.top);
  const sameLineRange = endRect && Math.abs(endRect.top - startRect.top) < height && endRect.right > startRect.left;

  const bar = document.createElement('div');
  Object.assign(bar.style, {
    position: 'fixed',
    top: `${startRect.top}px`,
    height: `${height}px`,
    borderRadius: sameLineRange ? '2px' : '1px',
    left: sameLineRange ? `${startRect.left}px` : `${startRect.left - 1}px`,
    width: sameLineRange ? `${Math.max(4, endRect.right - startRect.left)}px` : isNext ? '1.5px' : '1px',
    backgroundColor: sameLineRange
      ? isNext ? 'rgba(245, 158, 11, 0.11)' : 'rgba(245, 158, 11, 0.05)'
      : isNext ? 'rgba(245, 158, 11, 0.55)' : 'rgba(245, 158, 11, 0.25)',
    borderBottom: sameLineRange
      ? isNext ? '1.5px solid rgba(245, 158, 11, 0.5)' : '1px solid rgba(245, 158, 11, 0.22)'
      : 'none',
  });
  container.appendChild(bar);
}

// Create and manage the floating overlay displaying upcoming Tab jump targets in Overleaf.
export function createTabstopOverlay() {
  let root: HTMLDivElement | null = null;

  // Lazily mount the fixed overlay container on `document.body` so Overleaf's editor DOM stays untouched.
  function ensureRoot(): HTMLDivElement {
    if (root && root.isConnected) return root;
    root = document.createElement('div');
    root.id = OVERLAY_ID;
    Object.assign(root.style, {
      position: 'fixed',
      inset: '0',
      pointerEvents: 'none',
      zIndex: '9998',
      overflow: 'hidden',
    });
    document.body.appendChild(root);
    return root;
  }

  return {
    // Recompute screen coordinates for all upcoming tabstops and redraw their markers.
    update(view: CM6View | null, stops: Tabstop[], visible: boolean) {
      if (!visible || !view || stops.length === 0 || !document.body || typeof view.coordsAtPos !== 'function') {
        if (root) root.replaceChildren();
        return;
      }
      const container = ensureRoot();
      container.replaceChildren();
      const docLen = view.state.doc.length;
      const clip = view.scrollDOM?.getBoundingClientRect();

      for (let i = 0; i < stops.length; i++) {
        const stop = stops[i];
        if (!stop) continue;
        const from = Math.max(0, Math.min(stop.from, docLen));
        const to = Math.max(from, Math.min(stop.to, docLen));
        const startRect = view.coordsAtPos(from, 1);
        if (!startRect || !isWithinViewport(startRect, clip)) continue;
        const endRect = to > from ? view.coordsAtPos(to, -1) : null;
        renderMarker(container, startRect, endRect, i === 0);
      }
    },
    // Clear rendered tabstop markers without detaching the overlay container.
    clear() {
      root?.replaceChildren();
    },
    // Detach the overlay container from the page.
    remove() {
      root?.remove();
      root = null;
    },
  };
}
