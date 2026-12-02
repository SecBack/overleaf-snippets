import { DEFAULT_CATEGORIES } from '../../core/defaultSnippets';
import type { Snippet } from '../../shared/types';

export const UNCATEGORIZED = 'Uncategorized';

export interface SnippetGroup {
  name: string;
  items: Snippet[];
}

// Collect present category names in display order: defaults first, custom alphabetical, Uncategorized last.
export function collectCategories(snippets: Snippet[]): string[] {
  const known = new Set<string>(DEFAULT_CATEGORIES);
  const custom = new Set<string>();
  let hasUncategorized = false;

  for (const s of snippets) {
    if (!s.category) hasUncategorized = true;
    else if (!known.has(s.category)) custom.add(s.category);
  }

  return [
    ...DEFAULT_CATEGORIES.filter((c) => snippets.some((s) => s.category === c)),
    ...[...custom].sort(),
    ...(hasUncategorized ? [UNCATEGORIZED] : []),
  ];
}

// Filter snippets by selected category, option flag, and search substring.
export function filterSnippets(
  snippets: Snippet[],
  categoryFilter: string,
  flagFilter: string,
  search: string,
): Snippet[] {
  const query = search.trim().toLowerCase();
  return snippets.filter((s) => {
    const cat = s.category || UNCATEGORIZED;
    if (categoryFilter !== 'all' && cat !== categoryFilter) return false;
    if (flagFilter !== 'all' && !s.options.includes(flagFilter)) return false;
    if (!query) return true;
    return (
      s.trigger.toLowerCase().includes(query) ||
      s.replacement.toLowerCase().includes(query) ||
      (s.description?.toLowerCase().includes(query) ?? false) ||
      cat.toLowerCase().includes(query)
    );
  });
}

// Bucket filtered snippets into ordered `{ name, items }` sections matching `orderedCategories`.
export function groupSnippets(snippets: Snippet[], orderedCategories: string[]): SnippetGroup[] {
  const buckets = new Map<string, Snippet[]>();
  for (const s of snippets) {
    const cat = s.category || UNCATEGORIZED;
    const list = buckets.get(cat);
    if (list) list.push(s);
    else buckets.set(cat, [s]);
  }
  return orderedCategories
    .filter((name) => buckets.has(name))
    .map((name) => ({ name, items: buckets.get(name)! }));
}

// Swap `id` with its previous or next sibling inside the same category, or return null if at boundary.
export function swapSnippetInCategory(snippets: Snippet[], id: string, delta: -1 | 1): Snippet[] | null {
  const idx = snippets.findIndex((s) => s.id === id);
  if (idx < 0) return null;
  const cat = snippets[idx]?.category || UNCATEGORIZED;
  // Scan past snippets from other categories so reordering moves visibly within the current section.
  let target = idx + delta;
  while (target >= 0 && target < snippets.length) {
    if ((snippets[target]?.category || UNCATEGORIZED) === cat) break;
    target += delta;
  }
  if (target < 0 || target >= snippets.length) return null;
  const copy = [...snippets];
  [copy[idx], copy[target]] = [copy[target]!, copy[idx]!];
  return copy;
}
