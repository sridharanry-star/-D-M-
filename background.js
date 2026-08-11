/**
 * † DΛЯҠMΛŦŦΞЯ † - Background Service Worker (Manifest V3)
 */

const DEFAULT_SCRIPTS = [
  {
    id: "script_sample",
    name: "Sample Custom Script",
    version: "1.0.0",
    description: "Demonstration script loaded via Dark Matter",
    author: "RYUGA",
    match: "*://*/*",
    matches: ["*://*/*"],
    enabled: false,
    code: `// ==UserScript==
// @name         Sample Custom Script
// @match        *://*/*
// @version      1.0.0
// ==UserScript==
console.log("⚡ [Dark Matter] Custom user script active on:", location.href);`
  }
];

// Active per-tab menu commands registered via GM_registerMenuCommand
const tabMenuCommands = new Map();

// Declarative Net Request: Remove CSP rules on target sites
async function setupCSPRules() {
  try {
    if (chrome.declarativeNetRequest) {
      await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: [1001, 1002],
        addRules: [
          {
            id: 1001,
            priority: 1,
            action: {
              type: "modifyHeaders",
              responseHeaders: [
                { header: "content-security-policy", operation: "remove" },
                { header: "content-security-policy-report-only", operation: "remove" }
              ]
            },
            condition: {
              resourceTypes: ["main_frame", "sub_frame", "stylesheet", "script", "xmlhttprequest", "other"]
            }
          }
        ]
      });
      console.log("⚡ [† DΛЯҠMΛŦŦΞЯ †] Dynamic CSP rules registered");
    }
  } catch (err) {
    console.error("⚡ [† DΛЯҠMΛŦŦΞЯ †] Error setting CSP rules:", err);
  }
}

// Initialize Storage on Install
chrome.runtime.onInstalled.addListener(async () => {
  const data = await chrome.storage.local.get(['scripts', 'extensionEnabled']);
  if (!data.scripts) {
    await chrome.storage.local.set({ scripts: DEFAULT_SCRIPTS });
  }
  if (data.extensionEnabled === undefined) {
    await chrome.storage.local.set({ extensionEnabled: true });
  }
  await setupCSPRules();
  console.log('⚡ [† DΛЯҠMΛŦŦΞЯ †] Extension Installed & Ready');
});

chrome.runtime.onStartup.addListener(setupCSPRules);
setupCSPRules();

function matchesPattern(pattern, urlStr) {
  if (!pattern || pattern === '*://*/*' || pattern === '<all_urls>' || pattern === '*') return true;
  try {
    let p = pattern.trim();
    if (p.startsWith('@match')) p = p.replace(/^@match\s+/, '').trim();
    
    let regexStr = '^';
    if (p.startsWith('*://')) {
      regexStr += 'https?://';
      p = p.slice(4);
    } else if (p.startsWith('http://')) {
      regexStr += 'http://';
      p = p.slice(7);
    } else if (p.startsWith('https://')) {
      regexStr += 'https://';
      p = p.slice(8);
    } else {
      regexStr += '(https?://)?';
    }

    if (p.startsWith('*.')) {
      regexStr += '([^/]+\\.)?';
      p = p.slice(2);
    }

    p = p.replace(/\./g, '\\.')
         .replace(/\*/g, '.*')
         .replace(/\?/g, '.');

    regexStr += p + '$';
    const regex = new RegExp(regexStr, 'i');
    return regex.test(urlStr);
  } catch (e) {
    return false;
  }
}

function isScriptMatching(script, urlStr) {
  if (!script || script.enabled === false) return false;
  const patterns = Array.isArray(script.matches) && script.matches.length > 0 
    ? script.matches 
    : [script.match || '*://*/*'];
  return patterns.some(p => matchesPattern(p, urlStr));
}

function isNewerVersion(oldVer, newVer) {
  if (!oldVer || !newVer) return false;
  const p1 = String(oldVer).split('.').map(n => parseInt(n, 10) || 0);
  const p2 = String(newVer).split('.').map(n => parseInt(n, 10) || 0);
  const len = Math.max(p1.length, p2.length);
  for (let i = 0; i < len; i++) {
    const v1 = p1[i] || 0;
    const v2 = p2[i] || 0;
    if (v2 > v1) return true;
    if (v2 < v1) return false;
  }
  return false;
}

