import { describe, expect, it } from 'vitest';
import { DEFAULT_SNIPPETS } from '../defaultSnippets';
import { formatSnippetsAsLaTeXSuite, parseSnippets } from '../parser/snippetParser';

describe('snippetParser', () => {
  it('parses JSON array format', () => {
    const json = JSON.stringify([
      { id: '1', trigger: 'mk', replacement: '$$0$', options: 'tA', enabled: true },
    ]);
    const res = parseSnippets(json);
    expect(res.errors).toEqual([]);
    expect(res.snippets).toHaveLength(1);
    expect(res.snippets[0]).toMatchObject({ trigger: 'mk', replacement: '$$0$', options: 'tA' });
  });

  it('parses Obsidian LaTeX Suite syntax with comments, trailing commas, and regex literals', () => {
    const raw = `[
      // Greek alpha
      { trigger: "@a", replacement: "\\\\alpha", options: "mA" },
      /* Regex with escaped slash and char class */
      { trigger: /([a-zA-Z])\\//, replacement: "\\\\frac{[[1]]}{$0}", options: "mA", priority: 5 },
      { trigger: /([/])/, replacement: "slash", options: "t", enabled: false, },
    ]`;
    const res = parseSnippets(raw);
    expect(res.errors).toEqual([]);
    expect(res.snippets).toHaveLength(3);
    expect(res.snippets[0]?.trigger).toBe('@a');
    expect(res.snippets[0]?.replacement).toBe('\\alpha');
    expect(res.snippets[1]?.trigger).toBe('([a-zA-Z])/');
    expect(res.snippets[1]?.options).toContain('r');
    expect(res.snippets[1]?.priority).toBe(5);
    expect(res.snippets[2]?.enabled).toBe(false);
  });

  it('reports invalid regex, syntax errors, and JS function replacements safely', () => {
    expect(parseSnippets('{not an array}').errors.length).toBeGreaterThan(0);
    expect(parseSnippets('[{ trigger: /(unclosed/, replacement: "x", options: "m" }]').errors[0]).toContain('invalid regex');
    const fnRes = parseSnippets('[{ trigger: "x", replacement: () => "y", options: "m" }]');
    expect(fnRes.errors.length).toBeGreaterThan(0);
  });

  it('round-trips via formatSnippetsAsLaTeXSuite', () => {
    const original = parseSnippets(`[
      { trigger: "sr", replacement: "^{2}", options: "mA" },
      { trigger: /([a-z])(\\d)/, replacement: "[[1]]_{[[2]]}", options: "rmA" }
    ]`).snippets;
    const formatted = formatSnippetsAsLaTeXSuite(original);
    const reparsed = parseSnippets(formatted);
    expect(reparsed.errors).toEqual([]);
    expect(reparsed.snippets.map((s) => s.trigger)).toEqual(['sr', '([a-z])(\\d)']);
  });

  it('round-trips all DEFAULT_SNIPPETS cleanly', () => {
    const formatted = formatSnippetsAsLaTeXSuite(DEFAULT_SNIPPETS);
    const reparsed = parseSnippets(formatted);
    expect(reparsed.errors).toEqual([]);
    expect(reparsed.snippets).toHaveLength(DEFAULT_SNIPPETS.length);
    expect(reparsed.snippets.map((s) => s.trigger)).toEqual(DEFAULT_SNIPPETS.map((s) => s.trigger));
    expect(reparsed.snippets.map((s) => s.replacement)).toEqual(DEFAULT_SNIPPETS.map((s) => s.replacement));
    expect(reparsed.snippets.map((s) => s.category)).toEqual(DEFAULT_SNIPPETS.map((s) => s.category));
  });
});
