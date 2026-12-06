import { describe, expect, it } from 'vitest';
import { parseTabstops } from '../engine/tabstops';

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

    const large = parseTabstops('$$$0$$', 0);
    expect(large.text).toBe('$$$$');
    expect(large.tabstops).toEqual([{ index: 0, from: 2, to: 2 }]);

    const display = parseTabstops('$$\n$0\n$$', 0);
    expect(display.text).toBe('$$\n\n$$');
    expect(display.tabstops).toEqual([{ index: 0, from: 3, to: 3 }]);

    const escaped = parseTabstops('\\\\$0', 0);
    expect(escaped.text).toBe('\\\\');
    expect(escaped.tabstops).toEqual([{ index: 0, from: 2, to: 2 }]);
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
});
