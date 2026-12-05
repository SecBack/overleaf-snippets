<script lang="ts">
  import { getDefaultSettings, loadSettings, saveSettings } from '../../shared/storage';
  import type { ExtensionSettings } from '../../shared/types';

  let settings = $state<ExtensionSettings>(getDefaultSettings());
  let loaded = $state(false);

  let enabledCount = $derived(settings.snippets.filter((s) => s.enabled).length);

  // Load saved extension settings once the popup mounts.
  $effect(() => {
    loadSettings().then((s) => {
      settings = s;
      loaded = true;
    });
  });

  // Flip a boolean setting and persist it immediately to chrome.storage.local.
  async function toggle(key: 'enabled' | 'showStatusBadge' | 'showTabstopMarkers' | 'autoFraction') {
    settings = { ...settings, [key]: !settings[key] };
    await saveSettings(settings);
  }

  // Open the full-tab Snippet Manager options page.
  function openManager() {
    chrome.runtime.openOptionsPage();
  }
</script>

<main class="w-80 p-4 bg-slate-950 text-slate-100 flex flex-col gap-3">
  <header class="flex items-center justify-between border-b border-slate-800 pb-2.5">
    <div class="flex items-center gap-2">
      <span class="inline-flex h-6 w-6 items-center justify-center rounded-md bg-emerald-500 text-xs font-bold text-slate-950">Σ</span>
      <div>
        <h1 class="text-sm font-semibold leading-tight">Math Snippets for Overleaf</h1>
        <p class="text-[11px] text-slate-400">{enabledCount} of {settings.snippets.length} active</p>
      </div>
    </div>
    <span class={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${settings.enabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}>
      {settings.enabled ? 'ON' : 'OFF'}
    </span>
  </header>

  <section class="flex flex-col gap-2 text-sm">
    <label class="flex items-center justify-between rounded-lg bg-slate-900 px-3 py-2 cursor-pointer hover:bg-slate-800/80">
      <span>Enable Snippets</span>
      <input type="checkbox" class="accent-emerald-500 h-4 w-4" checked={settings.enabled} disabled={!loaded} onchange={() => toggle('enabled')} />
    </label>

    <label class="flex items-center justify-between rounded-lg bg-slate-900 px-3 py-2 cursor-pointer hover:bg-slate-800/80">
      <span>Show MATH / TEXT Badge</span>
      <input type="checkbox" class="accent-emerald-500 h-4 w-4" checked={settings.showStatusBadge} disabled={!loaded} onchange={() => toggle('showStatusBadge')} />
    </label>

    <label class="flex items-center justify-between rounded-lg bg-slate-900 px-3 py-2 cursor-pointer hover:bg-slate-800/80">
      <span>Show Tab Jump Marker</span>
      <input type="checkbox" class="accent-emerald-500 h-4 w-4" checked={settings.showTabstopMarkers} disabled={!loaded} onchange={() => toggle('showTabstopMarkers')} />
    </label>

    <label class="flex items-center justify-between rounded-lg bg-slate-900 px-3 py-2 cursor-pointer hover:bg-slate-800/80">
      <span>Smart Auto-Fractions (1/)</span>
      <input type="checkbox" class="accent-emerald-500 h-4 w-4" checked={settings.autoFraction} disabled={!loaded} onchange={() => toggle('autoFraction')} />
    </label>
  </section>

  <button
    type="button"
    onclick={openManager}
    class="mt-1 w-full rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer"
  >
    Open Snippet Manager
  </button>
</main>
