/**
 * † DΛЯҠMΛŦŦΞЯ † - Content Script
 * Triggers background injection into page MAIN world at document-start,
 * and acts as an IPC bridge between MAIN world scripts and background service worker.
 */

(function() {
  // Request background to inject matching scripts if needed
  chrome.runtime.sendMessage({ action: 'injectMatchingScripts', url: window.location.href });

  // Listen for IPC messages from MAIN world user script environment
  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data || event.data.source !== 'DARK_MATTER_MAIN') {
      return;
    }

    const { id, action, payload } = event.data;
    if (!id || !action) return;

    // Relay to service worker
    chrome.runtime.sendMessage({ action, ...payload }, (response) => {
      const err = chrome.runtime.lastError;
      window.postMessage({
        source: 'DARK_MATTER_BG',
        id: id,
        response: response || null,
        error: err ? err.message : null
      }, '*');
    });
  });
})();
