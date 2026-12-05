import type { Tabstop } from '../core/engine/tabstops';
import type { CM6Rect, CM6View } from './cm6Adapter';

const OVERLAY_ID = 'oms-tabstop-overlay';

// Check whether a screen-space rect overlaps the editor's visible scroll viewport.
function isWithinViewport(rect: CM6Rect, clip: DOMRect | undefined): boolean {
  if (!clip) return true;
  return rect.bottom > clip.top && rect.top < clip.bottom && rect.right > clip.left && rect.left < clip.right;
}

// Build the glowing amber marker (and optional `⇥` cap for the immediate next stop) outside `.cm-content`.
function renderMarker(
  container: HTMLDivElement,
  startRect: CM6Rect,
  endRect: CM6Rect | null,
  clip: DOMRect | undefined,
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
    width: sameLineRange ? `${Math.max(4, endRect.right - startRect.left)}px` : isNext ? '2.5px' : '2px',
    backgroundColor: sameLineRange
      ? isNext ? 'rgba(245, 158, 11, 0.2)' : 'rgba(245, 158, 11, 0.09)'
      : isNext ? '#f59e0b' : 'rgba(245, 158, 11, 0.42)',
    borderBottom: sameLineRange
      ? isNext ? '2px solid #f59e0b' : '1px solid rgba(245, 158, 11, 0.45)'
      : 'none',
    boxShadow: !sameLineRange && isNext ? '0 0 6px rgba(245, 158, 11, 0.7)' : 'none',
  });
  container.appendChild(bar);

  if (!isNext) return;
  const cap = document.createElement('div');
  // Flip the `⇥` cap below the line if placing it above would clip past the editor top edge.
  const minTop = clip ? clip.top : 0;
  const capTop = startRect.top - 13 >= minTop ? startRect.top - 13 : startRect.bottom + 1;
  Object.assign(cap.style, {
    position: 'fixed',
    left: `${Math.max(2, startRect.left - 5)}px`,
    top: `${capTop}px`,
    height: '12px',
    lineHeight: '12px',
    padding: '0 3px',
    borderRadius: '3px',
    backgroundColor: '#f59e0b',
    color: '#0f172a',
    fontSize: '9px',
    fontWeight: '700',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.35)',
  });
  cap.textContent = '⇥';
  container.appendChild(cap);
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
        renderMarker(container, startRect, endRect, clip, i === 0);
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