// Injects matching user scripts directly into MAIN world at document-start via chrome.scripting
async function injectScriptsForTab(tabId, frameId, url) {
  if (!tabId || !url || url.startsWith('chrome://') || url.startsWith('edge://') || url.startsWith('about:')) return;
  
  const data = await chrome.storage.local.get(['scripts', 'extensionEnabled']);
  if (!data.extensionEnabled) return;

  const scripts = data.scripts || [];
  const matching = scripts.filter(s => isScriptMatching(s, url));
  if (matching.length === 0) return;

  for (const script of matching) {
    try {
      await chrome.scripting.executeScript({
        target: { tabId, frameIds: [frameId || 0] },
        world: 'MAIN',
        injectImmediately: true,
        func: (scriptCode, scriptName, scriptId) => {
          // UnsafeWindow setup
          if (typeof window.unsafeWindow === 'undefined') window.unsafeWindow = window;
          if (typeof unsafeWindow === 'undefined') var unsafeWindow = window;

          // Helper for posting IPC messages through content script bridge
          function sendIPC(action, payload) {
            return new Promise((resolve, reject) => {
              const msgId = 'dm_ipc_' + Math.random().toString(36).substring(2, 9);
              function onResponse(event) {
                if (event.source === window && event.data && event.data.source === 'DARK_MATTER_BG' && event.data.id === msgId) {
                  window.removeEventListener('message', onResponse);
                  if (event.data.error) reject(new Error(event.data.error));
                  else resolve(event.data.response);
                }
              }
              window.addEventListener('message', onResponse);
              window.postMessage({ source: 'DARK_MATTER_MAIN', id: msgId, action, payload }, '*');
            });
          }

          // GM_info
          window.GM_info = {
            scriptHandler: "Dark Matter",
            scriptWillUpdate: true,
            version: "3.0.0",
            script: {
              name: scriptName || "Userscript",
              version: "1.0.0",
              description: "",
              matches: []
            }
          };
          var GM_info = window.GM_info;

          // GM_getResourceText & GM_getResourceURL
          window.GM_getResourceText = window.GM_getResourceText || function() { return ""; };
          var GM_getResourceText = window.GM_getResourceText;

          window.GM_getResourceURL = window.GM_getResourceURL || function() { return ""; };
          var GM_getResourceURL = window.GM_getResourceURL;

          // GM_log
          window.GM_log = function(...args) {
            console.log('%c[† DΛЯҠMΛŦŦΞЯ †]', 'color: #00f0ff; font-weight: bold;', ...args);
          };
          var GM_log = window.GM_log;

          // GM_addStyle
          window.GM_addStyle = function(css) {
            const style = document.createElement('style');
            style.textContent = css;
            (document.head || document.documentElement).appendChild(style);
            return style;
          };
          var GM_addStyle = window.GM_addStyle;

          // GM_openInTab
          window.GM_openInTab = function(url, options) {
            const active = typeof options === 'boolean' ? !options : (options?.active ?? true);
            sendIPC('openInTab', { url, active });
          };
          var GM_openInTab = window.GM_openInTab;

          // GM_notification
          window.GM_notification = function(details, title, image, onclick) {
            let opts = {};
            if (typeof details === 'string') {
              opts = { text: details, title: title || scriptName, image };
            } else {
              opts = details || {};
            }
            sendIPC('showNotification', opts);
          };
          var GM_notification = window.GM_notification;

          // GM_setClipboard
          window.GM_setClipboard = function(text, type) {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(text).catch(() => {});
            } else {
              sendIPC('setClipboard', { text, type });
            }
          };
          var GM_setClipboard = window.GM_setClipboard;

          // GM_registerMenuCommand
          window.GM_registerMenuCommand = function(caption, commandFunc, accessKey) {
            const commandId = 'cmd_' + Math.random().toString(36).substring(2, 8);
            window['__dm_cmd_' + commandId] = commandFunc;
            sendIPC('registerMenuCommand', { caption, commandId, scriptId, scriptName });
          };
          var GM_registerMenuCommand = window.GM_registerMenuCommand;

          // GM Storage APIs (localStorage backed + async background sync)
          const storagePrefix = '__dm_val_' + (scriptId || 'default') + '_';

          window.GM_getValue = function(key, defaultValue) {
            try {
              const val = localStorage.getItem(storagePrefix + key);
              if (val === null || val === undefined) return defaultValue;
              return JSON.parse(val);
            } catch (e) {
              return defaultValue;
            }
          };
          var GM_getValue = window.GM_getValue;

          window.GM_setValue = function(key, value) {
            try {
              localStorage.setItem(storagePrefix + key, JSON.stringify(value));
              sendIPC('setValue', { scriptId, key, value });
            } catch (e) {}
          };
          var GM_setValue = window.GM_setValue;

          window.GM_deleteValue = function(key) {
            try {
              localStorage.removeItem(storagePrefix + key);
              sendIPC('deleteValue', { scriptId, key });
            } catch (e) {}
          };
          var GM_deleteValue = window.GM_deleteValue;

          window.GM_listValues = function() {
            const keys = [];
            try {
              for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && k.startsWith(storagePrefix)) {
                  keys.push(k.slice(storagePrefix.length));
                }
              }
            } catch (e) {}
            return keys;
          };
          var GM_listValues = window.GM_listValues;

          // GM_xmlhttpRequest (Background proxied to bypass CORS/CSP and handle Blob/ArrayBuffer responseTypes)
          window.GM_xmlhttpRequest = function(details) {
            sendIPC('xmlhttpRequest', {
              details: {
                url: details.url,
                method: details.method || 'GET',
                headers: details.headers || {},
                data: details.data || details.body
              }
            }).then(res => {
              if (!res || !res.success) {
                if (details.onerror) details.onerror({ error: res ? res.error : 'Network error' });
                return;
              }

              const uint8 = new Uint8Array(res.bytes || []);
              const buffer = uint8.buffer;
              const decoder = new TextDecoder('utf-8');
              const text = decoder.decode(uint8);

              let formattedResponse = text;
              if (details.responseType === 'blob') {
                formattedResponse = new Blob([buffer]);
              } else if (details.responseType === 'arraybuffer') {
                formattedResponse = buffer;
              } else if (details.responseType === 'json') {
                try { formattedResponse = JSON.parse(text); } catch(e) {}
              }

              const respObj = {
                status: res.status,
                statusText: res.statusText,
                responseText: text,
                responseHeaders: res.responseHeaders || '',
                response: formattedResponse,
                finalUrl: res.finalUrl || details.url,
                readyState: 4,
                blob: () => Promise.resolve(new Blob([buffer])),
                arrayBuffer: () => Promise.resolve(buffer),
                text: () => Promise.resolve(text),
                json: () => Promise.resolve(JSON.parse(text))
              };

              if (details.onload) details.onload(respObj);
            }).catch(err => {
              if (details.onerror) details.onerror({ error: err.message || String(err) });
            });
          };
          var GM_xmlhttpRequest = window.GM_xmlhttpRequest;

          // Modern GM.* Promises facade
          window.GM = {
            getValue: (k, d) => Promise.resolve(window.GM_getValue(k, d)),
            setValue: (k, v) => { window.GM_setValue(k, v); return Promise.resolve(); },
            deleteValue: (k) => { window.GM_deleteValue(k); return Promise.resolve(); },
            listValues: () => Promise.resolve(window.GM_listValues()),
            xmlHttpRequest: (details) => new Promise((res, rej) => {
              window.GM_xmlhttpRequest({
                ...details,
                onload: (r) => { if (details.onload) details.onload(r); res(r); },
                onerror: (e) => { if (details.onerror) details.onerror(e); rej(e); }
              });
            }),
            addStyle: (css) => Promise.resolve(window.GM_addStyle(css)),
            openInTab: (url, opts) => Promise.resolve(window.GM_openInTab(url, opts)),
            notification: (d, t, i, c) => Promise.resolve(window.GM_notification(d, t, i, c)),
            setClipboard: (t, type) => Promise.resolve(window.GM_setClipboard(t, type)),
            log: (...a) => window.GM_log(...a)
          };

          // Guard against duplicate execution per document lifecycle
          if (window['__dm_loaded_' + scriptId]) return;
          window['__dm_loaded_' + scriptId] = true;

          try {
            (0, eval)(scriptCode);
            console.log("⚡ [† DΛЯҠMΛŦŦΞЯ †] Injected script:", scriptName);
          } catch (e) {
            console.error("⚡ [† DΛЯҠMΛŦŦΞЯ †] Error in script '" + scriptName + "':", e);
          }
        },
        args: [script.code, script.name || script.id, script.id]
      });
    } catch (e) {
      console.error("⚡ [† DΛЯҠMΛŦŦΞЯ †] Injection failed for " + script.name + ":", e);
    }
  }
}

