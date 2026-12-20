# Memo Male - Design System & UI Guidelines

Questo documento stabilisce le regole visive, cromatiche e di layout per il progetto **Memo Male**. Fornisce le convenzioni per introdurre nuove interfacce, componenti o sezioni mantenendo coerenza visiva, accessibilità e un feeling nativo.

## 1. Palette Cromatica Tematica (Sezioni)

Ogni sezione principale dell'applicazione ha un suo colore accento distintivo per rendere immediato il contesto di navigazione.

* **Appunti (Dashboard):** Tema dinamico basato sulle etichette utente, con interfaccia base neutra (Grigio/Zinco) e colore accento configurabile per selezioni ed Editor.
* **Impostazioni:** Toni neutri (Zinco/Grigio) e alto contrasto. Gli switch e le selezioni attive utilizzano il colore accento principale dell'app.
* **Supporto & FAQ:** Amber (`text-amber-500`, `bg-amber-50`) per icone principali, marcatori delle FAQ e link di supporto.
* **Privacy & Sicurezza:** Emerald (`text-emerald-500`, `bg-emerald-50`) per icone di protezione e punti chiave.
* **Azioni Distruttive (Elimina Tutto):** Red (`text-red-500`, `bg-red-500`).

## 2. Tipografia e Spaziature (Spacing)

* **Testi e Titoli:** Font sans-serif di sistema (`Geist Sans`), con supporto opzionale a Serif, Mono e `Atkinson Hyperlegible`. I titoli principali usano peso `bold` o `semibold`; le descrizioni usano testo attenuato ad alto contrasto (`text-gray-600 dark:text-neutral-400`).
* **Padding e Margini:**
  * Container: `p-6` o `p-8` (`sm:p-10` su schermi più ampi).
  * Distanza tra elementi in lista: `space-y-6`.
* **Radius (Bordi Arrotondati):**
  * Modali e container principali: `rounded-2xl`.
  * Card interne e bottoni: `rounded-xl` o `rounded-lg`.

## 3. Dark Mode (Modalità Scura)

Memo Male supporta nativamente la Dark Mode. Ogni componente deve avere la propria controparte scura tramite prefisso `dark:` e rispettare almeno il contrasto WCAG AA (`>= 4.5:1`).

* **Sfondo Pagina:** Light `bg-white` o `bg-[#fbfbfd]`, Dark `dark:bg-[#1c1c1e]` o `dark:bg-neutral-950`.
* **Sfondo Componenti:** Light `bg-gray-50` o `bg-white` con `border-gray-200`, Dark `dark:bg-neutral-900` con `border-neutral-800`.
* **Testo:** Light `text-gray-900` / `text-gray-600`, Dark `dark:text-white` / `dark:text-neutral-300`.

## 4. Feeling "Nativo" (PWA Mobile)

* Evitare reload di pagina: l'app è una Single Page Application (SPA) offline-first.
* Rispettare le safe area iOS/Android (`env(safe-area-inset-*)`) e i target tattili minimi (`>= 40-44px`).
* Rispettare `prefers-reduced-motion` per tutte le animazioni `framer-motion` e CSS.
