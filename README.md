<div align="center">

# 🧠 Memo Male

### *Offline-First Active Recall & Spaced Repetition (SM-2) Study Studio*

[![Version](https://img.shields.io/badge/version-1.0.1-3b82f6.svg?style=for-the-badge)](https://github.com/collabwithglab-rgb/memo_male/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg?style=for-the-badge)](./LICENSE)
[![CI](https://img.shields.io/github/actions/workflow/status/collabwithglab-rgb/memo_male/ci.yml?branch=public&style=for-the-badge&label=CI)](https://github.com/collabwithglab-rgb/memo_male/actions)
[![Live Demo](https://img.shields.io/badge/Live_Demo-memo--male.vercel.app-8b5cf6.svg?style=for-the-badge)](https://memo-male.vercel.app)

[![Next.js](https://img.shields.io/badge/Next.js-16.5-black.svg?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3-61DAFB.svg?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6.svg?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC.svg?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)
[![PWA Offline-First](https://img.shields.io/badge/PWA-Offline_First-10B981.svg?style=flat-square)](https://web.dev/progressive-web-apps/)

> 🇮🇹 **Preferisci l'italiano?** Leggi la documentazione completa in italiano: **[README.it.md](./README.it.md)**

**Turn your Markdown notes into interactive Active Recall quizzes with SM-2 Spaced Repetition, KaTeX math, and in-browser OCR — 100% free, open source, no login, and offline-first.**

[Live App](https://memo-male.vercel.app) • [Features](#-features) • [Shortcuts](#-keyboard-shortcuts) • [OCR & Privacy](#-local-ocr--privacy) • [Tech Stack](#-tech-stack) • [Local Setup](#-local-development) • [Contributing](#-contributing)

</div>

---

## 💡 Why Memo Male?

Passive rereading creates an *illusion of competence* — you recognize the words on the page, but draw a blank on exam day. **Memo Male** combines a distraction-free Markdown notebook with **Active Recall (cloze deletions)** and a calibrated **SuperMemo-2 (SM-2)** spaced repetition engine:

- 🔐 **Zero accounts, zero cloud servers, zero tracking**: all notes, categories, images, XP, and SM-2 schedules stay locally on your device in **IndexedDB**.
- ⚡ **Zero friction**: write or paste your notes, wrap keywords in `[brackets]` (or let **Auto-Magic NLP** pick them for you), and start testing yourself immediately.
- 📴 **Offline-first Mobile PWA + Native Desktop App**: installable as a PWA on iOS/Android/browsers (with Workbox caching, File Handling API, and automatic update detection) and as a lightweight native **Tauri v2** desktop app (Windows/macOS/Linux) with built-in auto-updater.

---

## ✨ Features

### ✏️ Study Editor & Markdown + LaTeX
- **Active Recall Cloze Syntax**: `[keyword]` hides terms, dates (`[1789]`), and elided words (`l'[entropia]`); escape literal brackets with `\[text\]`.
- **5-Color Highlighter**: `==important concept=={yellow|green|blue|pink|purple}` with contextual floating toolbar.
- **Full Markdown & KaTeX Math**: headings, tables, checklists, code blocks, inline math (`$E = mc^2$`), and display math (`$$...$$`).
- **Digital Paper Engine (Paper Rhythm)**: Blank, Ruled Lines, or Grid paper (`24px / 30px / 38px` pitch) with Natural White or Eye-Care Sepia tone and subtle/standard/bold line contrast.
- **Inline Image Compression**: paste, drag-and-drop, or pick images — automatically compressed to WebP (with JPEG fallback) locally in the browser.
- **Multi-Format Export & Import**: export single notes to **Markdown (`.md`)**, copy Markdown or WhatsApp-formatted text, export **JSON** (with category metadata), or print clean multi-page **PDF**; import `.json`, `.memo`, `.md`, and `.txt` backups or notes.

### 🧠 Active Recall, SM-2 & Study Hub
- **Calibrated SM-2 Spaced Repetition**: 4 distinct recall ratings (**Repeat / Hard / Good / Easy**) with accurate calendar-day intervals resilient to time zones and DST changes.
- **Focus Errori (Weak Words Mode)**: isolates only the words you missed with a frozen session snapshot until you master them.
- **Auto-Magic NLP**: client-side keyword extraction supporting 5 languages (`it`, `en`, `es`, `fr`, `de`), customizable minimum length, capitals, numbers, and custom blacklist.
- **Focus Reader (Block Mode), Hint Mode, Focus/Zen Mode & Hardcore Mode**: study paragraph by paragraph, peek first/last letters, remove UI chrome, or reveal one word at a time.
- **Study Hub (Profile)**: readiness score, health breakdown (*To Fix*, *Due Today*, *Consolidated*, *New*), and one-click guided review queues.

### 🎮 Progression & Insights
- **60-Day Study Heatmap** (words reviewed per day), study habit analysis, global accuracy, strongest/weakest categories, and *Nemesis* note tracker.
- **Balanced XP & Daily Streak**: `+3 XP` per recalled concept (capped at `500 XP/day`), `50 XP/day` goal to keep your streak alive.
- **Path of Knowledge (11 Biomes, Levels 1–100)**: progress through *Le Radici*, *Il Sottobosco*, *Le Acque Scure*, *Gli Abissi*, *L'Etere*, *Nebulosa*, *Forza Vulcanica*, *Nucleo Stellare*, *Orizzonte Eventi*, *L'Olimpo*, and *Ascensione Divina*, unlocking custom badge colors, shapes, icons, and effects.

---

## 🔍 Local OCR & Privacy

- **Zero Telemetry & Zero Analytics**: no cookies for tracking, no external ad scripts, and self-hosted fonts bundled at build time.
- **In-Browser OCR (`Tesseract.js`)**: extract text from photos of textbooks or handwritten notes directly inside a dedicated local Web Worker (with EXIF normalization, downscaling, and a 30s safety timeout).
  - *How dictionaries work*: on first OCR use, your browser downloads the open-source Tesseract.js WASM core and language data from CDN; the Service Worker caches them locally (`CacheFirst`, 30 days) so subsequent OCR runs work offline. **Your photos and extracted text never leave your device.**
- **Defensive Local Storage**: IndexedDB via `idb-keyval`, `navigator.storage.persist()` protection, Page Lifecycle (`pagehide`/`visibilitychange`) flush, and full JSON backup/restore.

---

## ⌨️ Keyboard Shortcuts

| Windows / Linux | macOS | Action | Context |
| :--- | :--- | :--- | :--- |
| <kbd>Ctrl</kbd> + <kbd>D</kbd> or <kbd>H</kbd> | <kbd>⌘</kbd> + <kbd>D</kbd> or <kbd>H</kbd> | Hide / Cloze selection (`[text]`) | Editor |
| <kbd>Ctrl</kbd> + <kbd>E</kbd> | <kbd>⌘</kbd> + <kbd>E</kbd> | Highlight selection (`==text==`) | Editor |
| <kbd>Ctrl</kbd> + <kbd>B</kbd> | <kbd>⌘</kbd> + <kbd>B</kbd> | Bold (`**text**`) | Editor |
| <kbd>Ctrl</kbd> + <kbd>I</kbd> | <kbd>⌘</kbd> + <kbd>I</kbd> | Italic (`*text*`) | Editor |
| <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>X</kbd> | <kbd>⌘</kbd> + <kbd>Shift</kbd> + <kbd>X</kbd> | Strikethrough (`~~text~~`) | Editor |
| <kbd>Ctrl</kbd> + <kbd>Z</kbd> | <kbd>⌘</kbd> + <kbd>Z</kbd> | Undo | Editor |
| <kbd>Ctrl</kbd> + <kbd>Y</kbd> / <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd> | <kbd>⌘</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd> | Redo | Editor |
| <kbd>Space</kbd> / <kbd>Enter</kbd> | <kbd>Space</kbd> / <kbd>Enter</kbd> | Reveal next hidden word | Study Mode |
| <kbd>1</kbd> or <kbd>←</kbd> | <kbd>1</kbd> or <kbd>←</kbd> | Rate active word: *Didn't know* | Study Mode |
| <kbd>2</kbd> or <kbd>→</kbd> | <kbd>2</kbd> or <kbd>→</kbd> | Rate active word: *Knew it* (+3 XP) | Study Mode |
| <kbd>↑</kbd> / <kbd>↓</kbd> | <kbd>↑</kbd> / <kbd>↓</kbd> | Previous / next paragraph block | Focus Reader |
| <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> <kbd>4</kbd> | <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> <kbd>4</kbd> | Final SM-2 rating (Repeat / Hard / Good / Easy) | End of Review |
| <kbd>Esc</kbd> | <kbd>Esc</kbd> | Close popups, SRS bar, Focus Mode, or modals | Global |
| <kbd>Ctrl</kbd> + <kbd>+</kbd> / <kbd>-</kbd> / <kbd>0</kbd> | <kbd>⌘</kbd> + <kbd>+</kbd> / <kbd>-</kbd> / <kbd>0</kbd> | Zoom in / out / reset (also `Ctrl` + mouse wheel) | Desktop App |
| <kbd>F11</kbd> | <kbd>F11</kbd> | Toggle fullscreen window | Desktop App |

---

## 🛠️ Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router) + [React 19](https://react.dev/) + [TypeScript 5](https://www.typescriptlang.org/)
- **Styling & Animation**: [Tailwind CSS v4](https://tailwindcss.com/) + [Framer Motion 12](https://www.framer.com/motion/) + [Lucide React](https://lucide.dev/)
- **State & Storage**: [Zustand 5](https://github.com/pmndrs/zustand) + [idb-keyval](https://github.com/jakearchibald/idb-keyval) (IndexedDB)
- **Markdown & Math**: `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, `katex`
- **OCR & PWA**: [Tesseract.js](https://tesseract.projectnaptha.com/) + `@ducanh2912/next-pwa` (Workbox)
- **Desktop App**: [Tauri v2](https://v2.tauri.app/) (Rust + native WebView, single-instance guard, and GitHub Releases auto-updater)
- **Testing & Quality**: [Vitest](https://vitest.dev/), ESLint, TypeScript (`tsc --noEmit`), GitHub Actions CI

---

## 🚀 Local Development

### Prerequisites
- [Node.js](https://nodejs.org/) `v20+` (LTS recommended)
- `npm`

### Run locally
```bash
git clone https://github.com/collabwithglab-rgb/memo_male.git
cd memo_male
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Quality checks & production build
```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run start
```

### Desktop App (Tauri v2 — Windows, macOS & Linux)
Requires [Rust](https://www.rust-lang.org/tools/install) and platform WebView build tools (on Windows: WebView2 + Visual Studio C++ Build Tools; on macOS: Xcode Command Line Tools).

```bash
# Run desktop app in development mode
npm run tauri:dev

# Build native desktop installer (.exe/.msi on Windows, .dmg on macOS, .AppImage/.deb on Linux)
npm run tauri:build
```

Automatic desktop updates are powered by `tauri-plugin-updater` via GitHub Releases (`.github/workflows/release-desktop.yml`) when `TAURI_SIGNING_PRIVATE_KEY` (repo secret) and `TAURI_UPDATER_PUBKEY` (repo variable) are configured.

---

## 🤝 Contributing

Contributions, bug reports, and feature ideas are welcome!

- Read [CONTRIBUTING.md](./CONTRIBUTING.md) and our [Code of Conduct](./CODE_OF_CONDUCT.md).
- Report bugs or suggest features on [GitHub Issues](https://github.com/collabwithglab-rgb/memo_male/issues).
- For security vulnerabilities, see [SECURITY.md](./SECURITY.md).
- See [CHANGELOG.md](./CHANGELOG.md) for release history and [docs/DESIGN_SYSTEM.md](./docs/DESIGN_SYSTEM.md) for UI guidelines.

---

## 📄 License

Released under the **[MIT License](./LICENSE)** — Copyright &copy; 2026 **Giuseppe Pappalardo**.

---

## 👨‍💻 Author

Created by **Giuseppe Pappalardo**:

- **Website / Portfolio**: [giuseppz.vercel.app](https://giuseppz.vercel.app)
- **GitHub**: [collabwithglab-rgb](https://github.com/collabwithglab-rgb)
- **X**: [@giuseppz_](https://x.com/giuseppz_)
- **YouTube**: [@giuseppz](https://www.youtube.com/@giuseppz)
- **Instagram**: [@giuseppz_](https://www.instagram.com/giuseppz_/)
