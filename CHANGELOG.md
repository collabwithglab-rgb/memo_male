# Changelog

All notable changes to **Memo Male** are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.1] — 2026-12-26

### Added
- **Thin Desktop Title Bar (Tauri v2)**: replaced the thick native OS frame on Windows/Linux with a compact theme-aware 34px custom title bar (`decorations: false`, drag region, Minimize/Maximize/Close controls, auto-hidden in fullscreen), plus native `Overlay` traffic lights config for macOS (`src-tauri/tauri.macos.conf.json`).
- **What's New Modal Connected to Changelog**: added a compact, bright post-update popup (`WhatsNewModal`) driven by `PATCH_POSTS` `highlights` on first launch after an upgrade (Desktop & PWA), silently persisting the current version for brand-new installs, with a shortcut button in Settings and direct link to the Patch history tab.
- **Release Notes Preview in Desktop Updater**: `appUpdater` now exposes `availableNotes` and displays a formatted preview of `update.body` in the update notification toast.

### Fixed
- **Local Desktop Startup Panic Without Signing Keys**: guarded `tauri_plugin_updater` registration in `src-tauri/src/lib.rs` so `tauri:dev` and unsigned fork builds start cleanly when `plugins.updater.pubkey` is absent.
- **Manual Update Check During In-Flight Background Check**: clicking "Controlla aggiornamenti" while an automatic check is already running now escalates feedback instead of silently skipping the toast.
- **PWA Tutorial Under `prefers-reduced-motion`**: prevented the iOS install guide from looping rapidly when global CSS forces `0.01ms` animations.

### Removed
- Cleaned up News article reader modals by removing legacy easter-egg actions under the three-dots menu and the unused paperclip attachment widget.

## [1.0.0] — 2026-12-21

First stable open-source release under the **MIT License** (Web/PWA + Native Desktop Tauri v2).

### Added
- **Official Author Portfolio Integration & Clean Icon Links**: added `https://giuseppz.vercel.app` to `src/config/appConfig.ts`, News, `README.md`, and `README.it.md`, and replaced text/handle links in Settings, Privacy, and Support footers with clean circular brand logo buttons with hover tooltips.
- **Desktop Zoom & Fullscreen Controls**: added `Ctrl/⌘ +` / `-` / `0` (plus `Ctrl` + mouse wheel) persisted zoom and `F11` fullscreen toggle in the Tauri v2 desktop app (safely ignoring `AltGr` on Italian keyboards).
- **Signed Desktop Releases & Auto-Updater**: configured Tauri v2 cryptographic signing keys and automated multi-platform GitHub Releases (Windows `.exe`/`.msi`, macOS `arm64`/`x64` `.dmg`, Linux `.AppImage`/`.deb`) with `latest.json` auto-update feed.
- **Continuous Update Detection & PWA File Handling**: automatic update checks on launch, focus/visibility return, reconnect, and every 30 minutes, manual **"Controlla aggiornamenti"** button in Settings, and native `.md`/`.txt`/`.json`/`.memo` file handling (`window.launchQueue`).

### Changed
- **GitHub Actions Modernization**: upgraded `actions/checkout` and `actions/setup-node` to `v7` (native Node 24 runtime, removing Node 20 deprecation warnings) and `tauri-apps/tauri-action` to `v1` (`uploadUpdaterJson` + `updaterJsonPreferNsis: true`).
- **Release Metadata & News**: bumped package, Tauri, Cargo, and app config versions to `1.0.0`, added the pinned `Release v1.0.0` entry in News/Patch notes, and updated `SECURITY.md` supported versions.

## [0.9.9] — 2026-12-21

Pre-release open-source candidate under the **MIT License** ahead of `v1.0.0`.

