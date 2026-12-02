<script lang="ts">
  import { formatSnippetsAsLaTeXSuite, parseSnippets } from '../../../core/parser/snippetParser';
  import type { Snippet } from '../../../shared/types';

  interface Props {
    snippets: Snippet[];
    onApply: (snippets: Snippet[]) => void;
  }

  let { snippets, onApply }: Props = $props();
  let text = $state('');
  let appliedMsg = $state('');

  // Keep raw editor text synchronized with external snippet changes.
  $effect(() => {
    text = formatSnippetsAsLaTeXSuite(snippets);
  });

  let validation = $derived(parseSnippets(text));

  // Commit parsed snippets when there are zero syntax or regex errors.
  function apply() {
    if (validation.errors.length > 0) return;
    onApply(validation.snippets);
    appliedMsg = `Applied ${validation.snippets.length} snippets`;
    setTimeout(() => (appliedMsg = ''), 2000);
  }
</script>

<div class="flex flex-col gap-3">
  <div class="flex items-center justify-between text-xs text-slate-400">
    <span>Obsidian LaTeX Suite syntax or JSON (regex literals like <code class="text-emerald-300">/@a/</code> supported; JS functions disabled for MV3 safety).</span>
    <span class="font-mono text-slate-300">{validation.snippets.length} parsed</span>
  </div>

  <textarea
    bind:value={text}
    rows="20"
    spellcheck="false"
    class="w-full rounded-xl border border-slate-800 bg-slate-900 p-3 font-mono text-xs leading-relaxed text-slate-100 focus:border-emerald-500 focus:outline-none"
  ></textarea>

  {#if validation.errors.length > 0}
    <div class="rounded-lg border border-rose-500/40 bg-rose-950/50 px-3 py-2 text-xs text-rose-300">
      {validation.errors.join(' | ')}
    </div>
  {/if}

  <div class="flex items-center justify-end gap-3">
    {#if appliedMsg}
      <span class="text-xs text-emerald-400">{appliedMsg}</span>
    {/if}
    <button
      type="button"
      onclick={apply}
      disabled={validation.errors.length > 0}
      class="rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-40 cursor-pointer"
    >
      Apply Raw Snippets
    </button>
  </div>
</div>
