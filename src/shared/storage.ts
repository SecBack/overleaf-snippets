/// <reference types="chrome" />
import { DEFAULT_SNIPPETS } from '../core/defaultSnippets';
import type { ExtensionSettings, Snippet } from './types';

const STORAGE_KEY = 'oms_settings';

// Return a fresh copy of the default extension settings.
export function getDefaultSettings(): ExtensionSettings {
  return {
    enabled: true,
    showStatusBadge: true,
    showTabstopMarkers: true,
    autoFraction: true,
    snippets: DEFAULT_SNIPPETS.map((s) => ({ ...s })),
  };
}

// Backfill default categories onto stored snippets that predate category support.
function backfillCategories(snippets: Snippet[]): Snippet[] {
  const byId = new Map(DEFAULT_SNIPPETS.map((s) => [s.id, s.category]));
  const bySignature = new Map(DEFAULT_SNIPPETS.map((s) => [`${s.trigger}\0${s.replacement}`, s.category]));
  return snippets.map((s) => {
    if (s.category) return s;
    const matched = byId.get(s.id) ?? bySignature.get(`${s.trigger}\0${s.replacement}`);
    return matched ? { ...s, category: matched } : s;
  });
}

// Merge partial or unvalidated storage payloads with safe defaults.
function normalizeSettings(raw: unknown): ExtensionSettings {
  const defaults = getDefaultSettings();
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Partial<ExtensionSettings>;
  return {
    enabled: typeof obj.enabled === 'boolean' ? obj.enabled : defaults.enabled,
    showStatusBadge:
      typeof obj.showStatusBadge === 'boolean'
        ? obj.showStatusBadge
        : defaults.showStatusBadge,
    showTabstopMarkers:
      typeof obj.showTabstopMarkers === 'boolean'
        ? obj.showTabstopMarkers
        : defaults.showTabstopMarkers,
    autoFraction:
      typeof obj.autoFraction === 'boolean' ? obj.autoFraction : defaults.autoFraction,
    snippets: Array.isArray(obj.snippets) ? backfillCategories(obj.snippets) : defaults.snippets,
  };
}

// Load normalized extension settings from chrome.storage.local.
export async function loadSettings(): Promise<ExtensionSettings> {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return normalizeSettings(result[STORAGE_KEY]);
}

// Persist extension settings to chrome.storage.local, stripping any UI reactive proxies.
export async function saveSettings(settings: ExtensionSettings): Promise<void> {
  const plain = JSON.parse(JSON.stringify(settings)) as ExtensionSettings;
  await chrome.storage.local.set({ [STORAGE_KEY]: plain });
}

// Reset stored settings back to curated defaults and return them.
export async function resetSettings(): Promise<ExtensionSettings> {
  const defaults = getDefaultSettings();
  await saveSettings(defaults);
  return defaults;
}

// Subscribe to external chrome.storage.local changes for extension settings.
export function onSettingsChange(
  callback: (settings: ExtensionSettings) => void,
): () => void {
  const listener = (
    changes: Record<string, chrome.storage.StorageChange>,
    areaName: string,
  ) => {
    if (areaName !== 'local' || !(STORAGE_KEY in changes)) return;
    callback(normalizeSettings(changes[STORAGE_KEY].newValue));
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}
