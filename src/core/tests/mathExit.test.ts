import { describe, expect, it } from 'vitest';
import { findMathBlockExit, findMathExitOffset, findMathGroupExit } from '../math/mathExit';

describe('mathExit', () => {
  it('jumps past closing $ for inline math and walks across spaces/operators to next word', () => {
    const d1 = '$x^2$ hello';
    expect(findMathExitOffset(d1, 4)).toBe(5);

    const d2 = '$x^2   $ hello';
    expect(findMathExitOffset(d2, 4)).toBe(8);

    // Inside `$x + y$`, Tab jumps from after `x` to after `+`, then after `y`, then past `$`
    const d3 = '$x + y$';
    const p1 = findMathExitOffset(d3, 2);
    expect(p1).toBe(d3.indexOf('+') + 1);
    const p2 = findMathExitOffset(d3, p1!);
    expect(p2).toBe(d3.indexOf('y') + 1);
    expect(findMathExitOffset(d3, p2!)).toBe(d3.length);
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

  it('walks word-by-word inside braces and enters brackets on delimiters/commands', () => {
    // `$$Z = \sqrt{n} \frac{{\hat{\mu}| - \mu}}{\hat{\sigma}} \sim N(0, 1)$$`
    const zEq = '$$Z = \\sqrt{n} \\frac{{\\hat{\\mu} - \\mu}}{\\hat{\\sigma}} \\sim N(0, 1)$$';
    const z1 = findMathExitOffset(zEq, zEq.indexOf(' - \\mu'));
    expect(z1).toBe(zEq.indexOf('- \\mu') + 1);
    const z2 = findMathExitOffset(zEq, z1!);
    expect(z2).toBe(zEq.indexOf('}}'));
    const z3 = findMathExitOffset(zEq, z2!);
    expect(z3).toBe(zEq.indexOf('}}{') + 1);
    const z4 = findMathExitOffset(zEq, z3!);
    expect(z4).toBe(zEq.indexOf('\\hat{\\sigma}'));
    const z5 = findMathExitOffset(zEq, z4!);
    expect(z5).toBe(zEq.indexOf('\\sigma}'));

    // `\sum_{|i=1}^{n}` -> `i=1|` -> `^{|n}` -> `^{n|}` -> `^{n}|` -> `$|`
    const sum = '$\\sum_{i=1}^{n}$';
    const afterI = findMathExitOffset(sum, sum.indexOf('i=1'));
    expect(afterI).toBe(sum.indexOf('}^{n}'));
    const intoSup = findMathExitOffset(sum, afterI!);
    expect(intoSup).toBe(sum.indexOf('^{n}') + 2);
    const afterN = findMathExitOffset(sum, intoSup!);
    expect(afterN).toBe(sum.indexOf('^{n}') + 3);
    const outSup = findMathExitOffset(sum, afterN!);
    expect(outSup).toBe(sum.indexOf('^{n}') + 4);
    expect(findMathExitOffset(sum, outSup!)).toBe(sum.length);

    // `\frac{|a + b}{c + d}` walks `a|` -> `+|` -> `b|` -> `{|c + d}`
    const frac = '$\\frac{a + b}{c + d}$';
    const f1 = findMathExitOffset(frac, frac.indexOf('a + b'));
    expect(f1).toBe(frac.indexOf(' + b'));
    const f2 = findMathExitOffset(frac, f1!);
    expect(f2).toBe(frac.indexOf('+') + 1);
    const f3 = findMathExitOffset(frac, f2!);
    expect(f3).toBe(frac.indexOf('}{'));
    expect(findMathExitOffset(frac, f3!)).toBe(frac.indexOf('{c + d}') + 1);

    // Nested braces `\frac{1}{|4^{23}}` -> `^{|23}` -> `^{23|}` -> `^{23}|}` -> `^{23}}|`
    const nested = '$\\frac{1}{4^{23}}$';
    const inPow = findMathExitOffset(nested, nested.indexOf('4^'));
    expect(inPow).toBe(nested.indexOf('^{23}') + 2);
    const afterPowDigits = findMathExitOffset(nested, inPow!);
    expect(nested.slice(afterPowDigits!)).toBe('}}$');
    const outPow = findMathExitOffset(nested, afterPowDigits!);
    expect(nested.slice(outPow!)).toBe('}$');
    expect(findMathExitOffset(nested, outPow!)).toBe(nested.length - 1);

    const eq = '$$\\langle x \\rangle_{n} = \\frac{1}{n}\\sum_{i=1}^{n} x_{i}$$';
    const stops: number[] = [];
    let pos = eq.indexOf('x ');
    while (pos < eq.length) {
      const next = findMathExitOffset(eq, pos);
      expect(next).not.toBeNull();
      expect(next!).toBeGreaterThan(pos);
      stops.push(next!);
      pos = next!;
    }
    expect(pos).toBe(eq.length);
    expect(stops).toContain(eq.indexOf('^{n}') + 2);
    expect(stops).toContain(eq.indexOf('{1}') + 1);
  });

  it('walks partial commands and numbers cleanly and leaves grid & prose alone', () => {
    const fr = '$\\frac{}{}$';
    expect(findMathExitOffset(fr, fr.indexOf('fr') + 2)).toBe(fr.indexOf('{') + 1);

    const sq = '$\\sqrt[3]{x}$';
    expect(findMathExitOffset(sq, sq.indexOf('sq') + 2)).toBe(sq.indexOf('{x}') + 1);

    const sig = '$\\sigma + 1$';
    expect(findMathExitOffset(sig, sig.indexOf('sig') + 3)).toBe(sig.indexOf(' + 1'));

    const env = '\\begin{equation}\nx\n\\end{equation} next';
    expect(findMathBlockExit(env, env.indexOf('\\end'))).toBe(env.indexOf(' next'));
    expect(findMathGroupExit(env, env.indexOf('\\end'))).toBeNull();

    // Grid rows defer to tryGridTab on newline or `&`
    const bmat = '\\begin{bmatrix}\n\t1\n\\end{bmatrix}';
    expect(findMathGroupExit(bmat, bmat.indexOf('1') + 1)).toBeNull();
    const bmatAmp = '\\begin{bmatrix}\n\t1 & 2\n\\end{bmatrix}';
    expect(findMathGroupExit(bmatAmp, bmatAmp.indexOf('1 ') + 2)).toBeNull();

    expect(findMathExitOffset('hello world', 5)).toBeNull();
    expect(findMathExitOffset('$x % $', 5)).toBeNull();

    const insideText = '$\\text{hi}$';
    const textEnd = findMathExitOffset(insideText, insideText.indexOf('hi') + 2);
    expect(textEnd).toBe(insideText.indexOf('}$') + 1);
    expect(findMathExitOffset(insideText, textEnd!)).toBe(insideText.length);
  });

  it('jumps to the end of contiguous non-space math words outside brackets in 1 Tab', () => {
    const xi = '$x_i$';
    expect(findMathExitOffset(xi, 1)).toBe(4);
    expect(findMathExitOffset(xi, 2)).toBe(4);
    expect(findMathExitOffset(xi, 4)).toBe(5);

    const xiPlusYj = '$x_i + y_j$';
    const s1 = findMathExitOffset(xiPlusYj, 1);
    expect(s1).toBe(4);
    const s2 = findMathExitOffset(xiPlusYj, s1!);
    expect(s2).toBe(xiPlusYj.indexOf('+') + 1);
    const s3 = findMathExitOffset(xiPlusYj, s2!);
    expect(s3).toBe(xiPlusYj.indexOf('y_j') + 3);
    expect(findMathExitOffset(xiPlusYj, s3!)).toBe(xiPlusYj.length);

    const powPi = '$x_1^2 + 2\\pi$';
    const p1 = findMathExitOffset(powPi, 1);
    expect(p1).toBe(powPi.indexOf(' + '));
    const p2 = findMathExitOffset(powPi, p1!);
    expect(p2).toBe(powPi.indexOf('+') + 1);
    const p3 = findMathExitOffset(powPi, p2!);
    expect(p3).toBe(powPi.indexOf('$', 1));
    expect(findMathExitOffset(powPi, p3!)).toBe(powPi.length);

    const xiPow2 = '$x_i^{2}$';
    expect(findMathExitOffset(xiPow2, 1)).toBe(xiPow2.indexOf('^{2}') + 2);

    const xSubBrace = '$x_{i}$';
    expect(findMathExitOffset(xSubBrace, 1)).toBe(xSubBrace.indexOf('{i}') + 1);

    const noSpaces = '$a+b$';
    expect(findMathExitOffset(noSpaces, 1)).toBe(4);

    const negTerm = '$a = -x_i$';
    const n1 = findMathExitOffset(negTerm, 2);
    expect(n1).toBe(negTerm.indexOf('=') + 1);
    const n2 = findMathExitOffset(negTerm, n1!);
    expect(n2).toBe(negTerm.indexOf('$', 1));
    expect(findMathExitOffset(negTerm, n2!)).toBe(negTerm.length);
  });

  it('enters attached brackets directly on closing delimiters and walks \\text{...} word-by-word', () => {
    const rangleEmpty = '$\\langle x \\rangle_{}$';
    const intoSub = findMathExitOffset(rangleEmpty, rangleEmpty.indexOf('\\rangle'));
    expect(intoSub).toBe(rangleEmpty.indexOf('_{}') + 2);
    expect(findMathExitOffset(rangleEmpty, intoSub!)).toBe(rangleEmpty.indexOf('}') + 1);

    const rangleSub = '$\\langle x \\rangle_{n}$';
    expect(findMathExitOffset(rangleSub, rangleSub.indexOf('x') + 1)).toBe(rangleSub.indexOf('{n}') + 1);

    const parenPow = '$(a + b)^{2}$';
    expect(findMathExitOffset(parenPow, parenPow.indexOf('b') + 1)).toBe(parenPow.indexOf('{2}') + 1);

    const rightSub = '$\\left(x\\right)_{i}$';
    expect(findMathExitOffset(rightSub, rightSub.indexOf('x') + 1)).toBe(rightSub.indexOf('{i}') + 1);

    const textCmd = '$\\text{hello world}$';
    const t1 = findMathExitOffset(textCmd, textCmd.indexOf('hello'));
    expect(t1).toBe(textCmd.indexOf(' world}'));
    const t2 = findMathExitOffset(textCmd, t1!);
    expect(t2).toBe(textCmd.indexOf('}$'));
    expect(findMathExitOffset(textCmd, t2!)).toBe(textCmd.indexOf('}$') + 1);
  });
});
