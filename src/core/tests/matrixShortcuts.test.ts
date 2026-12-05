import { describe, expect, it } from 'vitest';
import {
  findEnclosingGridEnv,
  findGridEnvExitOffset,
  getGridEnterInsert,
  getGridTabInsert,
} from '../math/matrixShortcuts';

describe('matrixShortcuts', () => {
  it('detects matrix, cases, align*, and tabular environments including nested ones', () => {
    const bmat = '$$\\begin{bmatrix}\n\t1\n\\end{bmatrix}$$';
    expect(findEnclosingGridEnv(bmat, bmat.indexOf('1') + 1)).toBe('bmatrix');

    const nested = '\\begin{align*}\nA &= \\begin{pmatrix} a \\end{pmatrix}\n\\end{align*}';
    expect(findEnclosingGridEnv(nested, nested.indexOf(' a ') + 2)).toBe('pmatrix');
    expect(findEnclosingGridEnv(nested, nested.indexOf('A &='))).toBe('align*');

    const tab = '\\begin{tabular}{cc}\n  x & y\n\\end{tabular}';
    expect(findEnclosingGridEnv(tab, tab.indexOf('x') + 1)).toBe('tabular');

    const cases = '$$f(x) = \\begin{cases}\n\t1\n\\end{cases}$$';
    expect(findEnclosingGridEnv(cases, cases.indexOf('1') + 1)).toBe('cases');
  });

  it('suppresses grid shortcuts in prose, equation, comments, and \\text{...}', () => {
    expect(findEnclosingGridEnv('plain prose $x + 1$', 5)).toBeNull();
    expect(findEnclosingGridEnv('$x + 1$', 3)).toBeNull();
    expect(findEnclosingGridEnv('\\begin{equation}\nx = 1\n\\end{equation}', 20)).toBeNull();
    expect(findEnclosingGridEnv('\\begin{bmatrix}\n% 1\n\\end{bmatrix}', 19)).toBeNull();
    expect(findEnclosingGridEnv('\\begin{align*}\n\\intertext{where x}\n\\end{align*}', 28)).toBeNull();
  });

  it('computes Tab column separators cleanly', () => {
    const doc1 = '\\begin{bmatrix}\n\t1\n\\end{bmatrix}';
    expect(getGridTabInsert(doc1, doc1.indexOf('1') + 1)).toBe(' & ');

    const doc2 = '\\begin{bmatrix}\n\t1 \n\\end{bmatrix}';
    expect(getGridTabInsert(doc2, doc2.indexOf('1 ') + 2)).toBe('& ');

    const doc3 = '\\begin{bmatrix}\n\t\n\\end{bmatrix}';
    expect(getGridTabInsert(doc3, doc3.indexOf('\t') + 1)).toBe('& ');
  });

  it('computes Enter row breaks and skips empty, trailing \\\\, and \\begin lines', () => {
    const row = '\\begin{bmatrix}\n\t1 & 2\n\\end{bmatrix}';
    expect(getGridEnterInsert(row, row.indexOf('2') + 1)).toBe(' \\\\\n\t');

    const spaced = '\\begin{bmatrix}\n  1 & 2 \n\\end{bmatrix}';
    expect(getGridEnterInsert(spaced, spaced.indexOf('2 ') + 2)).toBe('\\\\\n  ');

    const emptyLine = '\\begin{bmatrix}\n\t\n\\end{bmatrix}';
    expect(getGridEnterInsert(emptyLine, emptyLine.indexOf('\t') + 1)).toBeNull();

    const alreadyBroken = '\\begin{bmatrix}\n\t1 & 2 \\\\\n\\end{bmatrix}';
    expect(getGridEnterInsert(alreadyBroken, alreadyBroken.indexOf('\\\\') + 2)).toBeNull();

    const afterBegin = '\\begin{tabular}{cc}\n\\end{tabular}';
    expect(getGridEnterInsert(afterBegin, afterBegin.indexOf('{cc}') + 4)).toBeNull();
  });

  it('finds matching \\end{env} offset even with nested same-name matrices', () => {
    const doc = '\\begin{bmatrix}\n\\begin{bmatrix} 1 \\end{bmatrix} & 2\n\\end{bmatrix} next';
    const cursorInsideOuter = doc.indexOf('& 2') + 3;
    const exit = findGridEnvExitOffset(doc, cursorInsideOuter);
    expect(doc.slice(exit!)).toBe(' next');
  });
});
