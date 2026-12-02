<script lang="ts">
  import type { Snippet } from '../../../shared/types';

  interface Props {
    snippet: Snippet;
    isFirst: boolean;
    isLast: boolean;
    onToggle: (id: string) => void;
    onEdit: (snippet: Snippet) => void;
    onDelete: (id: string) => void;
    onMove: (id: string, delta: -1 | 1) => void;
  }

  let { snippet, isFirst, isLast, onToggle, onEdit, onDelete, onMove }: Props = $props();

  // Format newlines visibly so multiline environments remain readable inline without clipping text.
  function formatReplacement(value: string): string {
    return value.replace(/\n/g, '↵\n');
  }
</script>

<div class={`flex items-start gap-3 rounded-lg border px-3 py-2 text-sm transition-colors ${snippet.enabled ? 'border-slate-800 bg-slate-900/90' : 'border-slate-900 bg-slate-950 opacity-55'}`}>
  <input
    type="checkbox"
    class="accent-emerald-500 mt-1 h-4 w-4 shrink-0 cursor-pointer"
    checked={snippet.enabled}
    onchange={() => onToggle(snippet.id)}
    aria-label="Enable snippet"
  />

  <!-- Wrap code and descriptions instead of truncating so Ctrl+F highlights are always visible on screen. -->
  <div class="min-w-0 flex-1 grid grid-cols-12 items-start gap-2">
    <code class="col-span-3 break-all whitespace-pre-wrap rounded bg-slate-800 px-2 py-0.5 text-xs font-mono text-emerald-300">
      {snippet.trigger}
    </code>
    <code class="col-span-5 break-all whitespace-pre-wrap rounded bg-slate-950 px-2 py-0.5 text-xs font-mono text-sky-200">
      {formatReplacement(snippet.replacement)}
    </code>
    <div class="col-span-2 flex items-center gap-1 flex-wrap pt-0.5">
      {#each snippet.options.split('') as flag}
        <span class="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-amber-300">{flag}</span>
      {/each}
      {#if snippet.priority !== undefined}
        <span class="rounded bg-indigo-950 px-1.5 py-0.5 text-[10px] text-indigo-300">p:{snippet.priority}</span>
      {/if}
    </div>
    <span class="col-span-2 break-words text-xs text-slate-400 pt-0.5">
      {snippet.description ?? ''}
    </span>
  </div>

  <div class="flex items-center gap-1 shrink-0">
    <button type="button" disabled={isFirst} onclick={() => onMove(snippet.id, -1)} class="rounded px-1.5 py-1 text-xs text-slate-400 hover:bg-slate-800 disabled:opacity-30 cursor-pointer" title="Move up">↑</button>
    <button type="button" disabled={isLast} onclick={() => onMove(snippet.id, 1)} class="rounded px-1.5 py-1 text-xs text-slate-400 hover:bg-slate-800 disabled:opacity-30 cursor-pointer" title="Move down">↓</button>
    <button type="button" onclick={() => onEdit(snippet)} class="rounded px-2 py-1 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer">Edit</button>
    <button type="button" onclick={() => onDelete(snippet.id)} class="rounded px-2 py-1 text-xs text-rose-400 hover:bg-rose-950/60 cursor-pointer">Del</button>
  </div>
</div>
