<script lang="ts">
  import type { Snippet } from '../../../shared/types';
  import SnippetRow from './SnippetRow.svelte';

  interface Props {
    name: string;
    snippets: Snippet[];
    collapsed: boolean;
    reorderDisabled: boolean;
    onToggleCollapse: () => void;
    onToggle: (id: string) => void;
    onEdit: (snippet: Snippet) => void;
    onDelete: (id: string) => void;
    onMove: (id: string, delta: -1 | 1) => void;
  }

  let {
    name,
    snippets,
    collapsed,
    reorderDisabled,
    onToggleCollapse,
    onToggle,
    onEdit,
    onDelete,
    onMove,
  }: Props = $props();

  let activeCount = $derived(snippets.filter((s) => s.enabled).length);
</script>

<section class="rounded-xl border border-slate-800/90 bg-slate-900/40 overflow-hidden">
  <button
    type="button"
    onclick={onToggleCollapse}
    class="w-full flex items-center justify-between px-4 py-2.5 bg-slate-900/80 hover:bg-slate-800/70 text-left cursor-pointer"
  >
    <div class="flex items-center gap-2">
      <span class="text-xs text-slate-400 font-mono">{collapsed ? '▸' : '▾'}</span>
      <h2 class="text-sm font-semibold text-slate-100">{name}</h2>
    </div>
    <span class="text-xs text-slate-400 font-mono">{activeCount}/{snippets.length}</span>
  </button>

  {#if !collapsed}
    <div class="p-2 flex flex-col gap-1.5">
      {#each snippets as snippet, i (snippet.id)}
        <SnippetRow
          {snippet}
          isFirst={reorderDisabled || i === 0}
          isLast={reorderDisabled || i === snippets.length - 1}
          {onToggle}
          {onEdit}
          {onDelete}
          {onMove}
        />
      {/each}
    </div>
  {/if}
</section>