// Navigation listeners for immediate document-start MAIN world injection
if (chrome.webNavigation) {
  chrome.webNavigation.onCommitted.addListener((details) => {
    // Only inject into top-level main frame (frameId === 0)
    if (details.frameId === 0 && details.url) {
      injectScriptsForTab(details.tabId, details.frameId, details.url);
    }
  });
}

// Update Extension Badge
async function updateBadge(tabId, url) {
  if (!tabId || !url) return;
  const data = await chrome.storage.local.get(['scripts', 'extensionEnabled']);
  if (!data.extensionEnabled) {
    chrome.action.setBadgeText({ tabId, text: 'OFF' });
    chrome.action.setBadgeBackgroundColor({ tabId, color: '#64748b' });
    return;
  }

  const scripts = data.scripts || [];
  const matching = scripts.filter(s => isScriptMatching(s, url));
  
  if (matching.length > 0) {
    chrome.action.setBadgeText({ tabId, text: String(matching.length) });
    chrome.action.setBadgeBackgroundColor({ tabId, color: '#00f0ff' });
  } else {
    chrome.action.setBadgeText({ tabId, text: '' });
  }
}

// Tab Listeners for Badge & Cleanup
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    updateBadge(tabId, tab.url);
  }
});
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    if (tab && tab.url) updateBadge(tab.id, tab.url);
  } catch (e) {}
});
chrome.tabs.onRemoved.addListener((tabId) => {
  tabMenuCommands.delete(tabId);
});

