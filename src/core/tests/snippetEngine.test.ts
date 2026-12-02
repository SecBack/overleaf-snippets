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
    expect(autoText('the mk')?.replacement).toBe('$$0$');

    const autoMath = (doc: string) =>
      matchSnippet({ doc, cursor: doc.length, mode: 'inline', snippets: DEFAULT_SNIPPETS, autoOnly: true, autoFraction: true });

    expect(autoMath('sin')?.replacement).toBe('\\sin');
    expect(autoMath('\\sin')).toBeNull();
    expect(autoMath('xrd')?.replacement).toBe('^{$0}$1');
    expect(autoMath('bf')?.replacement).toBe('\\mathbf{$0}$1');
    expect(autoMath('\\mathbf')).toBeNull();
  });
});
