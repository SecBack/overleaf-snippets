import { describe, expect, it } from 'vitest';
import { DEFAULT_SNIPPETS } from '../defaultSnippets';
import { matchSnippet } from '../engine/snippetEngine';
import type { Snippet } from '../../shared/types';

const customSnippets: Snippet[] = [
  { id: '1', trigger: 'mk', replacement: '$$0$', options: 'tA', enabled: true },
  { id: '2', trigger: 'dm', replacement: '$$\n$0\n$$', options: 'MA', enabled: true },
  { id: '3', trigger: 'inl', replacement: 'INLINE', options: 'nA', enabled: true },
  { id: '4', trigger: 'int', replacement: '\\int', options: 'm', enabled: true },
  { id: '5', trigger: 'sin', replacement: '\\sin', options: 'mAw', enabled: true },
  { id: '6', trigger: '([a-z])(\\d)', replacement: '[[1]]_{[[2]]}', options: 'rmA', enabled: true },
  { id: '7', trigger: 'off', replacement: 'NO', options: 'mA', enabled: false },
  { id: '8', trigger: 'ab', replacement: 'LOW', options: 'mA', enabled: true, priority: 1 },
  { id: '9', trigger: 'ab', replacement: 'HIGH', options: 'mA', enabled: true, priority: 10 },
];

