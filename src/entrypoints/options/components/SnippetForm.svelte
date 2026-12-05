<script lang="ts">
  import type { Snippet } from '../../../shared/types';

  const NEW_CATEGORY = '__new__';

  interface Props {
    initial: Snippet | null;
    categories: string[];
    defaultCategory?: string;
    onSave: (snippet: Snippet) => void;
    onCancel: () => void;
  }

  let { initial, categories, defaultCategory = '', onSave, onCancel }: Props = $props();

  const FLAG_HELP = [
    ['m', 'Any math'],
    ['M', 'Display math'],
    ['n', 'Inline math'],
    ['t', 'Text mode'],
    ['A', 'Auto-expand'],
    ['r', 'Regex'],
    ['w', 'Word boundary'],
  ] as const;

  let trigger = $state('');
  let replacement = $state('');
  let options = $state('mA');
  let selectedCategory = $state('');
  let customCategory = $state('');
  let priority = $state<number | null>(null);
  let description = $state('');

  // Sync form inputs whenever the edited snippet or default category changes.
  $effect(() => {
    trigger = initial?.trigger ?? '';
    replacement = initial?.replacement ?? '';
    options = initial?.options ?? 'mA';
    const nextCat = initial?.category ?? defaultCategory;
    if (nextCat && !categories.includes(nextCat)) {
      selectedCategory = NEW_CATEGORY;
      customCategory = nextCat;
    } else {
      selectedCategory = nextCat;
      customCategory = '';
    }
    priority = initial?.priority ?? null;
    description = initial?.description ?? '';
  });

  let regexError = $derived.by(() => {
    if (!options.includes('r') || !trigger) return '';
    try {
      new RegExp(trigger);
      return '';
    } catch (err) {
      return (err as Error).message;
    }
  });

  // Add or remove a single option flag character on the options string.
  function toggleFlag(flag: string) {
    options = options.includes(flag) ? options.replaceAll(flag, '') : options + flag;
  }

  // Validate fields and emit the new or updated Snippet back to the parent list.
  function submit(ev: SubmitEvent) {
    ev.preventDefault();
    if (!trigger.trim() || regexError) return;
    const resolvedCategory =
      selectedCategory === NEW_CATEGORY ? customCategory.trim() : selectedCategory.trim();
    onSave({
      id: initial?.id ?? `custom-${Date.now()}`,
      trigger,
      replacement,
      options,
      enabled: initial?.enabled ?? true,
      ...(resolvedCategory ? { category: resolvedCategory } : {}),
      ...(typeof priority === 'number' && Number.isFinite(priority) ? { priority } : {}),
      ...(description.trim() ? { description: description.trim() } : {}),
    });
  }
</script>

<form onsubmit={submit} class="rounded-xl border border-emerald-500/40 bg-slate-900 p-4 flex flex-col gap-3">
  <div class="flex items-center justify-between">
    <h2 class="text-sm font-semibold text-emerald-300">{initial ? 'Edit Snippet' : 'New Snippet'}</h2>
    <button type="button" onclick={onCancel} class="text-xs text-slate-400 hover:text-slate-200 cursor-pointer">Cancel</button>
  </div>

  <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
    <label class="flex flex-col gap-1 text-xs">
      <span class="text-slate-400">Trigger</span>
      <input bind:value={trigger} required class="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-sm focus:border-emerald-500 focus:outline-none" placeholder="e.g. mu or rd" />
    </label>
    <div class="flex flex-col gap-1 text-xs">
      <label class="flex flex-col gap-1">
        <span class="text-slate-400">Category</span>
        <select bind:value={selectedCategory} class="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm focus:border-emerald-500 focus:outline-none">
          <option value="">Uncategorized</option>
          {#each categories as cat}
            <option value={cat}>{cat}</option>
          {/each}
          <option value={NEW_CATEGORY}>+ New category...</option>
        </select>
      </label>
      {#if selectedCategory === NEW_CATEGORY}
        <input bind:value={customCategory} required class="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm focus:border-emerald-500 focus:outline-none" placeholder="New category name" />
      {/if}
    </div>
    <label class="flex flex-col gap-1 text-xs">
      <span class="text-slate-400">Description (optional)</span>
      <input bind:value={description} class="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm focus:border-emerald-500 focus:outline-none" placeholder="Short label" />
    </label>
  </div>

  <label class="flex flex-col gap-1 text-xs">
    <span class="text-slate-400">Replacement (empty {'{}'}, (), [] auto-place cursor inside; or use $0, $1 and [[1]] regex groups)</span>
    <!-- Pass placeholder as a JS string expression so Svelte does not parse `$0`/`$1` braces as store syntax. -->
    <textarea bind:value={replacement} rows="2" class="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-sm focus:border-emerald-500 focus:outline-none" placeholder={'\\frac{$0}{$1}$2'}></textarea>
  </label>

  <div class="flex flex-wrap items-center justify-between gap-3">
    <div class="flex flex-wrap gap-1.5">
      {#each FLAG_HELP as [flag, title]}
        <button
          type="button"
          onclick={() => toggleFlag(flag)}
          {title}
          class={`rounded-md px-2 py-1 text-xs font-mono border cursor-pointer ${options.includes(flag) ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300' : 'border-slate-700 bg-slate-950 text-slate-400'}`}
        >
          {flag} <span class="font-sans text-[11px] opacity-75">{title}</span>
        </button>
      {/each}
    </div>

    <label class="flex items-center gap-1.5 text-xs">
      <span class="text-slate-400">Priority</span>
      <input bind:value={priority} type="number" class="w-20 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-mono" placeholder="0" />
    </label>
  </div>

  {#if regexError}
    <p class="text-xs text-rose-400">Invalid regex: {regexError}</p>
  {/if}

  <div class="flex justify-end gap-2">
    <button type="submit" disabled={!trigger.trim() || !!regexError} class="rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-40 cursor-pointer">
      {initial ? 'Update Snippet' : 'Add Snippet'}
    </button>
  </div>
</form>
