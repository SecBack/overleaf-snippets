import { describe, expect, it } from 'vitest';
import { getMathContext, scanMathContext } from '../math/mathContext';

describe('mathContext', () => {
  it('detects inline $...$ and display $$...$$', () => {
    expect(getMathContext('hello world', 5)).toBe('text');
    expect(getMathContext('hello $x + 1$ world', 9)).toBe('inline');
    expect(getMathContext('hello $x + 1$ world', 15)).toBe('text');
    expect(getMathContext('$$x^2 + y^2$$', 5)).toBe('display');
    expect(getMathContext('$$x^2 + y^2$$ done', 15)).toBe('text');
  });

  it('detects \\(...\\) and \\[...\\] delimiters', () => {
    expect(getMathContext('Value \\(a + b\\) end', 10)).toBe('inline');
    expect(getMathContext('Value \\(a + b\\) end', 16)).toBe('text');
    expect(getMathContext('\\[ E = mc^2 \\] after', 6)).toBe('display');
    expect(getMathContext('\\[ E = mc^2 \\] after', 16)).toBe('text');
  });

  it('detects math environments and starred variants', () => {
    const envs = [
      'equation', 'equation*', 'align', 'align*',
      'gather', 'gather*', 'multline', 'multline*',
      'flalign', 'flalign*', 'displaymath', 'eqnarray*',
    ];
    for (const env of envs) {
      const doc = `\\begin{${env}}\nx = 1\n\\end{${env}}\ntext`;
      expect(getMathContext(doc, doc.indexOf('x = 1') + 2)).toBe('display');
      expect(getMathContext(doc, doc.length)).toBe('text');
    }
    const mathEnv = '\\begin{math}x\\end{math}';
    expect(getMathContext(mathEnv, 13)).toBe('inline');
    expect(getMathContext(mathEnv, mathEnv.length)).toBe('text');
  });

  it('ignores escaped \\$ and handles \\\\$ and \\\\[2pt]', () => {
    expect(getMathContext('Costs \\$50 today', 12)).toBe('text');
    expect(getMathContext('Line break\\\\$x$', 14)).toBe('inline');
    expect(getMathContext('\\begin{align}a\\\\[2pt]b\\end{align}', 22)).toBe('display');
  });

  it('ignores % comments and marks active comment lines', () => {
    const doc = '% $not math$\nReal text $x$ % $still comment';
    expect(getMathContext(doc, doc.indexOf('not math'))).toBe('text');
    expect(scanMathContext(doc, doc.indexOf('not math')).inComment).toBe(true);
    expect(getMathContext(doc, doc.indexOf('Real text') + 2)).toBe('text');
    expect(getMathContext(doc, doc.indexOf('$x$') + 2)).toBe('inline');
    expect(scanMathContext(doc, doc.length).inComment).toBe(true);
    expect(getMathContext('50\\% $x$', 7)).toBe('inline');
  });

  it('exits math mode inside \\text, \\mathrm, \\intertext, \\label and allows nested $...$', () => {
    const d1 = '$x \\text{ where } y$';
    expect(getMathContext(d1, d1.indexOf('where'))).toBe('text');
    expect(getMathContext(d1, d1.indexOf(' y'))).toBe('inline');

    const d2 = '$\\mathrm{foo {bar} baz} + z$';
    expect(getMathContext(d2, d2.indexOf('bar'))).toBe('text');
    expect(getMathContext(d2, d2.indexOf('+ z'))).toBe('inline');

    const d3 = '\\begin{align}\\label{eq:one} a &= b \\intertext{and also} c &= d\\end{align}';
    expect(getMathContext(d3, d3.indexOf('eq:one'))).toBe('text');
    expect(getMathContext(d3, d3.indexOf('and also'))).toBe('text');
    expect(getMathContext(d3, d3.indexOf('c &= d'))).toBe('display');

    const d4 = '$$\\text{let $k = 1$ be fixed}$$';
    expect(getMathContext(d4, d4.indexOf('let'))).toBe('text');
    expect(getMathContext(d4, d4.indexOf('k = 1'))).toBe('inline');
    expect(getMathContext(d4, d4.indexOf('be fixed'))).toBe('text');
  });
});