describe('snippetEngine', () => {
  it('enforces mode flags m, M, n, t and auto/Tab flag A', () => {
    expect(matchSnippet({ doc: 'mk', cursor: 2, mode: 'text', snippets: customSnippets, autoOnly: true, autoFraction: false })?.replacement).toBe('$$0$');
    expect(matchSnippet({ doc: 'mk', cursor: 2, mode: 'inline', snippets: customSnippets, autoOnly: true, autoFraction: false })).toBeNull();
    expect(matchSnippet({ doc: 'dm', cursor: 2, mode: 'display', snippets: customSnippets, autoOnly: true, autoFraction: false })?.replacement).toBe('$$\n$0\n$$');
    expect(matchSnippet({ doc: 'dm', cursor: 2, mode: 'inline', snippets: customSnippets, autoOnly: true, autoFraction: false })).toBeNull();
    expect(matchSnippet({ doc: 'inl', cursor: 3, mode: 'inline', snippets: customSnippets, autoOnly: true, autoFraction: false })?.replacement).toBe('INLINE');
    expect(matchSnippet({ doc: 'inl', cursor: 3, mode: 'display', snippets: customSnippets, autoOnly: true, autoFraction: false })).toBeNull();
    expect(matchSnippet({ doc: 'int', cursor: 3, mode: 'inline', snippets: customSnippets, autoOnly: true, autoFraction: false })).toBeNull();
    expect(matchSnippet({ doc: 'int', cursor: 3, mode: 'inline', snippets: customSnippets, autoOnly: false, autoFraction: false })?.replacement).toBe('\\int');
  });

  it('respects word boundaries including backslash, priority, disabled, and comments', () => {
    expect(matchSnippet({ doc: '\\sin', cursor: 4, mode: 'inline', snippets: customSnippets, autoOnly: true, autoFraction: false })).toBeNull();
    expect(matchSnippet({ doc: 'asin', cursor: 4, mode: 'inline', snippets: customSnippets, autoOnly: true, autoFraction: false })).toBeNull();
    expect(matchSnippet({ doc: 'x + sin', cursor: 7, mode: 'inline', snippets: customSnippets, autoOnly: true, autoFraction: false })?.replacement).toBe('\\sin');
    expect(matchSnippet({ doc: 'ab', cursor: 2, mode: 'inline', snippets: customSnippets, autoOnly: true, autoFraction: false })?.replacement).toBe('HIGH');
    expect(matchSnippet({ doc: 'off', cursor: 3, mode: 'inline', snippets: customSnippets, autoOnly: true, autoFraction: false })).toBeNull();
    expect(matchSnippet({ doc: 'x2', cursor: 2, mode: 'inline', inComment: true, snippets: customSnippets, autoOnly: true, autoFraction: false })).toBeNull();
    expect(matchSnippet({ doc: 'x2', cursor: 2, mode: 'inline', snippets: customSnippets, autoOnly: true, autoFraction: false })?.replacement).toBe('x_{2}');
  });

  it('handles smart auto-fractions and // precedence', () => {
    const run = (doc: string, mode: 'text' | 'inline' | 'display' = 'inline') =>
      matchSnippet({ doc, cursor: doc.length, mode, snippets: DEFAULT_SNIPPETS, autoOnly: true, autoFraction: true });

    expect(run('1/')).toMatchObject({ from: 0, replacement: '\\frac{1}{$0}$1' });
    expect(run('(a+b)/')).toMatchObject({ from: 0, replacement: '\\frac{a+b}{$0}$1' });
    expect(run('((a+b)*c)/')).toMatchObject({ from: 0, replacement: '\\frac{(a+b)*c}{$0}$1' });
    expect(run('\\sin(x)/')).toMatchObject({ from: 0, replacement: '\\frac{\\sin(x)}{$0}$1' });
    expect(run('x_1^2/')).toMatchObject({ from: 0, replacement: '\\frac{x_1^2}{$0}$1' });
    expect(run('\\alpha/')).toMatchObject({ from: 0, replacement: '\\frac{\\alpha}{$0}$1' });
    expect(run('//')).toMatchObject({ from: 0, replacement: '\\frac{$0}{$1}$2' });
    expect(run('1/', 'text')).toBeNull();
  });

  it('prevents prose misfires and emits single backslash for default functions', () => {
    const autoText = (doc: string) =>
      matchSnippet({ doc, cursor: doc.length, mode: 'text', snippets: DEFAULT_SNIPPETS, autoOnly: true, autoFraction: true });

    expect(autoText('pumpkin')).toBeNull();
    expect(autoText('admin')).toBeNull();
    expect(autoText('equal')).toBeNull();
    expect(autoText('realize')).toBeNull();
    expect(autoText('html')).toBeNull();
    expect(autoText('5ml')).toBeNull();
    expect(autoText('the mk')?.replacement).toBe('$$0$');
    expect(autoText('the ml')?.replacement).toBe('$$$0$$');

    const autoMath = (doc: string) =>
      matchSnippet({ doc, cursor: doc.length, mode: 'inline', snippets: DEFAULT_SNIPPETS, autoOnly: true, autoFraction: true });

    expect(autoMath('ml')).toBeNull();

    expect(autoMath('sin')?.replacement).toBe('\\sin');
    expect(autoMath('\\sin')).toBeNull();
    expect(autoMath('xrd')?.replacement).toBe('^{$0}$1');
    expect(autoMath('bf')?.replacement).toBe('\\mathbf{$0}$1');
    expect(autoMath('\\mathbf')).toBeNull();
    expect(autoMath('mu')?.replacement).toBe('\\mu');
    expect(autoMath('alpha')?.replacement).toBe('\\alpha');
    expect(autoMath('Delta')?.replacement).toBe('\\Delta');
    expect(autoMath('varepsilon')?.replacement).toBe('\\varepsilon');
    expect(autoMath('beta')?.replacement).toBe('\\beta');
    expect(autoMath('\\mu')).toBeNull();
    expect(autoMath('amu')).toBeNull();
    expect(autoMath('leq')?.replacement).toBe('\\leq');
    expect(autoMath('\\leq')).toBeNull();
    expect(autoMath('geq')?.replacement).toBe('\\geq');
    expect(autoMath('in')?.replacement).toBe('\\in');
    expect(autoMath('\\in')).toBeNull();
    expect(autoMath('reals')?.replacement).toBe('\\mathbb{R}');
    expect(autoMath('naturals')?.replacement).toBe('\\mathbb{N}');
    expect(autoMath('integers')?.replacement).toBe('\\mathbb{Z}');
    expect(autoMath('\\integers')?.replacement).toBe('\\mathbb{Z}');
    expect(autoMath('rationals')?.replacement).toBe('\\mathbb{Q}');
    expect(autoMath('complex')?.replacement).toBe('\\mathbb{C}');
    expect(autoMath('cdot')?.replacement).toBe('\\cdot');
    expect(autoMath('\\cdot')).toBeNull();
    expect(autoMath('xdot')?.replacement).toBe('\\dot{x}');
    expect(autoMath('xhat')?.replacement).toBe('\\hat{x}');
    expect(autoMath('\\muhat')?.replacement).toBe('\\hat{\\mu}');
    expect(autoMath('\\alphabar')?.replacement).toBe('\\bar{\\alpha}');
    expect(autoMath('\\thetavec')?.replacement).toBe('\\vec{\\theta}');
    expect(autoMath('\\phidot')?.replacement).toBe('\\dot{\\phi}');
    expect(autoMath('\\sigmatilde')?.replacement).toBe('\\tilde{\\sigma}');
    expect(autoMath('\\Omegahat')?.replacement).toBe('\\hat{\\Omega}');
    expect(autoMath('hat')?.replacement).toBe('\\hat{$0}$1');
    expect(autoMath('bar')?.replacement).toBe('\\bar{$0}$1');
    expect(autoMath('vec')?.replacement).toBe('\\vec{$0}$1');
    expect(autoMath('dot')?.replacement).toBe('\\dot{$0}$1');
    expect(autoMath('tilde')?.replacement).toBe('\\tilde{$0}$1');
    expect(autoMath('\\hat')).toBeNull();
    expect(autoMath('\\widehat')).toBeNull();
    expect(autoMath('\\widetilde')).toBeNull();
    expect(autoMath('\\vdot')).toBeNull();
    expect(autoMath('\\ldot')).toBeNull();
    expect(autoMath('\\ddot')).toBeNull();
    expect(autoMath('\\dddot')).toBeNull();
    expect(autoMath('\\hbar')).toBeNull();
    expect(autoMath('\\overbar')).toBeNull();
    expect(autoMath('\\underbar')).toBeNull();
    expect(autoMath('\\bigodot')).toBeNull();
    expect(autoText('hat')).toBeNull();
    expect(autoMath('times')?.replacement).toBe('\\times');
    expect(autoMath('\\times')).toBeNull();
    expect(autoMath('average')?.replacement).toBe('\\left\\langle $0 \\right\\rangle$1');
    expect(autoMath('xaverage')).toBeNull();
    expect(autoMath('x_')).toEqual({ from: 1, to: 2, replacement: '_{$0}$1', snippetId: expect.any(String) });
    expect(autoMath('\\alpha_')).toEqual({ from: 6, to: 7, replacement: '_{$0}$1', snippetId: expect.any(String) });
    expect(autoMath('(a+b)_')).toEqual({ from: 5, to: 6, replacement: '_{$0}$1', snippetId: expect.any(String) });
    expect(autoMath('x^{2}_')).toEqual({ from: 5, to: 6, replacement: '_{$0}$1', snippetId: expect.any(String) });
    expect(autoMath('\\_')).toBeNull();
    expect(autoMath('$_')).toBeNull();
    expect(autoMath(' _')).toBeNull();
    expect(autoText('foo_')).toBeNull();
  });
});