### Added
- **Open Source Kit**: `LICENSE` (MIT), bilingual documentation (`README.md` + `README.it.md`), `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, GitHub Issue/PR templates, and GitHub Actions CI (`typecheck`, `lint`, `test`, `build`).
- **Centralized App Configuration**: `src/config/appConfig.ts` with release version, official repository/issues links, and author credits.
- **Markdown Export & Copy in Editor**: connected `Esporta Markdown (.md)` and `Copia Markdown` directly in the Editor Share menu alongside JSON (with category metadata) and clean multi-page PDF printing (`@media print`).
- **Offline OCR Caching**: Workbox `CacheFirst` runtime caching (30 days) for Tesseract.js WASM core and language dictionaries after first use.
- **Native Desktop App (Tauri v2) & Cross-Platform Release Workflow**: added `src-tauri/` desktop shell (Windows/macOS/Linux) with single-instance guard, static export mode (`TAURI_BUILD=1`), `tauri-plugin-updater` auto-updater, and `.github/workflows/release-desktop.yml` for GitHub Releases installers.
- **Automatic Update Detection (PWA + Desktop) & PWA Enhancements**: added automatic background/focus/online/periodic (30 min) update checks, a manual **"Controlla aggiornamenti"** button and runtime badge in Settings, PWA `file_handlers` (`window.launchQueue`) + `launch_handler`, OS-tailored install modal, and fixed re-install detection in `usePwaInstallState`.
- **Automated Vitest Test Suite**: unit and contract tests covering SM-2 scheduling, tokenizer/NLP/Focus Reader, import sanitization, `settingsStore` validation, XP/biomes/rewards, and Paper Rhythm CSS↔TS alignment.
- **Security Headers**: balanced `Content-Security-Policy` in `next.config.ts` alongside `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy`.

### Changed
- **Upgraded Stack**: Next.js `16.5.3`, React `19.3.1`, Tailwind CSS `4.3.5`, Zustand `5.1.0`, KaTeX `0.19.1`, Lucide React `1.94.0`, Sonner `2.0.8`.
- **Clean First-Launch Onboarding**: fresh installs now seed only the polished **Tutorial** note + default categories (removed demo note injection and legacy `v1`/`v5` re-seeding, preserving existing IndexedDB user data).
- **Performance & Bundle Splitting**: lazy-loaded `SettingsPanel`, `StatsSection`, and `HomeNewsTab` via `next/dynamic`, added atomic Zustand selectors on `useNotesStore` and `useSettingsStore`, and memoized `useEditorLogic`.
- **WCAG AA Accessibility & Mobile UX**: upgraded biome and badge light-mode contrast, eliminated nested interactive buttons in cards, added focus traps on dialogs, improved iOS safe-area handling (`body` `box-border` + `100dvh`), prevented iOS Safari search input auto-zoom, and refined landscape layout.

### Fixed
- **SM-2 Spaced Repetition**: fixed `+1g` off-by-one label bug, spring DST 23-hour overdue calculation, `repetition === 0` untouched vs lapsed distinction, and differentiated all 4 rating buttons (`Repeat`, `Hard`, `Good`, `Easy`) with `Number.isFinite` sanitization.
- **Tokenizer & NLP**: fixed elisions adjacent to cloze/highlights (`l'[entropia]`, `l'==evidenziatore==`), numeric cloze (`[1789]`, `[30]`), escaped brackets `\[...\]` without corrupting code/math blocks, English possessive handling (`John's`), link protection (`[Impostazioni](#settings)`), and Base64 image stripping prior to 60k NLP sampling.
- **Editor & Study Mode**: fixed Focus/Zen Mode exit button, data loss on Back/unmount/OCR race conditions, inline Base64 WebP/PNG/JPEG image rendering (while blocking `image/svg+xml`), Focus Errori frozen snapshot, Hardcore Mode keyboard loop, Undo/Redo & formatting edge cases, and Tutorial LaTeX formula syntax.
- **Storage & Backup**: preserved nullable streak/XP/backup fields in `importSettings`, serialized IndexedDB writes, recovered `memo_male_emergency_backup`, rejected corrupted `.json`/`.memo` files instead of importing raw text, and allowed valid empty-notes backups.
- **Stats, Study Hub & News**: fixed `hardestNote.accuracy * 100` percentage, Heatmap word counting and DST day math, local SVG patterns replacing external assets, duplicate patch IDs, and demo XP anti-farming.

### Removed
- Removed `BetaVersionBadge`, unused `HomeReviewBanner` / `HomeBackupBanner` / `EditorContext`, legacy repo root scratch files, tracked generated service worker artifacts, and all personal email / deprecated social references.
