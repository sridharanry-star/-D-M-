/**
 * † DΛЯҠMΛŦŦΞЯ † - Dashboard & Editor Logic
 */

document.addEventListener('DOMContentLoaded', async () => {
  const sidebarBtns = document.querySelectorAll('.sidebar-btn');
  const tabPages = document.querySelectorAll('.tab-page');
  const scriptGrid = document.getElementById('scriptGrid');

  // Form Fields
  const editScriptId = document.getElementById('editScriptId');
  const scriptName = document.getElementById('scriptName');
  const scriptMatch = document.getElementById('scriptMatch');
  const scriptVersion = document.getElementById('scriptVersion');
  const scriptAuthor = document.getElementById('scriptAuthor');
  const scriptUpdateURL = document.getElementById('scriptUpdateURL');
  const scriptDescription = document.getElementById('scriptDescription');
  const scriptCode = document.getElementById('scriptCode');
  const editorTitle = document.getElementById('editorTitle');
  const btnSaveScript = document.getElementById('btnSaveScript');
  const btnCancelEdit = document.getElementById('btnCancelEdit');

  // Action Buttons
  const btnExport = document.getElementById('btnExport');
  const btnTriggerImport = document.getElementById('btnTriggerImport');
  const btnImportSettings = document.getElementById('btnImportSettings');
  const importFileInput = document.getElementById('importFileInput');
  const btnCheckAllUpdates = document.getElementById('btnCheckAllUpdates');
  const btnCheckAllUpdatesSettings = document.getElementById('btnCheckAllUpdatesSettings');
  const scriptSearchInput = document.getElementById('scriptSearchInput');
  const dropZoneNotice = document.getElementById('dropZoneNotice');

  const DEFAULT_TEMPLATE = `// ==UserScript==
// @name         New Custom Script
// @namespace    https://ryuga.net/
// @version      1.0.0
// @description  Add your description here
// @author       RYUGA Developer
// @match        *://*/*
// @grant        none
// ==UserScript==

(function() {
    'use strict';
    // Your code here...
})();`;

  let allLoadedScripts = [];

  function parseUserScriptMeta(code) {
    const meta = {
      name: '',
      matches: [],
      version: '',
      author: '',
      description: '',
      updateURL: ''
    };

    const metaBlockMatch = code.match(/\/\/\s*==UserScript==([\s\S]*?)\/\/\s*==\/UserScript==/);
    if (!metaBlockMatch) return meta;

    const lines = metaBlockMatch[1].split('\n');
    for (let line of lines) {
      line = line.trim().replace(/^\/\/\s*/, '');
      const parts = line.split(/\s+/);
      const tag = parts[0];
      const val = line.slice(tag.length).trim();

      if (tag === '@name') {
        meta.name = val;
      } else if (tag === '@match' || tag === '@include') {
        if (val) meta.matches.push(val);
      } else if (tag === '@version') {
        meta.version = val;
      } else if (tag === '@author') {
        meta.author = val;
      } else if (tag === '@description') {
        meta.description = val;
      } else if (tag === '@updateURL') {
        meta.updateURL = val;
      }
    }

    return meta;
  }

  // Auto update input fields when code is pasted or typed in editor
  ['input', 'paste', 'change'].forEach(evtType => {
    scriptCode.addEventListener(evtType, () => {
      setTimeout(() => {
        const parsed = parseUserScriptMeta(scriptCode.value);
        if (parsed.name) scriptName.value = parsed.name;
        if (parsed.matches.length > 0) scriptMatch.value = parsed.matches.join(', ');
        if (parsed.version) scriptVersion.value = parsed.version;
        if (parsed.author) scriptAuthor.value = parsed.author;
        if (parsed.description) scriptDescription.value = parsed.description;
        if (parsed.updateURL) scriptUpdateURL.value = parsed.updateURL;
      }, 15);
    });
  });

  // Sidebar Tab Switching
  sidebarBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      sidebarBtns.forEach(b => b.classList.remove('active'));
      tabPages.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      const targetTab = btn.getAttribute('data-tab');
      document.getElementById(targetTab).classList.add('active');

      if (targetTab === 'tab-scripts') {
        loadScripts();
      } else if (targetTab === 'tab-editor' && !editScriptId.value) {
        resetForm();
      }
    });
  });

  // Search Filter Listener
  if (scriptSearchInput) {
    scriptSearchInput.addEventListener('input', () => {
      renderScripts(scriptSearchInput.value.trim().toLowerCase());
    });
  }

  // Load Scripts in Dashboard
  async function loadScripts() {
    const response = await chrome.runtime.sendMessage({ action: 'getAllScripts' });
    allLoadedScripts = response.scripts || [];
    renderScripts(scriptSearchInput ? scriptSearchInput.value.trim().toLowerCase() : '');
  }

  function renderScripts(filterText = '') {
    scriptGrid.innerHTML = '';

    const filtered = allLoadedScripts.filter(s => {
      if (!filterText) return true;
      const nameMatch = (s.name || '').toLowerCase().includes(filterText);
      const authorMatch = (s.author || '').toLowerCase().includes(filterText);
      const descMatch = (s.description || '').toLowerCase().includes(filterText);
      const matchPattern = Array.isArray(s.matches) ? s.matches.join(' ').toLowerCase() : (s.match || '').toLowerCase();
      return nameMatch || authorMatch || descMatch || matchPattern.includes(filterText);
    });

    if (filtered.length === 0) {
      scriptGrid.innerHTML = `<div style="color: var(--dm-text-dim); padding: 20px; text-align: center;">${allLoadedScripts.length === 0 ? 'No installed scripts found. Click "Create Script" or drop a file to add one!' : 'No scripts match your search filter.'}</div>`;
      return;
    }

    filtered.forEach(script => {
      const card = document.createElement('div');
      card.className = 'dm-card';

      const matchesText = Array.isArray(script.matches) && script.matches.length > 0 
        ? script.matches.join(', ') 
        : (script.match || '*://*/*');

      const hasUpdateUrl = !!script.updateURL;

      card.innerHTML = `
        <div class="script-card-header">
          <div class="script-title">${escapeHtml(script.name || 'Untitled Script')}</div>
          <span class="dm-badge dm-badge-cyan">v${escapeHtml(script.version || '1.0.0')}</span>
        </div>
        <div class="script-desc">${escapeHtml(script.description || 'No description provided.')}</div>
        <div class="script-meta">
          <span>🎯 Matches: <code>${escapeHtml(matchesText)}</code></span>
          <span>👤 Author: ${escapeHtml(script.author || 'Anonymous')}</span>
        </div>
        <div class="script-card-footer">
          <div style="display: flex; align-items: center; gap: 8px;">
            <label class="dm-switch">
              <input type="checkbox" class="toggle-card" data-id="${script.id}" ${script.enabled !== false ? 'checked' : ''}>
              <span class="dm-slider"></span>
            </label>
            <span class="card-status-text" style="font-weight: 600; font-size: 11px; color: ${script.enabled !== false ? 'var(--dm-neon-green)' : 'var(--dm-text-dim)'};">${script.enabled !== false ? '⚡ Script ON' : '⏸️ Script OFF'}</span>
          </div>
          <div style="display: flex; gap: 6px; flex-wrap: wrap;">
            ${hasUpdateUrl ? `<button class="dm-btn btn-update" data-id="${script.id}">🔄 Check Update</button>` : ''}
            <button class="dm-btn btn-edit" data-id="${script.id}">✏️ Edit</button>
            <button class="dm-btn dm-btn-danger btn-delete" data-id="${script.id}">🗑️ Delete</button>
          </div>
        </div>
      `;

      // Toggle Switch Listener
      card.querySelector('.toggle-card').addEventListener('change', async (e) => {
        const isChecked = e.target.checked;
        const statusEl = card.querySelector('.card-status-text');
        if (statusEl) {
          statusEl.textContent = isChecked ? '⚡ Script ON' : '⏸️ Script OFF';
          statusEl.style.color = isChecked ? 'var(--dm-neon-green)' : 'var(--dm-text-dim)';
        }
        await chrome.runtime.sendMessage({ action: 'toggleScript', id: script.id, enabled: isChecked });
      });

      // Update Button Listener
      const btnUpdate = card.querySelector('.btn-update');
      if (btnUpdate) {
        btnUpdate.addEventListener('click', () => checkSingleScriptUpdate(script));
      }

      // Edit Button Listener
      card.querySelector('.btn-edit').addEventListener('click', () => {
        openEditor(script);
      });

      // Delete Button Listener
      card.querySelector('.btn-delete').addEventListener('click', async () => {
        if (confirm(`Are you sure you want to delete script '${script.name}'?`)) {
          await chrome.runtime.sendMessage({ action: 'deleteScript', id: script.id });
          loadScripts();
        }
      });

      scriptGrid.appendChild(card);
    });
  }

  function openEditor(script) {
    editScriptId.value = script ? script.id : '';
    scriptName.value = script ? script.name : 'New Custom Script';
    scriptMatch.value = script ? (Array.isArray(script.matches) ? script.matches.join(', ') : script.match) : '*://*/*';
    scriptVersion.value = script ? script.version : '1.0.0';
    scriptAuthor.value = script ? script.author : 'RYUGA User';
    scriptUpdateURL.value = script ? (script.updateURL || '') : '';
    scriptDescription.value = script ? script.description : 'Custom userscript description';
    scriptCode.value = script ? script.code : DEFAULT_TEMPLATE;

    editorTitle.textContent = script ? `Edit Userscript: ${script.name}` : 'Create New Userscript';

    // Switch to editor tab
    sidebarBtns.forEach(b => b.classList.remove('active'));
    tabPages.forEach(p => p.classList.remove('active'));
    document.querySelector('[data-tab="tab-editor"]').classList.add('active');
    document.getElementById('tab-editor').classList.add('active');
  }

  function resetForm() {
    editScriptId.value = '';
    scriptName.value = 'New Custom Script';
    scriptMatch.value = '*://*/*';
    scriptVersion.value = '1.0.0';
    scriptAuthor.value = 'RYUGA User';
    scriptUpdateURL.value = '';
    scriptDescription.value = 'Custom userscript description';
    scriptCode.value = DEFAULT_TEMPLATE;
    editorTitle.textContent = 'Create New Userscript';
  }

  btnCancelEdit.addEventListener('click', () => {
    resetForm();
    sidebarBtns[0].click();
  });

  // Save Script Handler
  btnSaveScript.addEventListener('click', async () => {
    const code = scriptCode.value;

    // Check for syntax error (e.g. truncated script)
    try {
      new Function(code);
    } catch (syntaxErr) {
      if (syntaxErr instanceof SyntaxError) {
        if (!confirm(`⚠️ Warning: The script code contains a JavaScript syntax error:\n\n"${syntaxErr.message}"\n\nThis usually means the script is truncated or incomplete. Save anyway?`)) {
          return;
        }
      }
    }

    const parsed = parseUserScriptMeta(code);

    let matchInput = scriptMatch.value.trim();
    let matchesList = parsed.matches.length > 0 ? parsed.matches : [];
    if (matchInput && matchInput !== '*://*/*') {
      const splitInputs = matchInput.split(',').map(s => s.trim()).filter(Boolean);
      if (splitInputs.length > 0) matchesList = [...new Set([...matchesList, ...splitInputs])];
    }
    if (matchesList.length === 0) matchesList = ['*://*/*'];

    const script = {
      id: editScriptId.value || 'script_' + Date.now(),
      name: scriptName.value.trim() || parsed.name || 'Untitled Script',
      match: matchesList[0],
      matches: matchesList,
      version: scriptVersion.value.trim() || parsed.version || '1.0.0',
      author: scriptAuthor.value.trim() || parsed.author || 'RYUGA User',
      description: scriptDescription.value.trim() || parsed.description || '',
      updateURL: scriptUpdateURL.value.trim() || parsed.updateURL || '',
      code: code,
      enabled: true
    };

    await chrome.runtime.sendMessage({ action: 'saveScript', script });
    alert('Script saved successfully!');
    resetForm();
    sidebarBtns[0].click();
  });

  // Export Scripts
  btnExport.addEventListener('click', async () => {
    const response = await chrome.runtime.sendMessage({ action: 'getAllScripts' });
    const jsonStr = JSON.stringify(response.scripts || [], null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = 'darkmatter_scripts_backup.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  // Import Trigger Listeners
  if (btnTriggerImport) btnTriggerImport.addEventListener('click', () => importFileInput.click());
  if (btnImportSettings) btnImportSettings.addEventListener('click', () => importFileInput.click());

  if (importFileInput) {
    importFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) processImportFile(file);
      importFileInput.value = '';
    });
  }

  // File Import Logic (.json or .user.js)
  function processImportFile(file) {
    const reader = new FileReader();
    reader.onload = async (e) => {
      const content = e.target.result;
      if (file.name.endsWith('.json')) {
        try {
          const scripts = JSON.parse(content);
          if (Array.isArray(scripts)) {
            for (const s of scripts) {
              if (s.code || s.name) {
                await chrome.runtime.sendMessage({ action: 'saveScript', script: s });
              }
            }
            alert(`Successfully imported ${scripts.length} script(s) from JSON backup!`);
            loadScripts();
          } else {
            alert('Invalid JSON backup file structure.');
          }
        } catch (err) {
          alert('Error parsing JSON backup file: ' + err.message);
        }
      } else {
        // Assume userscript text file (.user.js or .js)
        const parsed = parseUserScriptMeta(content);
        const newScript = {
          id: 'script_' + Date.now(),
          name: parsed.name || file.name.replace(/\.user\.js$/, '').replace(/\.js$/, ''),
          match: parsed.matches[0] || '*://*/*',
          matches: parsed.matches.length > 0 ? parsed.matches : ['*://*/*'],
          version: parsed.version || '1.0.0',
          author: parsed.author || 'Imported User',
          description: parsed.description || '',
          updateURL: parsed.updateURL || '',
          code: content,
          enabled: true
        };
        await chrome.runtime.sendMessage({ action: 'saveScript', script: newScript });
        alert(`Successfully imported userscript '${newScript.name}'!`);
        loadScripts();
      }
    };
    reader.readAsText(file);
  }



  // Check Single Script Update
  async function checkSingleScriptUpdate(script) {
    const res = await chrome.runtime.sendMessage({ action: 'checkScriptUpdate', script });
    if (!res.success) {
      alert(`Update check failed for '${script.name}': ${res.error}`);
      return;
    }

    if (res.updateAvailable) {
      if (confirm(`New version v${res.remoteVersion} available for '${script.name}' (current: v${script.version}). Update now?`)) {
        const updated = {
          ...script,
          version: res.remoteVersion,
          code: res.remoteCode || script.code
        };
        await chrome.runtime.sendMessage({ action: 'saveScript', script: updated });
        alert(`Script '${script.name}' updated to v${res.remoteVersion}!`);
        loadScripts();
      }
    } else {
      alert(`'${script.name}' is already up to date (v${script.version}).`);
    }
  }

  // Check All Script Updates
  async function checkAllScriptUpdates() {
    const response = await chrome.runtime.sendMessage({ action: 'getAllScripts' });
    const scripts = (response.scripts || []).filter(s => s.updateURL);

    if (scripts.length === 0) {
      alert('No installed scripts have an @updateURL configured.');
      return;
    }

    let updatedCount = 0;
    let checkedCount = 0;

    for (const script of scripts) {
      checkedCount++;
      const res = await chrome.runtime.sendMessage({ action: 'checkScriptUpdate', script });
      if (res.success && res.updateAvailable) {
        const updated = {
          ...script,
          version: res.remoteVersion,
          code: res.remoteCode || script.code
        };
        await chrome.runtime.sendMessage({ action: 'saveScript', script: updated });
        updatedCount++;
      }
    }

    alert(`Checked ${checkedCount} script(s). ${updatedCount} script(s) updated successfully!`);
    loadScripts();
  }

  if (btnCheckAllUpdates) btnCheckAllUpdates.addEventListener('click', checkAllScriptUpdates);
  if (btnCheckAllUpdatesSettings) btnCheckAllUpdatesSettings.addEventListener('click', checkAllScriptUpdates);

  // Drag & Drop File Handler
  const contentArea = document.querySelector('.content-area');
  if (contentArea) {
    contentArea.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (dropZoneNotice) dropZoneNotice.style.display = 'block';
    });
    contentArea.addEventListener('dragleave', (e) => {
      if (dropZoneNotice && !contentArea.contains(e.relatedTarget)) {
        dropZoneNotice.style.display = 'none';
      }
    });
    contentArea.addEventListener('drop', (e) => {
      e.preventDefault();
      if (dropZoneNotice) dropZoneNotice.style.display = 'none';
      const files = e.dataTransfer?.files;
      if (files && files.length > 0) {
        for (let i = 0; i < files.length; i++) {
          processImportFile(files[i]);
        }
      }
    });
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Initial Load
  loadScripts();
});

