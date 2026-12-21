<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

---

# Memo Male — Linee Guida di Progetto & Roadmap per Agenti

## 1. Stato attuale e Deploy
- **Versione attuale:** `0.9.9` (pre-release open source con licenza **MIT**).
- **Repository pubblico:** `https://github.com/collabwithglab-rgb/memo_male`
- **Branch di produzione:** `public` (Vercel fa auto-deploy Production da `public` su `https://memo-male.vercel.app`).
- **Configurazione centralizzata:** tutte le costanti di versione, link ufficiali e crediti autore vivono in `src/config/appConfig.ts`.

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

## 3. Release Desktop Firmata & Auto-Updater (da configurare per la prima GitHub Release)
Il workflow `.github/workflows/release-desktop.yml` compila in parallelo Windows (`.exe`/`.msi`), macOS (`arm64` + `x64` `.dmg`) e Linux (`.deb`/`.AppImage`) al push di un tag `v*.*.*` o tramite `workflow_dispatch`, creando una bozza di GitHub Release.

Per attivare la firma crittografica e generare automaticamente `latest.json` per l'auto-updater desktop:
1. Generare la coppia di chiavi **fuori dal repository** (mai salvare o committare chiavi private nel repo):
   `npx tauri signer generate -w <percorso-esterno-al-repo>/memo-male.key`
2. Configurare su GitHub (`Settings → Secrets and variables → Actions`):
   - **Secret** `TAURI_SIGNING_PRIVATE_KEY`: contenuto del file privato `.key` (e opzionale **Secret** `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` se protetta da password).
   - **Variable** `TAURI_UPDATER_PUBKEY`: contenuto del file pubblico `.key.pub`.
3. Il workflow inietta automaticamente `TAURI_UPDATER_PUBKEY` in `src-tauri/tauri.release.conf.json` durante la build firmata. Senza questi segreti, le build locali (`npm run tauri:build`) e open-source continuano comunque a compilare senza errori.

## 4. Checklist pronta per il rilascio `v1.0.0`
Quando il sito portfolio personale dell'autore sarà pronto:
1. Aggiungere l'URL del sito portfolio in `src/config/appConfig.ts` e collegarlo nei crediti di:
   - `src/components/SettingsPanel.tsx`
   - `src/components/home/HomePrivacyTab.tsx`
   - `src/components/home/HomeSupportTab.tsx`
   - `README.md` e `README.it.md`
2. Aggiornare la versione a `1.0.0` in tutti i punti allineati:
   - `package.json` e `package-lock.json`
   - `src/config/appConfig.ts` (`APP_VERSION`)
   - `src-tauri/tauri.conf.json` (`version`)
   - `src-tauri/Cargo.toml` (`version`) + `src-tauri/Cargo.lock`
   - `src/data/newsData.tsx` (nuova voce release `v1.0.0`)
   - `CHANGELOG.md`, `README.md`, `README.it.md`, `SECURITY.md`
3. Aggiornare le versioni delle GitHub Actions (`actions/checkout` e `actions/setup-node`) in `.github/workflows/ci.yml` e `.github/workflows/release-desktop.yml` per rimuovere l'avviso di deprecazione Node 20.
4. Eseguire la checklist di verifica completa, creare il tag `v1.0.0` e pubblicare la GitHub Release Desktop (con chiavi updater configurate al punto 3).

## 5. Igiene Repository & Verifiche Obbligatorie Pre-Push
- Il repository è **pubblico**: non committare mai email personali, percorsi assoluti locali, chiavi `.key`, `src-tauri/target/`, `out/`, `public/sw.js` o `public/workbox-*.js`.
- Autore Git configurato localmente con email GitHub noreply.
- Prima di ogni push su `public`, eseguire e verificare con exit code `0`:
  - `npm run typecheck`
  - `npm run lint`
  - `npm test`
  - `npm run build`
  - (se si tocca configurazione Next/desktop) `npm run build:tauri-web`
