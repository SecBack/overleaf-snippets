import { describe, expect, it } from 'vitest';
import {
  createTabstopSession,
  diffSingleEdit,
  getUpcomingTabstops,
  mapTabstopSession,
  nextTabstop,
  parseTabstops,
  prevTabstop,
} from '../engine/tabstops';

describe('tabstops', () => {
  it('parses numbered tabstops and default values in numeric order', () => {
    const res = parseTabstops('\\frac{$1}{${2:den}}$0', 10);
    expect(res.text).toBe('\\frac{}{den}');
    expect(res.tabstops).toEqual([
      { index: 0, from: 22, to: 22 },
      { index: 1, from: 16, to: 16 },
      { index: 2, from: 18, to: 21 },
    ]);
  });

  it('does not swallow delimiter or backslash before $0', () => {
    const inline = parseTabstops('$$0$', 0);
    expect(inline.text).toBe('$$');
    expect(inline.tabstops).toEqual([{ index: 0, from: 1, to: 1 }]);

    const display = parseTabstops('$$\n$0\n$$', 0);
    expect(display.text).toBe('$$\n\n$$');
    expect(display.tabstops).toEqual([{ index: 0, from: 3, to: 3 }]);

    const escaped = parseTabstops('\\\\$0', 0);
    expect(escaped.text).toBe('\\\\');
    expect(escaped.tabstops).toEqual([{ index: 0, from: 2, to: 2 }]);
  });

  it('navigates forward/backward and maps offsets on edits', () => {
    const { tabstops } = parseTabstops('\\int_{$0}^{$1} $2', 0);
    let session = createTabstopSession(tabstops)!;
    expect(session.current).toBe(0);

    session = mapTabstopSession(session, 6, 6, 1); // typed '0' inside $0
    expect(session.tabstops[1]).toEqual({ index: 1, from: 10, to: 10 });

    const step1 = nextTabstop(session);
    expect(step1.tabstop.index).toBe(1);
    expect(step1.session).not.toBeNull();

    const back = prevTabstop(step1.session!);
    expect(back?.tabstop.index).toBe(0);

    const step2 = nextTabstop(step1.session!);
    expect(step2.tabstop.index).toBe(2);
    expect(step2.session).toBeNull();
  });

  it('keeps outer tabstop exit aligned when a nested snippet expands inside it', () => {
    // Outer: `$$\frac{1}{}$$` with $0 inside denominator (offset 11) and $1 after `}` (offset 12)
    const outerParsed = parseTabstops('\\frac{1}{$0}$1', 2);
    let outerSession = createTabstopSession(outerParsed.tabstops)!;

    // User types `4rd` at offset 11 (`4rd` shifts outer $1 from 12 -> 15)
    outerSession = mapTabstopSession(outerSession, 11, 11, 3);

    // `rd` (offsets 12..14) expands to `^{$0}$1` (`^{}`)
    const innerParsed = parseTabstops('^{$0}$1', 12);
    outerSession = mapTabstopSession(outerSession, 12, 14, innerParsed.text.length);
    let innerSession = createTabstopSession(innerParsed.tabstops)!;

    // User types `23` at inner $0 (offset 14)
    outerSession = mapTabstopSession(outerSession, 14, 14, 2);
    innerSession = mapTabstopSession(innerSession, 14, 14, 2);

    // Tab 1: exits `^{23}` -> offset 17 (right before outer `}`)
    const innerExit = nextTabstop(innerSession);
    expect(innerExit.session).toBeNull();
    expect(innerExit.tabstop.from).toBe(17);

    // Tab 2: outer session still steps to outer $1 -> offset 18 (right after `\frac{1}{4^{23}}`)
    const outerExit = nextTabstop(outerSession);
    expect(outerExit.session).toBeNull();
    expect(outerExit.tabstop.from).toBe(18);
  });

  it('infers cursor tabstops inside empty brackets when no $0/$1 markers exist', () => {
    const bf = parseTabstops('\\mathbf{}', 0);
    expect(bf.text).toBe('\\mathbf{}');
    expect(bf.tabstops).toEqual([
      { index: 0, from: 8, to: 8 },
      { index: 1, from: 9, to: 9 },
    ]);

    const frac = parseTabstops('\\frac{}{}', 0);
    expect(frac.tabstops).toEqual([
      { index: 0, from: 6, to: 6 },
      { index: 1, from: 8, to: 8 },
      { index: 2, from: 9, to: 9 },
    ]);

    expect(parseTabstops('()', 0).tabstops).toEqual([
      { index: 0, from: 1, to: 1 },
      { index: 1, from: 2, to: 2 },
    ]);
    expect(parseTabstops('[]', 0).tabstops).toEqual([
      { index: 0, from: 1, to: 1 },
      { index: 1, from: 2, to: 2 },
    ]);
    expect(parseTabstops('\\{\\}', 0).tabstops).toEqual([
      { index: 0, from: 2, to: 2 },
      { index: 1, from: 4, to: 4 },
    ]);

    expect(parseTabstops('\\mathbb{R}', 0).tabstops).toEqual([]);
    expect(parseTabstops('\\alpha', 0).tabstops).toEqual([]);
  });

  it('diffs edits including Backspace and keeps multi-script tabstops synced', () => {
    expect(diffSingleEdit('abc', 'abc')).toBeNull();
    expect(diffSingleEdit('\\sum_{}^{}', '\\sum_{i=1}^{}')).toEqual({ from: 6, to: 6, insertedLength: 3 });
    expect(diffSingleEdit('\\sum_{i=1}^{}', '\\sum_{i=}^{}')).toEqual({ from: 8, to: 9, insertedLength: 0 });

    const { text, tabstops } = parseTabstops('\\sum_{$0}^{$1}$2', 0);
    let session = createTabstopSession(tabstops)!;
    // Type `i=1`, then Backspace `1` -> `\sum_{i=}^{}`
    const afterType = '\\sum_{i=1}^{}';
    const e1 = diffSingleEdit(text, afterType)!;
    session = mapTabstopSession(session, e1.from, e1.to, e1.insertedLength);
    const afterBackspace = '\\sum_{i=}^{}';
    const e2 = diffSingleEdit(afterType, afterBackspace)!;
    session = mapTabstopSession(session, e2.from, e2.to, e2.insertedLength);

    const jumpUpper = nextTabstop(session);
    expect(jumpUpper.tabstop.from).toBe(afterBackspace.indexOf('^{}') + 2);
    const jumpOut = nextTabstop(jumpUpper.session!);
    expect(jumpOut.tabstop.from).toBe(afterBackspace.length);
  });

  it('lists upcoming tabstops from innermost to outermost session in Tab order', () => {
    const sum = createTabstopSession(parseTabstops('\\sum_{$0}^{$1}$2', 0).tabstops)!;
    expect(getUpcomingTabstops([sum]).map((t) => t.index)).toEqual([1, 2]);

    const step1 = nextTabstop(sum);
    expect(getUpcomingTabstops([step1.session!]).map((t) => t.index)).toEqual([2]);

    const step2 = nextTabstop(step1.session!);
    expect(step2.session).toBeNull();
    expect(getUpcomingTabstops([])).toEqual([]);

    const outer = createTabstopSession(parseTabstops('\\frac{1}{$0}$1', 0).tabstops)!;
    const inner = createTabstopSession(parseTabstops('^{$0}$1', 10).tabstops)!;
    expect(getUpcomingTabstops([outer, inner])).toEqual([
      { index: 1, from: 13, to: 13 },
      { index: 1, from: 10, to: 10 },
    ]);
  });
});
