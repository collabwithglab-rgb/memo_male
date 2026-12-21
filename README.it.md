<div align="center">

# 🧠 Memo Male

### *Studio di Active Recall & Spaced Repetition (SM-2) Offline-First*

[![Version](https://img.shields.io/badge/version-1.0.0-3b82f6.svg?style=for-the-badge)](https://github.com/collabwithglab-rgb/memo_male/releases)
[![Licenza: MIT](https://img.shields.io/badge/Licenza-MIT-10b981.svg?style=for-the-badge)](./LICENSE)
[![CI](https://img.shields.io/github/actions/workflow/status/collabwithglab-rgb/memo_male/ci.yml?branch=public&style=for-the-badge&label=CI)](https://github.com/collabwithglab-rgb/memo_male/actions)
[![App Live](https://img.shields.io/badge/App_Live-memo--male.vercel.app-8b5cf6.svg?style=for-the-badge)](https://memo-male.vercel.app)

> 🇬🇧 **Looking for English?** Read the main README in English: **[README.md](./README.md)**

**Trasforma i tuoi appunti Markdown in sessioni interattive di Active Recall con Spaced Repetition SM-2, formule LaTeX e OCR locale — 100% gratuito, open source, senza account e offline-first.**

[Prova l'App](https://memo-male.vercel.app) • [Funzionalità](#-funzionalità) • [Scorciatoie](#-scorciatoie-da-tastiera) • [OCR e Privacy](#-ocr-locale-e-privacy) • [Stack](#-stack-tecnologico) • [Sviluppo Locale](#-sviluppo-locale) • [Contribuire](#-contribuire)

</div>

---

## 💡 Cos'è Memo Male?

La semplice rilettura crea una *falsa illusione di competenza*: riconosci le parole sul foglio ma fai scena muta all'esame. **Memo Male** unisce un editor Markdown essenziale al potere dell'**Active Recall** e della **Spaced Repetition (algoritmo SM-2)**:

- 🔐 **Zero registrazioni, zero server cloud, zero tracciamento**: tutti i tuoi appunti, categorie, immagini, XP e scadenze SM-2 restano esclusivamente sul tuo dispositivo in **IndexedDB**.
- ⚡ **Zero attrito**: scrivi o incolla i tuoi appunti, racchiudi le parole chiave tra `[parentesi quadre]` (oppure lascia che **Auto-Magic NLP** le selezioni in automatico) e inizia subito a ripassare.
- 📴 **PWA Offline-First per Telefono + App Desktop Nativa**: ottimizzata come PWA su iOS/Android (con caching Workbox, apertura file `.md`/`.json` e rilevamento automatico degli aggiornamenti) e disponibile come app desktop nativa leggera con **Tauri v2** (Windows/macOS/Linux) dotata di auto-updater integrato.

---

## ✨ Funzionalità

### ✏️ Editor di Studio, Markdown & LaTeX
- **Sintassi Active Recall**: `[parola]` nasconde concetti, date (`[1789]`) ed elisioni (`l'[entropia]`); usa `\[testo\]` per parentesi quadre letterali.
- **Evidenziatore a 5 colori**: `==concetto chiave=={yellow|green|blue|pink|purple}` con barra flottante contestuale.
- **Markdown Completo & KaTeX**: titoli, tabelle, liste, blocchi di codice, formule inline (`$E = mc^2$`) e centrate (`$$...$$`).
- **Digital Paper Engine (Paper Rhythm)**: foglio Bianco, a Righe o a Quadretti (`24px / 30px / 38px`) con tonalità Bianco Naturale o Carta Calda Eye-Care (Seppia) e 3 livelli di contrasto.
- **Compressione Immagini Locale**: incolla, trascina o carica foto — compresse automaticamente in WebP (con fallback JPEG) direttamente nel browser.
- **Export & Import Multi-Formato**: esporta singoli appunti in **Markdown (`.md`)**, copia in Markdown o per WhatsApp, condividi in **JSON** (con categoria) o stampa in **PDF** multi-pagina pulito; importa backup `.json`, `.memo`, `.md` e `.txt`.

### 🧠 Active Recall, SM-2 & Study Hub
- **Motore SM-2 Calibrato**: 4 valutazioni realmente differenziate (**Ripeti / Difficile / Buono / Facile**) con intervalli basati su giorni di calendario protetti da fusi orari e cambio ora legale (DST).
- **Focus Errori**: ripassa esclusivamente le parole che hai sbagliato in una sessione mirata finché non le padroneggi.
- **Auto-Magic NLP**: estrazione client-side delle parole chiave in 5 lingue (`it`, `en`, `es`, `fr`, `de`) con opzioni per maiuscole, numeri, lunghezza minima e blacklist personalizzata.
- **Modalità Avanzate**: *Lettura a Blocchi (Focus Reader)*, *Modalità Indizio (Hint Mode)*, *Schermo Intero / Zen Mode* e *Difficoltà Hardcore*.
- **Study Hub nel Profilo**: indice di prontezza stimata, panoramica salute (*Da Correggere*, *In Scadenza*, *Consolidate*, *Da Iniziare*) e avvio rapido della coda di studio.

### 🎮 Gamification & Statistiche
- **Heatmap a 60 giorni** (parole ripassate al giorno), analisi abitudini di studio, accuratezza globale, materia più forte/da migliorare e nota *Nemesi*.
- **XP & Streak Bilanciati**: `+3 XP` per parola ricordata (cap giornaliero `500 XP`), obiettivo `50 XP/giorno` per mantenere acceso lo Streak.
- **Il Cammino della Conoscenza (11 Biomi, Livelli 1–100)**: avanza attraverso *Le Radici*, *Il Sottobosco*, *Le Acque Scure*, *Gli Abissi*, *L'Etere*, *Nebulosa*, *Forza Vulcanica*, *Nucleo Stellare*, *Orizzonte Eventi*, *L'Olimpo* e *Ascensione Divina*, sbloccando colori, forme, icone ed effetti per il tuo badge nel Profilo.

---

## 🔍 OCR Locale e Privacy

- **Zero Telemetria e Zero Tracker**: nessun cookie di tracciamento, nessuno script pubblicitario, font incorporati localmente a tempo di compilazione.
- **Scanner OCR nel Browser (`Tesseract.js`)**: estrai testo da foto di libri o dispense in un Web Worker locale isolato (con normalizzazione orientamento EXIF, ridimensionamento anti-OOM e timeout di sicurezza a 30s).
  - *Come funzionano i dizionari*: solo al primo utilizzo dell'OCR il browser scarica dal CDN il motore WebAssembly e i dizionari linguistici open source; il Service Worker li salva nella cache locale (`CacheFirst`, 30 giorni) così gli usi successivi funzionano anche offline. **Le tue immagini e il testo estratto non lasciano mai il tuo dispositivo.**
- **Archiviazione Difensiva**: IndexedDB tramite `idb-keyval`, richiesta di storage persistente (`navigator.storage.persist()`), salvataggio automatico su `pagehide`/`visibilitychange` ed export/import JSON completo.

---

## ⌨️ Scorciatoie da Tastiera

| Windows / Linux | macOS | Azione | Contesto |
| :--- | :--- | :--- | :--- |
| <kbd>Ctrl</kbd> + <kbd>D</kbd> o <kbd>H</kbd> | <kbd>⌘</kbd> + <kbd>D</kbd> o <kbd>H</kbd> | Nascondi selezione (`[testo]`) | Editor |
| <kbd>Ctrl</kbd> + <kbd>E</kbd> | <kbd>⌘</kbd> + <kbd>E</kbd> | Evidenzia selezione (`==testo==`) | Editor |
| <kbd>Ctrl</kbd> + <kbd>B</kbd> | <kbd>⌘</kbd> + <kbd>B</kbd> | Grassetto (`**testo**`) | Editor |
| <kbd>Ctrl</kbd> + <kbd>I</kbd> | <kbd>⌘</kbd> + <kbd>I</kbd> | Corsivo (`*testo*`) | Editor |
| <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>X</kbd> | <kbd>⌘</kbd> + <kbd>Shift</kbd> + <kbd>X</kbd> | Sbarrato (`~~testo~~`) | Editor |
| <kbd>Ctrl</kbd> + <kbd>Z</kbd> | <kbd>⌘</kbd> + <kbd>Z</kbd> | Annulla (Undo) | Editor |
| <kbd>Ctrl</kbd> + <kbd>Y</kbd> / <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd> | <kbd>⌘</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd> | Ripristina (Redo) | Editor |
| <kbd>Spazio</kbd> / <kbd>Invio</kbd> | <kbd>Spazio</kbd> / <kbd>Invio</kbd> | Svela prossima parola nascosta | Ripasso |
| <kbd>1</kbd> o <kbd>←</kbd> | <kbd>1</kbd> o <kbd>←</kbd> | Valuta parola: *Non sapevo* | Ripasso |
| <kbd>2</kbd> o <kbd>→</kbd> | <kbd>2</kbd> o <kbd>→</kbd> | Valuta parola: *Sapevo* (+3 XP) | Ripasso |
| <kbd>↑</kbd> / <kbd>↓</kbd> | <kbd>↑</kbd> / <kbd>↓</kbd> | Blocco precedente / successivo | Lettura a Blocchi |
| <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> <kbd>4</kbd> | <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> <kbd>4</kbd> | Valutazione SM-2 finale (Ripeti / Difficile / Buono / Facile) | Fine Ripasso |
| <kbd>Esc</kbd> | <kbd>Esc</kbd> | Chiudi popup, barra SRS, Focus Mode o modali | Globale |
| <kbd>Ctrl</kbd> + <kbd>+</kbd> / <kbd>-</kbd> / <kbd>0</kbd> | <kbd>⌘</kbd> + <kbd>+</kbd> / <kbd>-</kbd> / <kbd>0</kbd> | Aumenta / riduci / ripristina zoom (anche `Ctrl` + rotellina) | App Desktop |
| <kbd>F11</kbd> | <kbd>F11</kbd> | Attiva / disattiva schermo intero | App Desktop |

---

## 🛠️ Stack Tecnologico

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router) + [React 19](https://react.dev/) + [TypeScript 5](https://www.typescriptlang.org/)
- **Stili e Animazioni**: [Tailwind CSS v4](https://tailwindcss.com/) + [Framer Motion 12](https://www.framer.com/motion/) + [Lucide React](https://lucide.dev/)
- **Stato e Storage**: [Zustand 5](https://github.com/pmndrs/zustand) + [idb-keyval](https://github.com/jakearchibald/idb-keyval) (IndexedDB)
- **Markdown e Formule**: `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, `katex`
- **OCR e PWA**: [Tesseract.js](https://tesseract.projectnaptha.com/) + `@ducanh2912/next-pwa` (Workbox)
- **App Desktop**: [Tauri v2](https://v2.tauri.app/) (Rust + WebView nativa, protezione istanza singola e auto-updater da GitHub Releases)
- **Test e Qualità**: [Vitest](https://vitest.dev/), ESLint, TypeScript (`tsc --noEmit`), GitHub Actions CI

---

## 🚀 Sviluppo Locale

### Prerequisiti
- [Node.js](https://nodejs.org/) `v20+`
- `npm`

### Avvio in locale
```bash
git clone https://github.com/collabwithglab-rgb/memo_male.git
cd memo_male
npm install
npm run dev
```

Apri [http://localhost:3000](http://localhost:3000) nel browser.

### Controlli di qualità e build di produzione
```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run start
```

### App Desktop Nativa (Tauri v2 — Windows, macOS e Linux)
Richiede [Rust](https://www.rust-lang.org/tools/install) e gli strumenti di sistema della piattaforma (su Windows: WebView2 + Visual Studio C++ Build Tools; su macOS: Xcode Command Line Tools).

```bash
# Avvio in modalità sviluppo desktop
npm run tauri:dev

# Compilazione installer desktop nativo (.exe/.msi su Windows, .dmg su macOS, .AppImage/.deb su Linux)
npm run tauri:build
```

Gli aggiornamenti automatici dell'app desktop sono gestiti da `tauri-plugin-updater` tramite GitHub Releases (`.github/workflows/release-desktop.yml`) configurando `TAURI_SIGNING_PRIVATE_KEY` (Secret) e `TAURI_UPDATER_PUBKEY` (Variable) nel repository.

---

## 🤝 Contribuire

Contributi, segnalazioni di bug e nuove proposte sono i benvenuti!

- Leggi [CONTRIBUTING.md](./CONTRIBUTING.md) e il [Codice di Condotta](./CODE_OF_CONDUCT.md).
- Segnala bug o proponi funzionalità su [GitHub Issues](https://github.com/collabwithglab-rgb/memo_male/issues).
- Per segnalazioni di sicurezza consulta [SECURITY.md](./SECURITY.md).
- Consulta [CHANGELOG.md](./CHANGELOG.md) per la cronologia delle release e [docs/DESIGN_SYSTEM.md](./docs/DESIGN_SYSTEM.md) per il design system.

---

## 📄 Licenza

Rilasciato sotto **[Licenza MIT](./LICENSE)** — Copyright &copy; 2026 **Giuseppe Pappalardo**.

---

## 👨‍💻 Autore

Creato da **Giuseppe Pappalardo**:

- **Sito / Portfolio**: [giuseppz.vercel.app](https://giuseppz.vercel.app)
- **GitHub**: [collabwithglab-rgb](https://github.com/collabwithglab-rgb)
- **X**: [@giuseppz_](https://x.com/giuseppz_)
- **YouTube**: [@giuseppz](https://www.youtube.com/@giuseppz)
- **Instagram**: [@giuseppz_](https://www.instagram.com/giuseppz_/)
