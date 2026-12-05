import type { MathMode } from '../shared/types';

const BADGE_ID = 'oms-math-status-badge';

const MODE_STYLES: Record<MathMode, { label: string; bg: string; color: string; border: string }> = {
  text: {
    label: 'TEXT',
    bg: 'rgba(15, 23, 42, 0.78)',
    color: '#cbd5e1',
    border: 'rgba(148, 163, 184, 0.3)',
  },
  inline: {
    label: 'MATH',
    bg: 'rgba(6, 78, 59, 0.88)',
    color: '#6ee7b7',
    border: 'rgba(16, 185, 129, 0.45)',
  },
  display: {
    label: 'DISPLAY',
    bg: 'rgba(30, 58, 138, 0.88)',
    color: '#93c5fd',
    border: 'rgba(59, 130, 246, 0.45)',
  },
};

// Create and manage the floating `MATH` / `DISPLAY` / `TEXT` badge outside `.cm-content`.
export function createStatusBadge() {
  let el: HTMLDivElement | null = null;

  // Lazily mount the badge element onto `document.body` so Overleaf's editor DOM stays untouched.
  function ensureElement(): HTMLDivElement {
    if (el && el.isConnected) return el;
    el = document.createElement('div');
    el.id = BADGE_ID;
    Object.assign(el.style, {
      position: 'fixed',
      right: '16px',
      bottom: '16px',
      zIndex: '9999',
      padding: '3px 8px',
      borderRadius: '6px',
      fontSize: '11px',
      fontWeight: '600',
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      letterSpacing: '0.06em',
      pointerEvents: 'none',
      userSelect: 'none',
      backdropFilter: 'blur(6px)',
      border: '1px solid transparent',
      transition: 'background-color 120ms ease, color 120ms ease, border-color 120ms ease',
    });
    document.body.appendChild(el);
    return el;
  }

  return {
    // Refresh badge visibility, mode label, and active-tabstop indicator (`· ⇥`).
    update(mode: MathMode, visible: boolean, hasTabstop = false) {
      if (!visible || !document.body) {
        if (el) el.style.display = 'none';
        return;
      }
      const badge = ensureElement();
      const s = MODE_STYLES[mode];
      badge.style.display = 'block';
      badge.style.backgroundColor = s.bg;
      badge.style.color = s.color;
      badge.style.borderColor = hasTabstop ? 'rgba(245, 158, 11, 0.85)' : s.border;
      badge.textContent = hasTabstop ? `${s.label} · ⇥` : s.label;
    },
    // Detach the badge element from the page.
    remove() {
      el?.remove();
      el = null;
    },
  };
}