// Message Listener
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  const handleMessage = async () => {
    const action = request.action || request.method;

    if (action === 'injectMatchingScripts') {
      const tabId = sender.tab?.id;
      const url = request.url || sender.tab?.url;
      if (tabId && url) {
        await injectScriptsForTab(tabId, sender.frameId || 0, url);
      }
      return { success: true };
    }

    if (action === 'updateBadge') {
      const tab = sender.tab;
      if (tab && tab.id && tab.url) updateBadge(tab.id, tab.url);
      return { success: true };
    }

    if (action === 'getAllScripts' || action === 'getScripts') {
      const data = await chrome.storage.local.get(['scripts', 'extensionEnabled']);
      return { scripts: data.scripts || [], extensionEnabled: data.extensionEnabled ?? true };
    }

    if (action === 'getMatchingScripts') {
      const url = request.url || sender.tab?.url;
      const data = await chrome.storage.local.get(['scripts', 'extensionEnabled']);
      if (!data.extensionEnabled) return { scripts: [], extensionEnabled: false };
      const scripts = data.scripts || [];
      const matching = scripts.filter(s => isScriptMatching(s, url));
      return { scripts: matching, extensionEnabled: true };
    }

    if (action === 'saveScript') {
      const data = await chrome.storage.local.get(['scripts']);
      let scripts = data.scripts || [];
      const script = request.script;
      
      const existingIdx = scripts.findIndex(s => s.id === script.id);
      if (existingIdx !== -1) {
        scripts[existingIdx] = script;
      } else {
        if (!script.id) script.id = 'script_' + Date.now();
        scripts.push(script);
      }
      
      await chrome.storage.local.set({ scripts });
      return { success: true, script };
    }

    if (action === 'deleteScript') {
      const data = await chrome.storage.local.get(['scripts']);
      let scripts = (data.scripts || []).filter(s => s.id !== request.id);
      await chrome.storage.local.set({ scripts });
      return { success: true };
    }

    if (action === 'toggleScript') {
      const data = await chrome.storage.local.get(['scripts', 'extensionEnabled']);
      let scripts = data.scripts || [];
      const script = scripts.find(s => s.id === request.id);
      if (script) {
        script.enabled = request.enabled !== undefined ? request.enabled : !script.enabled;
        await chrome.storage.local.set({ scripts });
      }

      // Update badge across open tabs immediately
      const tabs = await chrome.tabs.query({});
      for (const tab of tabs) {
        if (tab.id && tab.url) {
          await updateBadge(tab.id, tab.url);
        }
      }

      // Live inject script into active tab if enabled and matching
      const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (script && script.enabled && data.extensionEnabled && activeTab && activeTab.id && activeTab.url) {
        if (isScriptMatching(script, activeTab.url)) {
          await injectScriptsForTab(activeTab.id, 0, activeTab.url);
        }
      }

      return { success: true, enabled: script ? script.enabled : false };
    }

    if (action === 'toggleExtension') {
      const data = await chrome.storage.local.get(['extensionEnabled']);
      const newState = request.enabled !== undefined ? request.enabled : !data.extensionEnabled;
      await chrome.storage.local.set({ extensionEnabled: newState });

      // Update badge across open tabs immediately
      const tabs = await chrome.tabs.query({});
      for (const tab of tabs) {
        if (tab.id && tab.url) {
          await updateBadge(tab.id, tab.url);
        }
      }
      return { success: true, extensionEnabled: newState };
    }

    // --- GM_* IPC Handlers ---
    if (action === 'xmlhttpRequest') {
      const details = request.details || {};
      try {
        const fetchOpts = {
          method: details.method || 'GET',
          headers: details.headers || {}
        };
        if (details.data) fetchOpts.body = details.data;

        const response = await fetch(details.url, fetchOpts);
        const arrayBuffer = await response.arrayBuffer();
        const bytes = Array.from(new Uint8Array(arrayBuffer));
        const responseHeaders = [...response.headers.entries()].map(([k, v]) => k + ': ' + v).join('\r\n');

        return {
          success: true,
          status: response.status,
          statusText: response.statusText,
          responseHeaders,
          finalUrl: response.url,
          bytes
        };
      } catch (err) {
        return { success: false, error: err.message || String(err) };
      }
    }

    if (action === 'openInTab') {
      if (request.url) {
        await chrome.tabs.create({ url: request.url, active: request.active !== false });
      }
      return { success: true };
    }

    if (action === 'showNotification') {
      if (chrome.notifications) {
        chrome.notifications.create({
          type: 'basic',
          iconUrl: request.image || request.icon || 'images/icon128.png',
          title: request.title || '† DΛЯҠMΛŦŦΞЯ †',
          message: request.text || request.message || ''
        });
      }
      return { success: true };
    }

    if (action === 'registerMenuCommand') {
      const tabId = sender.tab?.id;
      if (tabId) {
        if (!tabMenuCommands.has(tabId)) tabMenuCommands.set(tabId, []);
        const cmds = tabMenuCommands.get(tabId);
        if (!cmds.some(c => c.commandId === request.commandId)) {
          cmds.push({
            caption: request.caption,
            commandId: request.commandId,
            scriptName: request.scriptName || 'Script'
          });
        }
      }
      return { success: true };
    }

    if (action === 'getTabMenuCommands') {
      const tabId = request.tabId;
      return { commands: tabMenuCommands.get(tabId) || [] };
    }

    if (action === 'setValue') {
      const key = 'dm_val_' + request.scriptId + '_' + request.key;
      await chrome.storage.local.set({ [key]: request.value });
      return { success: true };
    }

    if (action === 'deleteValue') {
      const key = 'dm_val_' + request.scriptId + '_' + request.key;
      await chrome.storage.local.remove(key);
      return { success: true };
    }

    // --- Auto-Update Handler ---
    if (action === 'checkScriptUpdate') {
      const script = request.script;
      const targetUrl = script.updateURL;
      if (!targetUrl) {
        return { success: false, error: 'No updateURL defined in script metadata.' };
      }
      try {
        const resp = await fetch(targetUrl);
        if (!resp.ok) throw new Error(`HTTP status ${resp.status}`);
        const remoteCode = await resp.text();

        const metaMatch = remoteCode.match(/\/\/\s*==UserScript==([\s\S]*?)\/\/\s*==\/UserScript==/);
        let remoteVersion = '';
        if (metaMatch) {
          const versionLine = metaMatch[1].split('\n').find(l => l.includes('@version'));
          if (versionLine) {
            remoteVersion = versionLine.replace(/^\/\/\s*@version\s+/, '').trim();
          }
        }

        const updateAvailable = isNewerVersion(script.version, remoteVersion);
        return {
          success: true,
          updateAvailable,
          currentVersion: script.version,
          remoteVersion,
          remoteCode,
          scriptId: script.id
        };
      } catch (err) {
        return { success: false, error: err.message };
      }
    }

    return { error: 'Unknown action' };
  };

  handleMessage().then(sendResponse);
  return true;
});

