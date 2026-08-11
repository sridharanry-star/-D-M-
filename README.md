# † DΛЯҠMΛŦŦΞЯ † Userscript Manager

> **Ultra-Sleek, High-Performance Chrome Manifest V3 Userscript Manager**

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-00f0ff.svg?style=for-the-badge)](https://developer.chrome.com/docs/extensions/mv3/intro/)
[![License](https://img.shields.io/badge/License-GPL--3.0-a855f7.svg?style=for-the-badge)](COPYING)
[![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-ec4899.svg?style=for-the-badge)](manifest.json)

---

## ⚡ Overview

**† DΛЯҠMΛŦŦΞЯ †** is a next-generation userscript manager for Google Chrome and Chromium-based browsers (Brave, Edge, Opera). Designed with an **Ultra-Dark Cosmic Void** aesthetic, it features full Manifest V3 compatibility, declarative Content Security Policy (CSP) handling, and an intuitive management dashboard.

---

## ✨ Features

- 🌌 **Ultra-Dark Void Aesthetic**: Stunning cyberpunk gothic dark theme with glowing neon cyan and purple accents, glassmorphic cards, and smooth micro-interactions.
- ⚡ **Manifest V3 Native**: Engineered from the ground up for Chrome MV3 using `chrome.scripting`, `declarativeNetRequest`, and service worker background execution.
- 📜 **Full Userscript Support**: Compatible with complex web userscripts (including **Vencord** and custom Discord/web mods).
- 🎛️ **Popup & Dashboard Control**:
  - Quickly toggle individual userscripts **ON / OFF** with instant state saving.
  - Active page tab detection with real-time `ACTIVE` badges.
  - Search installed scripts by name, match pattern, description, or author.
- 📝 **Built-in Script Editor**:
  - Auto-parses userscript metadata (`@name`, `@match`, `@version`, `@author`, `@description`, `@updateURL`).
  - Code syntax checking and JetBrains Mono monospace code editor.
- 📤 **Backup & Import System**:
  - Export and import all installed scripts via `.json` backup files or `.user.js` files.
  - Drag-and-drop script import support directly on the dashboard.
- 🔄 **Auto-Update Engine**: One-click update checking for scripts configured with an `@updateURL`.

---

## 🛠️ Supported GM_* APIs

| API | Status | Description |
| :--- | :---: | :--- |
| `unsafeWindow` | ✅ | Full access to top-level page window object |
| `GM_info` | ✅ | Access script handler details, script name, version & metadata |
| `GM_xmlhttpRequest` | ✅ | Proxied background HTTP requests bypassing CORS / CSP |
| `GM_getValue` / `GM_setValue` | ✅ | Local storage backed persistent value storage |
| `GM_deleteValue` / `GM_listValues` | ✅ | Key deletion & enumeration for script storage |
| `GM_addStyle` | ✅ | Inject custom CSS style blocks into document head |
| `GM_registerMenuCommand` | ✅ | Register custom script action menu commands in popup |
| `GM_log` | ✅ | Formatted console logger with Dark Matter styling |
| `GM_openInTab` | ✅ | Open external URLs in background or foreground tabs |
| `GM_notification` | ✅ | System desktop notifications |
| `GM_setClipboard` | ✅ | Clipboard text copier |

---

## 🚀 Installation Guide

### Loading Unpacked Extension in Chrome / Chromium

1. Clone or download this repository:
   ```bash
   git clone https://github.com/your-username/DarkMatter.git
   ```
2. Open Google Chrome (or Brave / Edge / Opera) and navigate to:
   ```text
   chrome://extensions
   ```
3. Enable **Developer mode** using the toggle switch in the top right corner.
4. Click **Load unpacked**.
5. Select the `DARKMATTER` directory containing `manifest.json`.
6. Click the extension icon to launch the **† DΛЯҠMΛŦŦΞЯ †** popup interface or dashboard!

---

## 📖 Usage

### Adding a New Userscript

1. Open the extension popup or click **⚡ Dashboard**.
2. Navigate to **➕ Create Script**.
3. Paste your UserScript code into the JavaScript Code editor.
4. All metadata fields (`@name`, `@match`, `@version`, etc.) will auto-populate.
5. Click **💾 Save Script**.

### Importing Existing Scripts

- Drag and drop any `.user.js` or `.json` backup file directly onto the Dashboard content area, or click **📤 Import File**.

---

## 📁 Repository Structure

```text
DARKMATTER/
├── manifest.json       # Chrome Extension Manifest V3 configuration
├── background.js       # Background Service Worker & GM_* IPC handlers
├── content.js          # Content script bridge & injection trigger
├── action.html         # Extension popup HTML interface
├── action.js           # Popup controller script
├── options.html        # Main Dashboard & Script Editor HTML
├── options.js          # Dashboard controller logic
├── style.css           # Ultra Dark Void design system CSS
├── images/             # Extension icons
├── README.md           # Documentation
└── COPYING             # GPL-3.0 License
```

---

## 📄 License

Distributed under the **GPL-3.0 License**. See [`COPYING`](COPYING) for details.

