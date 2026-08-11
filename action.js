/**
 * † DΛЯҠMΛŦŦΞЯ † - Popup Script
 */

document.addEventListener('DOMContentLoaded', async () => {
  const masterToggle = document.getElementById('masterToggle');
  const statusText = document.getElementById('statusText');
  const activeScriptsContainer = document.getElementById('activeScripts');
  const menuCommandsHeader = document.getElementById('menuCommandsHeader');
  const menuCommandsList = document.getElementById('menuCommandsList');
  const btnCreate = document.getElementById('btnCreate');
  const btnDashboard = document.getElementById('btnDashboard');

  // Load state from background
  const state = await chrome.runtime.sendMessage({ action: 'getAllScripts' });
  const isEnabled = state.extensionEnabled;

  masterToggle.checked = isEnabled;
  statusText.textContent = isEnabled ? 'Extension Active' : 'Extension Disabled';

  // Toggle Master Switch
  masterToggle.addEventListener('change', async () => {
    const newState = masterToggle.checked;
    await chrome.runtime.sendMessage({ action: 'toggleExtension', enabled: newState });
    statusText.textContent = newState ? 'Extension Active' : 'Extension Disabled';
    loadActiveScripts();
  });

  // Open Dashboard / Options
  btnDashboard.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  btnCreate.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  // Load All Installed Scripts & Menu Commands for current tab
  async function loadActiveScripts() {
    activeScriptsContainer.innerHTML = '';
    menuCommandsList.innerHTML = '';
    menuCommandsHeader.style.display = 'none';
    menuCommandsList.style.display = 'none';
    
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    const allState = await chrome.runtime.sendMessage({ action: 'getAllScripts' });
    const scripts = allState.scripts || [];

    let matchingIds = new Set();
    if (tab && tab.url) {
      const matchResp = await chrome.runtime.sendMessage({ action: 'getMatchingScripts', url: tab.url });
      if (matchResp && matchResp.scripts) {
        matchingIds = new Set(matchResp.scripts.map(s => s.id));
      }
    }

    if (scripts.length === 0) {
      activeScriptsContainer.innerHTML = '<div style="color: var(--dm-text-dim); text-align: center; padding: 12px;">No installed scripts found</div>';
    } else {
      // Sort matching scripts first
      scripts.sort((a, b) => {
        const aMatch = matchingIds.has(a.id);
        const bMatch = matchingIds.has(b.id);
        if (aMatch && !bMatch) return -1;
        if (!aMatch && bMatch) return 1;
        return 0;
      });

      scripts.forEach(script => {
        const item = document.createElement('div');
        item.className = 'script-item';
        
        const isMatching = matchingIds.has(script.id);
        const isEnabled = script.enabled !== false;

        const details = document.createElement('div');
        details.className = 'script-item-details';

        const titleRow = document.createElement('div');
        titleRow.style.display = 'flex';
        titleRow.style.alignItems = 'center';
        titleRow.style.gap = '6px';

        const name = document.createElement('div');
        name.className = 'script-name';
        name.textContent = script.name || 'Untitled Script';
        titleRow.appendChild(name);

        if (isMatching) {
          const matchBadge = document.createElement('span');
          matchBadge.className = 'dm-badge dm-badge-cyan';
          matchBadge.style.fontSize = '9px';
          matchBadge.style.padding = '1px 5px';
          matchBadge.style.flexShrink = '0';
          matchBadge.textContent = 'Active';
          titleRow.appendChild(matchBadge);
        }

        const subtext = document.createElement('div');
        subtext.className = `script-subtext ${isEnabled ? 'enabled' : 'disabled'}`;
        subtext.textContent = isEnabled ? '⚡ Script ON' : '⏸️ Script OFF';

        details.appendChild(titleRow);
        details.appendChild(subtext);
        
        const label = document.createElement('label');
        label.className = 'dm-switch';
        label.style.flexShrink = '0';
        
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = isEnabled;

        checkbox.addEventListener('change', async () => {
          const newState = checkbox.checked;
          subtext.className = `script-subtext ${newState ? 'enabled' : 'disabled'}`;
          subtext.textContent = newState ? '⚡ Script ON' : '⏸️ Script OFF';

          await chrome.runtime.sendMessage({ action: 'toggleScript', id: script.id, enabled: newState });
        });

        const slider = document.createElement('span');
        slider.className = 'dm-slider';

        label.appendChild(checkbox);
        label.appendChild(slider);
        item.appendChild(details);
        item.appendChild(label);

        activeScriptsContainer.appendChild(item);
      });
    }

    // Load registered GM_registerMenuCommand items for tab
    if (tab && tab.id) {
      const cmdResp = await chrome.runtime.sendMessage({ action: 'getTabMenuCommands', tabId: tab.id });
      const commands = cmdResp.commands || [];

      if (commands.length > 0) {
        menuCommandsHeader.style.display = 'block';
        menuCommandsList.style.display = 'block';

        commands.forEach(cmd => {
          const item = document.createElement('div');
          item.className = 'script-item';
          
          const name = document.createElement('div');
          name.className = 'script-name';
          name.textContent = `⚡ ${cmd.caption} (${cmd.scriptName})`;

          const btn = document.createElement('button');
          btn.className = 'dm-btn dm-btn-primary';
          btn.style.padding = '4px 8px';
          btn.style.fontSize = '11px';
          btn.textContent = 'Run';

          btn.addEventListener('click', async () => {
            await chrome.scripting.executeScript({
              target: { tabId: tab.id },
              world: 'MAIN',
              func: (commandId) => {
                if (window['__dm_cmd_' + commandId]) {
                  window['__dm_cmd_' + commandId]();
                }
              },
              args: [cmd.commandId]
            });
          });

          item.appendChild(name);
          item.appendChild(btn);
          menuCommandsList.appendChild(item);
        });
      }
    }
  }

  loadActiveScripts();
});

