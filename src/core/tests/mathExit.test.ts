import { describe, expect, it } from 'vitest';
import { findMathExitOffset } from '../math/mathExit';

describe('mathExit', () => {
  it('jumps past closing $ for inline math when at the end or trailing whitespace', () => {
    const d1 = '$x^2$ hello';
    expect(findMathExitOffset(d1, 4)).toBe(5);

    const d2 = '$x^2   $ hello';
    expect(findMathExitOffset(d2, 4)).toBe(8);

    expect(findMathExitOffset('$x + y$', 2)).toBeNull();
  });

  it('jumps past closing $$, \\), and \\]', () => {
    const disp = '$$x^2$$ next';
    expect(findMathExitOffset(disp, 5)).toBe(7);

    const multiline = '$$\nx^2\n$$ next';
    expect(findMathExitOffset(multiline, 6)).toBe(9);

    const paren = '\\(x^2\\) next';
    expect(findMathExitOffset(paren, 5)).toBe(7);

    const bracket = '\\[x^2\\] next';
    expect(findMathExitOffset(bracket, 5)).toBe(7);
  });

  it('steps sequentially through nested brackets and delimiters in math mode', () => {
    const nested = '$$\\frac{1}{4^{23}}$$';
    const step1 = findMathExitOffset(nested, nested.indexOf('23') + 2);
    expect(nested.slice(step1!)).toBe('}$$');

    const step2 = findMathExitOffset(nested, step1!);
    expect(nested.slice(step2!)).toBe('$$');

    const step3 = findMathExitOffset(nested, step2!);
    expect(step3).toBe(nested.length);

    const paren = '$(a + b)$';
    expect(findMathExitOffset(paren, paren.indexOf('b') + 1)).toBe(paren.indexOf(')') + 1);

    const brack = '$[a]$';
    expect(findMathExitOffset(brack, brack.indexOf('a') + 1)).toBe(brack.indexOf(']') + 1);

    const escBrace = '$\\{x\\}$';
    expect(findMathExitOffset(escBrace, escBrace.indexOf('x') + 1)).toBe(escBrace.indexOf('\\}') + 2);

    const rangle = '$\\langle x \\rangle$';
    expect(findMathExitOffset(rangle, rangle.indexOf('x') + 1)).toBe(rangle.indexOf('\\rangle') + 7);

    const rightParen = '$\\left( x \\right)$';
    expect(findMathExitOffset(rightParen, rightParen.indexOf('x') + 1)).toBe(rightParen.indexOf('\\right)') + 7);
  });

  it('jumps past \\end{env} for math environments', () => {
    const eq = '\\begin{equation}\n\tx = 1\n\\end{equation} after';
    expect(findMathExitOffset(eq, eq.indexOf('x = 1') + 5)).toBe(eq.indexOf(' after'));

    const ali = '\\begin{align*}\na &= b\n\\end{align*}';
    expect(findMathExitOffset(ali, ali.indexOf('a &= b') + 6)).toBe(ali.length);
  });

  it('handles \\text{...} closing brace and returns null mid-expression or in prose', () => {
    expect(findMathExitOffset('hello (world) $x$', 12)).toBeNull();
    expect(findMathExitOffset('hello $x$', 6)).toBeNull();
    expect(findMathExitOffset('$x % $', 5)).toBeNull();
    expect(findMathExitOffset('$$4^{23} + 1$$', 8)).toBeNull();

    const insideText = '$\\text{hi}$';
    const textEnd = findMathExitOffset(insideText, insideText.indexOf('hi') + 2);
    expect(textEnd).toBe(insideText.indexOf('}$') + 1);
    expect(findMathExitOffset(insideText, textEnd!)).toBe(insideText.length);
  });

  it('jumps directly into an empty next superscript, subscript, or fraction brace', () => {
    const sumSub = '$\\sum_{i=1}^{}$';
    const intoSup = findMathExitOffset(sumSub, sumSub.indexOf('1') + 1);
    expect(intoSup).toBe(sumSub.indexOf('^{}') + 2);
    const outBrace = findMathExitOffset(sumSub, intoSup!);
    expect(outBrace).toBe(sumSub.length - 1);

    const sumSup = '$\\sum^{n}_{}$';
    const intoSub = findMathExitOffset(sumSup, sumSup.indexOf('n') + 1);
    expect(intoSub).toBe(sumSup.indexOf('_{}') + 2);

    const frac = '$\\frac{a}{}$';
    const intoDen = findMathExitOffset(frac, frac.indexOf('{a}') + 2);
    expect(intoDen).toBe(frac.indexOf('{}') + 1);
  });

  it('walks commands to first bracket, words to end, and non-empty sibling scripts', () => {
    const fr = '$\\frac{}{}$';
    expect(findMathExitOffset(fr, fr.indexOf('fr') + 2)).toBe(fr.indexOf('{') + 1);
    expect(findMathExitOffset(fr, fr.indexOf('frac') + 4)).toBe(fr.indexOf('{') + 1);

    const su = '$\\sum_{}^{}$';
    expect(findMathExitOffset(su, su.indexOf('su') + 2)).toBe(su.indexOf('_{') + 2);
    expect(findMathExitOffset(su, su.indexOf('sum') + 3)).toBe(su.indexOf('_{') + 2);

    const sq = '$\\sqrt[3]{x}$';
    expect(findMathExitOffset(sq, sq.indexOf('sq') + 2)).toBe(sq.indexOf('{x}') + 1);

    const lf = '$\\left( x \\right)$';
    expect(findMathExitOffset(lf, lf.indexOf('le') + 2)).toBe(lf.indexOf('(') + 1);

    const sig = '$\\sigma + 1$';
    expect(findMathExitOffset(sig, sig.indexOf('sig') + 3)).toBe(sig.indexOf(' + 1'));

    const num = '$x + 1234$';
    expect(findMathExitOffset(num, num.indexOf('12') + 2)).toBe(num.indexOf('$', 1));

    const pow = '$x^{2}$';
    expect(findMathExitOffset(pow, pow.indexOf('^{'))).toBe(pow.indexOf('{2}') + 1);

    // Non-empty sibling script: `\sum_{i=1|}^{n}` -> `^{n|}` -> `^{n}|` -> `$|`
    const fullSum = '$\\sum_{i=1}^{n}$';
    const s1 = findMathExitOffset(fullSum, fullSum.indexOf('1') + 1);
    expect(s1).toBe(fullSum.indexOf('^{n}') + 3);
    const s2 = findMathExitOffset(fullSum, s1!);
    expect(s2).toBe(fullSum.indexOf('^{n}') + 4);
    expect(findMathExitOffset(fullSum, s2!)).toBe(fullSum.length);

    // `|\end{equation}` exits past `\end{equation}` rather than jumping into `{equation}`
    const env = '\\begin{equation}\nx\n\\end{equation} next';
    expect(findMathExitOffset(env, env.indexOf('\\end'))).toBe(env.indexOf(' next'));

    expect(findMathExitOffset('hello world', 5)).toBeNull();
  });
});
