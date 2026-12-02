<script lang="ts">
  import { DEFAULT_CATEGORIES } from '../../core/defaultSnippets';
  import { getDefaultSettings, loadSettings, resetSettings, saveSettings } from '../../shared/storage';
  import type { ExtensionSettings, Snippet } from '../../shared/types';
  import CategorySection from './components/CategorySection.svelte';
  import ImportExportBar from './components/ImportExportBar.svelte';
  import RawEditor from './components/RawEditor.svelte';
  import SnippetForm from './components/SnippetForm.svelte';
  import {
    collectCategories,
    filterSnippets,
    groupSnippets,
    swapSnippetInCategory,
    UNCATEGORIZED,
  } from './snippetGrouping';

  let settings = $state<ExtensionSettings>(getDefaultSettings());
  let tab = $state<'visual' | 'raw'>('visual');
  let search = $state('');
  let flagFilter = $state('all');
  let categoryFilter = $state('all');
  let collapsed = $state<Record<string, boolean>>({});
  let editing = $state<Snippet | null>(null);
  let showForm = $state(false);
  let savedFlash = $state(false);

  // Load initial settings from chrome.storage.local on mount.
  $effect(() => {
    loadSettings().then((s) => (settings = s));
  });

  let isFiltered = $derived(
    search.trim().length > 0 || flagFilter !== 'all' || categoryFilter !== 'all',
  );
  let allCategories = $derived(collectCategories(settings.snippets));
  let filtered = $derived(filterSnippets(settings.snippets, categoryFilter, flagFilter, search));
  let grouped = $derived(groupSnippets(filtered, allCategories));
  let allCollapsed = $derived(grouped.length > 0 && grouped.every((g) => collapsed[g.name]));

  // Persist updated snippets to storage and briefly show the saved indicator.
  async function persist(nextSnippets: Snippet[]) {
    settings = { ...settings, snippets: nextSnippets };
    await saveSettings(settings);
    savedFlash = true;
    setTimeout(() => (savedFlash = false), 1500);
  }

  // Insert a newly created snippet or replace an edited one in place.
  function handleSaveSnippet(snippet: Snippet) {
    const exists = settings.snippets.some((s) => s.id === snippet.id);
    const next = exists
      ? settings.snippets.map((s) => (s.id === snippet.id ? snippet : s))
      : [snippet, ...settings.snippets];
    const savedCat = snippet.category || UNCATEGORIZED;
    collapsed = { ...collapsed, [savedCat]: false };
    showForm = false;
    editing = null;
    void persist(next);
  }

  // Open the snippet form for creating or editing and scroll it into view.
  function openForm(snippet: Snippet | null) {
    editing = snippet;
    showForm = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Move a snippet up or down within its category section.
  function moveSnippet(id: string, delta: -1 | 1) {
    const swapped = swapSnippetInCategory(settings.snippets, id, delta);
    if (swapped) void persist(swapped);
  }

  // Expand or collapse all currently visible category sections at once.
  function toggleAllCategories() {
    const nextState = !allCollapsed;
    const next: Record<string, boolean> = { ...collapsed };
    for (const g of grouped) next[g.name] = nextState;
    collapsed = next;
  }

  // Restore curated default snippets and settings.
  async function handleReset() {
    settings = await resetSettings();
  }
</script>

<main class="mx-auto max-w-5xl p-6 flex flex-col gap-5">
  <header class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
    <div class="flex items-center gap-3">
      <span class="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500 text-base font-bold text-slate-950">Σ</span>
      <div>
        <h1 class="text-lg font-semibold">Math Snippets for Overleaf</h1>
        <p class="text-xs text-slate-400">
          {settings.snippets.filter((s) => s.enabled).length} / {settings.snippets.length} active
          {#if savedFlash}<span class="ml-2 text-emerald-400">• Saved</span>{/if}
        </p>
      </div>
    </div>
    <ImportExportBar snippets={settings.snippets} onImport={persist} onReset={handleReset} />
  </header>

  <div class="flex flex-wrap items-center justify-between gap-3">
    <div class="inline-flex rounded-lg bg-slate-900 p-1 border border-slate-800">
      <button type="button" onclick={() => (tab = 'visual')} class={`rounded-md px-3 py-1 text-xs font-medium cursor-pointer ${tab === 'visual' ? 'bg-slate-800 text-white' : 'text-slate-400'}`}>Visual Editor</button>
      <button type="button" onclick={() => (tab = 'raw')} class={`rounded-md px-3 py-1 text-xs font-medium cursor-pointer ${tab === 'raw' ? 'bg-slate-800 text-white' : 'text-slate-400'}`}>Raw LaTeX Suite</button>
    </div>

    {#if tab === 'visual'}
      <div class="flex flex-wrap items-center gap-2">
        <div class="relative flex items-center">
          <input bind:value={search} placeholder="Search trigger, output..." class="rounded-lg border border-slate-800 bg-slate-900 pl-3 pr-7 py-1.5 text-xs focus:border-emerald-500 focus:outline-none" />
          {#if search}
            <button type="button" onclick={() => (search = '')} class="absolute right-2 text-xs text-slate-400 hover:text-slate-200 cursor-pointer" aria-label="Clear search">×</button>
          {/if}
        </div>
        <select bind:value={categoryFilter} class="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs">
          <option value="all">All categories</option>
          {#each allCategories as cat}
            <option value={cat}>{cat}</option>
          {/each}
        </select>
        <select bind:value={flagFilter} class="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs">
          <option value="all">All flags</option>
          <option value="m">m (Math)</option>
          <option value="M">M (Display)</option>
          <option value="n">n (Inline)</option>
          <option value="t">t (Text)</option>
          <option value="A">A (Auto)</option>
          <option value="r">r (Regex)</option>
        </select>
        <button type="button" onclick={toggleAllCategories} class="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer">
          {allCollapsed ? 'Expand All' : 'Collapse All'}
        </button>
        <button type="button" onclick={() => openForm(null)} class="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer">+ Add Snippet</button>
      </div>
    {/if}
  </div>

  {#if tab === 'visual'}
    {#if showForm}
      <SnippetForm
        initial={editing}
        categories={[...new Set([...DEFAULT_CATEGORIES, ...allCategories.filter((c) => c !== UNCATEGORIZED)])]}
        defaultCategory={categoryFilter !== 'all' && categoryFilter !== UNCATEGORIZED ? categoryFilter : ''}
        onSave={handleSaveSnippet}
        onCancel={() => { showForm = false; editing = null; }}
      />
    {/if}

    <div class="text-xs text-slate-400">Showing {filtered.length} of {settings.snippets.length} snippets</div>

    <div class="flex flex-col gap-3">
      {#each grouped as group (group.name)}
        <CategorySection
          name={group.name}
          snippets={group.items}
          collapsed={!!collapsed[group.name]}
          reorderDisabled={isFiltered}
          onToggleCollapse={() => (collapsed = { ...collapsed, [group.name]: !collapsed[group.name] })}
          onToggle={(id) => void persist(settings.snippets.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)))}
          onEdit={(s) => openForm(s)}
          onDelete={(id) => void persist(settings.snippets.filter((s) => s.id !== id))}
          onMove={moveSnippet}
        />
      {/each}
    </div>
  {:else}
    <RawEditor snippets={settings.snippets} onApply={persist} />
  {/if}
</main>
