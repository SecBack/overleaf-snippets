import type { Snippet } from '../../shared/types';

// Serialize snippets into readable Obsidian LaTeX Suite object-array syntax.
export function formatSnippetsAsLaTeXSuite(snippets: Snippet[]): string {
  const lines = snippets.map((s) => {
    // Regex triggers emit `/pattern/` with slashes escaped for literal syntax; plain triggers emit JSON strings.
    const trig = s.options.includes('r')
      ? `/${s.trigger.replace(/\//g, '\\/')}/`
      : JSON.stringify(s.trigger);
    const parts = [
      `trigger: ${trig}`,
      `replacement: ${JSON.stringify(s.replacement)}`,
      `options: ${JSON.stringify(s.options)}`,
    ];
    if (!s.enabled) parts.push('enabled: false');
    if (s.category) parts.push(`category: ${JSON.stringify(s.category)}`);
    if (s.priority !== undefined) parts.push(`priority: ${s.priority}`);
    if (s.description) parts.push(`description: ${JSON.stringify(s.description)}`);
    return `  { ${parts.join(', ')} }`;
  });
  return `[\n${lines.join(',\n')}\n]`;
}
