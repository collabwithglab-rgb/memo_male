<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

---

# Memo Male — Linee Guida di Progetto & Roadmap per Agenti

## 1. Stato attuale e Deploy
- **Versione attuale:** `1.0.1` (release stabile open source con licenza **MIT**).
- **Repository pubblico:** `https://github.com/collabwithglab-rgb/memo_male`
- **Branch di produzione:** `public` (Vercel fa auto-deploy Production da `public` su `https://memo-male.vercel.app`).
- **Configurazione centralizzata:** tutte le costanti di versione, link ufficiali (incluso portfolio `https://giuseppz.vercel.app`) e crediti autore vivono in `src/config/appConfig.ts`.

## 2. Architettura Dual-Target (PWA Mobile/Web + App Desktop Tauri v2)
- **Web / PWA (Vercel):**
  - Build: `npm run build` (`next build --webpack`) con `@ducanh2912/next-pwa` (Workbox `skipWaiting: false`, cache `CacheFirst` 30g per Tesseract CDN) e header di sicurezza CSP in `next.config.ts`.
  - Manifest PWA in `public/manifest.json` (`file_handlers` gestiti via `window.launchQueue` in `src/components/MemoApp.tsx`, `launch_handler: focus-existing`).
- **App Desktop Nativa (Tauri v2 — `src-tauri/`):**
  - Export statico Next.js: `npm run build:tauri-web` imposta `TAURI_BUILD=1` (`output: "export"`, `images: { unoptimized: true }`, PWA disabilitata) e genera `out/`.
  - Comandi locali: `npm run tauri:dev`, `npm run tauri:build` (su Windows per generare solo l'installer NSIS `.exe`: `npx tauri build --bundles nsis`).
  - Plugin attivi: `tauri-plugin-single-instance`, `tauri-plugin-updater`, `tauri-plugin-process`.
- **Motore Aggiornamenti Automatici unificato (`src/utils/appUpdater.ts` + `src/hooks/usePwaUpdateToast.ts`):**
  - Rileva l'ambiente via `src/utils/runtimeEnv.ts` (`App Desktop`, `App installata (PWA)`, `Browser Web`).
  - **PWA/Web:** check automatico all'avvio, al ritorno in primo piano/focus (cooldown 5 min), al ritorno online (cooldown 1 min) e ogni 30 min + controllo manuale in `src/components/SettingsPanel.tsx`.
  - **Desktop Tauri:** check automatico via `tauri-plugin-updater` su `https://github.com/collabwithglab-rgb/memo_male/releases/latest/download/latest.json`, download con progresso e riavvio tramite `tauri-plugin-process`.

## 3. Release Desktop Firmata & Auto-Updater (configurato dalla `v1.0.0`)
Il workflow `.github/workflows/release-desktop.yml` (con `actions/checkout@v7`, `actions/setup-node@v7` e `tauri-apps/tauri-action@v1`) compila in parallelo Windows (`.exe`/`.msi`), macOS (`arm64` + `x64` `.dmg`) e Linux (`.deb`/`.AppImage`) al push di un tag `v*.*.*` o tramite `workflow_dispatch`, generando `latest.json` firmato (`uploadUpdaterJson: true`, `updaterJsonPreferNsis: true`) e una bozza di GitHub Release.

Chiavi configurate su GitHub (`Settings → Secrets and variables → Actions`):
- **Secret** `TAURI_SIGNING_PRIVATE_KEY` (la chiave privata locale vive **fuori dal repository** in `%USERPROFILE%\.tauri\memo-male.key` — non salvarla né committarla mai nel repo).
- **Variable** `TAURI_UPDATER_PUBKEY` (chiave pubblica corrispondente `.key.pub`), iniettata automaticamente in `src-tauri/tauri.release.generated.json` (gitignored) durante la build firmata.

Senza questi segreti, le build locali (`npm run tauri:build`) e i fork open source continuano comunque a compilare senza errori.

## 4. Checklist per future release `v1.x.y`
1. Aggiornare la versione in tutti i punti allineati:
   - `package.json` e `package-lock.json`
   - `src/config/appConfig.ts` (`APP_VERSION`)
   - `src-tauri/tauri.conf.json` (`version`)
   - `src-tauri/Cargo.toml` (`version`) + `src-tauri/Cargo.lock`
   - `src/data/newsData.tsx` (nuova voce in `PATCH_POSTS`)
   - `CHANGELOG.md`, `README.md`, `README.it.md`, `SECURITY.md` (se cambia il supporto)
2. Eseguire tutte le verifiche obbligatorie (sezione 5), fare commit e push su `public`, creare e pushare il tag `v1.x.y`.
3. Attendere CI, deploy Vercel e build desktop multi-piattaforma su GitHub Actions, quindi pubblicare la bozza di GitHub Release come `latest` verificando `latest.json`.

## 5. Igiene Repository & Verifiche Obbligatorie Pre-Push
- Il repository è **pubblico**: non committare mai email personali, percorsi assoluti locali, chiavi `.key`, `src-tauri/target/`, `out/`, `public/sw.js` o `public/workbox-*.js`.
- Autore Git configurato localmente con email GitHub noreply.
- Prima di ogni push su `public`, eseguire e verificare con exit code `0`:
  - `npm run typecheck`
  - `npm run lint`
  - `npm test`
  - `npm run build`
  - (se si tocca configurazione Next/desktop) `npm run build:tauri-web`

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
