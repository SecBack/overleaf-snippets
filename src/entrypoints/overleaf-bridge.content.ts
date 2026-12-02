import { loadSettings, onSettingsChange } from '../shared/storage';
import { BRIDGE_EVENTS, type ExtensionSettings } from '../shared/types';

// Broadcast the latest extension settings from the ISOLATED bridge to the MAIN world script.
function pushConfig(settings: ExtensionSettings): void {
  window.dispatchEvent(
    new CustomEvent(BRIDGE_EVENTS.CONFIG_UPDATE, { detail: settings }),
  );
}

export default defineContentScript({
  matches: ['https://*.overleaf.com/*'],
  world: 'ISOLATED',
  runAt: 'document_idle',
  // Initialize storage sync and respond to MAIN world config requests until extension invalidation.
  async main(ctx) {
    const initial = await loadSettings();
    pushConfig(initial);

    // Reply when the MAIN world script asks for initial settings after loading.
    const onRequest = () => {
      void loadSettings().then(pushConfig);
    };
    window.addEventListener(BRIDGE_EVENTS.REQUEST_CONFIG, onRequest);

    const unwatch = onSettingsChange(pushConfig);
    ctx.onInvalidated(() => {
      window.removeEventListener(BRIDGE_EVENTS.REQUEST_CONFIG, onRequest);
      unwatch();
    });
  },
});
