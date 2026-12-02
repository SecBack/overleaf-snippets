<script lang="ts">
  import { formatSnippetsAsLaTeXSuite, parseSnippets } from '../../../core/parser/snippetParser';
  import type { Snippet } from '../../../shared/types';

  interface Props {
    snippets: Snippet[];
    onImport: (snippets: Snippet[]) => void;
    onReset: () => void;
  }

  let { snippets, onImport, onReset }: Props = $props();
  let fileInput: HTMLInputElement;
  let errorMsg = $state('');
  let confirmingReset = $state(false);

  // Trigger a client-side file download for exported JSON or raw LaTeX Suite snippets.
  function download(filename: string, content: string, type: string) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Parse an uploaded JSON or LaTeX Suite file and import its snippets if valid.
  async function handleFile(ev: Event) {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const content = await file.text();
    const res = parseSnippets(content);
    if (res.errors.length > 0) {
      errorMsg = res.errors[0] ?? 'Import failed';
    } else {
      errorMsg = '';
      onImport(res.snippets);
    }
    fileInput.value = '';
  }

  // Confirm reset and restore default snippets.
  function confirmReset() {
    confirmingReset = false;
    onReset();
  }
</script>

<div class="flex flex-wrap items-center gap-2">
  <input bind:this={fileInput} type="file" accept=".json,.txt,.js" class="hidden" onchange={handleFile} />
  <button type="button" onclick={() => fileInput.click()} class="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs hover:bg-slate-800 cursor-pointer">Import</button>
  <button type="button" onclick={() => download('overleaf-snippets.json', JSON.stringify(snippets, null, 2), 'application/json')} class="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs hover:bg-slate-800 cursor-pointer">Export JSON</button>
  <button type="button" onclick={() => download('overleaf-snippets.txt', formatSnippetsAsLaTeXSuite(snippets), 'text/plain')} class="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs hover:bg-slate-800 cursor-pointer">Export Raw</button>

  {#if confirmingReset}
    <button type="button" onclick={confirmReset} class="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 cursor-pointer">Confirm Reset</button>
    <button type="button" onclick={() => (confirmingReset = false)} class="rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 cursor-pointer">Cancel</button>
  {:else}
    <button type="button" onclick={() => (confirmingReset = true)} class="rounded-lg border border-rose-900/60 bg-rose-950/40 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-950 cursor-pointer">Reset Defaults</button>
  {/if}

  {#if errorMsg}
    <span class="text-xs text-rose-400">{errorMsg}</span>
  {/if}
</div>
