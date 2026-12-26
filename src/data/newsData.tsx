import React from 'react';
import {
  Brain,
  PenTool,
  Sparkles,
  TrendingUp,
  Gamepad2,
  Zap,
  CheckCircle2,
} from 'lucide-react';
import {
  InteractiveRecallDemo,
  ForgettingCurveSlider,
  AutoMagicLivePreview,
  XpCalculatorDemo,
  ArticleActionCTA,
} from '@/components/ui/ArticleInteractiveDemos';
import { AUTHOR, ISSUES_URL, REPO_URL } from '@/config/appConfig';

export interface NewsPost {
  id: number;
  title: string;
  pinned: boolean;
  preview: string;
  category?: string;
  readTime?: string;
  content: React.ReactNode;
}

export type PatchHighlightIcon = 'desktop' | 'updater' | 'files' | 'sparkles' | 'zap' | 'shield';

export interface PatchHighlight {
  icon: PatchHighlightIcon;
  title: string;
  description: string;
}

export interface PatchPost {
  id: number;
  version?: string;
  title: string;
  pinned: boolean;
  preview: string;
  highlights?: PatchHighlight[];
  content: React.ReactNode;
}

export const NEWS_POSTS: NewsPost[] = [
  {
    id: 1,
    title: 'Perché è nato questo progetto?',
    pinned: true,
    category: 'Origini & Filosofia',
    readTime: '2 min',
    preview:
      'Tutto è iniziato in pieno periodo di esami. Ho provato Anki, AI e mille app... ma mi serviva qualcosa di immediato, offline e open source per memorizzare davvero.',
    content: (
      <div className="space-y-4">
        <p>
          Partiamo dal presupposto che tutto è iniziato in <strong>pieno periodo di esami</strong>.
          Avevo provato di tutto pur di farmi entrare le nozioni in testa: Anki, app con IA e
          decine di quaderni digitali. Strumenti fantastici, per carità, ma a me serviva qualcosa
          di <em>immediato</em>: scrivere un appunto come su un foglio vero e trasformarlo subito
          in un test attivo, senza passare ore a configurare mazzi.
        </p>
        <p>
          Così ho deciso di costruire <strong>Memo Male</strong> e pubblicarlo come progetto{' '}
          <strong>open source con licenza MIT</strong>. Il concetto è semplice quanto efficace:
          l&apos;unico modo in cui il cervello fissa davvero un concetto è{' '}
          <strong>sforzarsi di tirarlo fuori a memoria</strong>. Quel singolo momento di richiamo
          attivo consolida l&apos;informazione molto più di dieci riletture passive.
        </p>
        <p>
          L&apos;obiettivo è rimasto lo stesso fin dal primo giorno: uno strumento{' '}
          <strong>100% gratuito, offline-first e rispettoso della privacy</strong>. Nessuna
          registrazione, nessun abbonamento, zero tracciamento. Il codice sorgente è aperto su{' '}
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent hover:underline font-bold"
          >
            GitHub
          </a>{' '}
          così chiunque può verificarlo, migliorarlo o adattarlo al proprio metodo di studio.
        </p>
        <div className="p-3.5 bg-violet-50 dark:bg-violet-900/20 border border-violet-200 dark:border-violet-800/40 rounded-xl mt-4">
          <p className="font-bold text-accent text-sm">💡 Consiglio dello sviluppatore:</p>
          <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">
            Non cercare di imparare tutto in un giorno. Crea appunti compatti da 10–15 concetti
            chiave, fai una sessione di ripasso da 5 minuti al giorno e lascia che la ripetizione
            spaziata SM-2 faccia il lavoro sporco al posto tuo.
          </p>
        </div>
        <p className="mt-4 italic text-right text-gray-500 dark:text-gray-400">
          — {AUTHOR.name}
        </p>
        <ArticleActionCTA
          badge="100% Open Source & No-Login"
          title="Inizia subito a memorizzare senza sforzo"
          description="Nessuna registrazione, zero tracciamento: apri l'editor e comincia a fissare i tuoi concetti in totale privacy."
          buttonText="Crea il tuo primo appunto"
          targetTab="dashboard"
          action="focus-editor"
          icon={PenTool}
        />
      </div>
    ),
  },
  {
    id: 2,
    title: "Il segreto per ricordare tutto: l'Active Recall",
    pinned: false,
    category: 'Metodo di Studio',
    readTime: '3 min',
    preview:
      "Leggere 100 volte lo stesso paragrafo non funziona: è illusione di competenza. Scopri la scienza del Richiamo Attivo e come Memo Male allena il tuo cervello.",
    content: (
      <div className="space-y-4">
        <p>
          Quante volte hai letto e riletto una pagina, convinto di sapere tutto, per poi fare scena
          muta il giorno dopo? È normale: si chiama <strong>illusione di competenza</strong>. Il
          tuo cervello riconosce le parole sul foglio, ma non ha costruito il percorso per
          rievocarle spontaneamente quando il foglio non c&apos;è.
        </p>
        <p>
          La scienza cognitiva parla chiaro: l&apos;unico modo dimostrato per fissare un concetto
          nella memoria a lungo termine è lo <strong>sforzo attivo di recupero</strong> (
          <em>Active Recall</em> o Testing Effect).
        </p>
        <p>
          È lo stesso principio per cui impariamo a memoria una canzone quando ci sforziamo di
          cantarla senza guardare il testo, e non quando la ascoltiamo distrattamente in cuffia.
        </p>
        <div className="bg-gray-100 dark:bg-neutral-800/80 p-4 rounded-xl border-l-4 border-accent text-sm">
          <p className="font-semibold text-gray-800 dark:text-gray-200">
            Perché Memo Male funziona dove la rilettura fallisce:
          </p>
          <ul className="list-disc pl-5 mt-2 space-y-1 text-gray-600 dark:text-gray-300">
            <li>
              <strong>Oscuramento visivo:</strong> le parole chiave scompaiono dietro un blocco
              interattivo.
            </li>
            <li>
              <strong>Micro-interrogazione:</strong> sei portato a richiamare la risposta prima di
              svelarla.
            </li>
            <li>
              <strong>Feedback mirato:</strong> le parole che sbagli entrano nella modalità{' '}
              <em>Focus Errori</em> per un ripasso chirurgico.
            </li>
          </ul>
        </div>
        <p>Smetti di essere uno spettatore passivo dei tuoi appunti. Nascondi, sforzati, ricorda!</p>
        <InteractiveRecallDemo />
        <ArticleActionCTA
          badge="Active Recall Live"
          title="Metti alla prova il tuo metodo di studio"
          description="Crea il tuo primo appunto su Memo Male, maschera le parole chiave e attiva il richiamo attivo in 30 secondi."
          buttonText="Apri l'Editor e prova subito"
          targetTab="dashboard"
          action="focus-editor"
          icon={Brain}
        />
      </div>
    ),
  },
  {
    id: 3,
    title: "Come creare l'appunto perfetto su Memo Male",
    pinned: false,
    category: 'Guida Editor',
    readTime: '3 min',
    preview:
      "Quando oscurare una parola? Come usare l'Auto-Magic, l'evidenziatore e il Markdown? I trucchi per appunti efficaci e veloci da ripassare.",
    content: (
      <div className="space-y-4">
        <p>
          Usare Memo Male è immediato, ma strutturare gli appunti nel modo giusto fa la differenza.
          Ecco i 4 pilastri per creare note ad altissima resa:
        </p>

        <h4 className="font-bold text-lg text-gray-800 dark:text-gray-200">
          1. Less is More (Non nascondere interi paragrafi)
        </h4>
        <p>
          Uno degli errori più comuni è oscurare intere frasi lunghissime. Nascondi solo{' '}
          <strong>le parole chiave</strong>, i nomi, le date o i concetti centrali: lascia il resto
          della frase visibile per guidare il contesto.
        </p>

        <h4 className="font-bold text-lg text-gray-800 dark:text-gray-200">
          2. La sintassi rapida dell&apos;Editor
        </h4>
        <div className="bg-gray-100 dark:bg-neutral-800/80 p-4 rounded-xl space-y-2 text-sm font-mono">
          <p>
            <span className="text-accent font-bold">[parola da nascondere]</span> &rarr; Crea un
            blocco Active Recall da indovinare.
          </p>
          <p>
            <span className="text-amber-600 dark:text-amber-400 font-bold">
              ==testo evidenziato==
            </span>{' '}
            &rarr; Evidenzia concetti chiave in 5 colori.
          </p>
          <p>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">**grassetto**</span>{' '}
            e <span className="text-blue-600 dark:text-blue-400 font-bold"># Titoli</span> &rarr;
            Danno struttura chiara all&apos;appunto.
          </p>
          <p>
            <span className="text-purple-600 dark:text-purple-400 font-bold">
              $x^2 + y^2 = r^2$
            </span>{' '}
            &rarr; Formule matematiche nitide in LaTeX (KaTeX).
          </p>
        </div>

        <h4 className="font-bold text-lg text-gray-800 dark:text-gray-200">
          3. Sfrutta Auto-Magic ✨
        </h4>
        <p>
          Hai incollato un testo lungo e non hai tempo di marcare parola per parola? Attiva{' '}
          <strong>Auto-Magic</strong> in Modalità Ripasso: l&apos;algoritmo NLP locale ignora
          articoli e congiunzioni e oscura automaticamente nomi propri, date e termini portanti.
        </p>

        <h4 className="font-bold text-lg text-gray-800 dark:text-gray-200">
          4. La regola Domanda e Risposta
        </h4>
        <p className="bg-gray-100 dark:bg-neutral-800 p-3 rounded-lg text-sm border-l-4 border-accent italic">
          D: Qual è il primo principio della termodinamica?
          <br />
          R: L&apos;energia non si crea né si distrugge, ma si [trasforma].
        </p>
        <ArticleActionCTA
          badge="Guida Pratica Editor"
          title="Pronto a creare l'appunto perfetto?"
          description="Apri l'editor, scrivi la prima frase e prova a nascondere una parola racchiudendola tra parentesi [quadre]."
          buttonText="Crea un appunto adesso"
          targetTab="dashboard"
          action="focus-editor"
          icon={PenTool}
        />
      </div>
    ),
  },
  {
    id: 4,
    title: 'I 3 errori micidiali che fai quando prepari un esame',
    pinned: false,
    category: 'Consigli da Studente',
    readTime: '2 min',
    preview:
      "Evita questi classici errori da sessione d'esame per smettere di sprecare tempo prezioso e abbattere l'ansia pre-esame.",
    content: (
      <div className="space-y-4">
        <p>
          Tutti li abbiamo fatti almeno una volta. Ecco i 3 errori che sabotano la memorizzazione
          quando manca poco all&apos;esame:
        </p>
        <ul className="list-disc pl-5 space-y-3 text-gray-700 dark:text-gray-300">
          <li>
            <strong>Leggere e sperare nell&apos;osmosi:</strong> la rilettura passiva dà una falsa
            sicurezza, ma appena una domanda cambia formulazione ci si blocca. (
            <em>Soluzione: usa l&apos;Active Recall e testati fin dal primo giorno</em>).
          </li>
          <li>
            <strong>Evidenziare tutta la pagina:</strong> se tutto è evidenziato, nulla risalta.
            Evidenzia al massimo il 10% del testo.
          </li>
          <li>
            <strong>Le maratone notturne da 14 ore:</strong> durante il sonno il cervello consolida
            la memoria a lungo termine. Studiare senza dormire equivale a versare acqua in un
            secchio bucato. (<em>Soluzione: sessioni brevi e Spaced Repetition</em>).
          </li>
        </ul>
        <p className="mt-2 text-sm italic text-gray-500">
          Memo Male è stato pensato proprio per sostituire la rilettura passiva con sessioni brevi
          e mirate. Bastano anche 10 minuti al giorno!
        </p>
        <ArticleActionCTA
          badge="Sessione Salva-Esami"
          title="Smetti di studiare in modo passivo"
          description="Trasforma i tuoi appunti in sessioni interattive ad alto rendimento. Zero maratone inutili, massima ritenzione."
          buttonText="Apri la Dashboard e inizia"
          targetTab="dashboard"
          action="focus-editor"
          icon={CheckCircle2}
        />
      </div>
    ),
  },
  {
    id: 5,
    title: 'Memo Male v1.0.0 Open Source: la prima release stabile 🚀',
    pinned: false,
    category: 'Sviluppo & Novità',
    readTime: '3 min',
    preview:
      'La prima release stabile Open Source (MIT): PWA + App Desktop nativa Tauri v2, Spaced Repetition SM-2, Study Hub, 11 Biomi nel Profilo, OCR locale ed export Markdown/JSON/PDF.',
    content: (
      <div className="space-y-4">
        <p>
          Con <strong>Memo Male v1.0.0</strong> il progetto raggiunge ufficialmente il traguardo 1.0
          come progetto <strong>Open Source con licenza MIT</strong>, disponibile come PWA
          mobile/web e come <strong>App Desktop nativa</strong> per Windows, macOS e Linux. Ecco le
          funzionalità stabili già pronte nell&apos;app:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-3">
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 rounded-xl">
            <span className="font-bold text-emerald-700 dark:text-emerald-400 text-sm flex items-center gap-1.5">
              ✅ Export &amp; Import Universale
            </span>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
              Esporta singoli appunti in Markdown (<code>.md</code>), JSON o PDF pulito e importa
              file <code>.json</code>, <code>.memo</code>, <code>.md</code> e <code>.txt</code>.
            </p>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 rounded-xl">
            <span className="font-bold text-emerald-700 dark:text-emerald-400 text-sm flex items-center gap-1.5">
              ✅ Study Hub, Heatmap &amp; Biomi
            </span>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
              Heatmap a 60 giorni, coda di ripasso intelligente e 11 Biomi progressivi nel Cammino
              della Conoscenza (da <em>Le Radici</em> ad <em>Ascensione Divina</em>).
            </p>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 rounded-xl">
            <span className="font-bold text-emerald-700 dark:text-emerald-400 text-sm flex items-center gap-1.5">
              ✅ Motore SM-2 Calibrato
            </span>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
              4 valutazioni reali distinte (Ripeti, Difficile, Buono, Facile), resistente a fusi
              orari e ora legale, con modalità Focus Errori dedicata.
            </p>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 rounded-xl">
            <span className="font-bold text-emerald-700 dark:text-emerald-400 text-sm flex items-center gap-1.5">
              ✅ OCR Locale + Cache Offline
            </span>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
              Estrai testo dalle foto con Tesseract.js nel browser: i dizionari si scaricano al
              primo utilizzo e restano salvati in cache per funzionare offline.
            </p>
          </div>
        </div>

        <h4 className="font-bold text-lg text-gray-800 dark:text-gray-200 mt-4">
          🔮 Idee aperte alla community:
        </h4>
        <ul className="list-disc pl-5 space-y-2 text-sm text-gray-700 dark:text-gray-300">
          <li>
            <strong>Quiz a Risposta Multipla:</strong> simulazione di test a crocette partendo dai
            tuoi appunti.
          </li>
          <li>
            <strong>Sync P2P Cifrato:</strong> sincronizzazione diretta tra telefono e PC senza
            server centrali.
          </li>
          <li>
            <strong>Nuove lingue NLP:</strong> espansione delle stopwords e del motore Auto-Magic.
          </li>
        </ul>
        <p className="text-sm">
          Hai un&apos;idea, un suggerimento o vuoi contribuire? Apri una segnalazione su{' '}
          <a
            href={ISSUES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent hover:underline font-bold"
          >
            GitHub Issues
          </a>{' '}
          oppure seguimi su{' '}
          <a
            href={AUTHOR.x}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent hover:underline font-bold"
          >
            X ({AUTHOR.xHandle})
          </a>{' '}
          e scopri gli altri miei progetti su{' '}
          <a
            href={AUTHOR.website}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent hover:underline font-bold"
          >
            {AUTHOR.websiteLabel}
          </a>
          .
        </p>
        <ArticleActionCTA
          badge="Memo Male v1.0.0"
          title="Esplora la release stabile Open Source"
          description="Prova subito l'editor, le formule KaTeX, lo Study Hub e il Cammino della Conoscenza."
          buttonText="Torna alla Dashboard"
          targetTab="dashboard"
          action="focus-editor"
          icon={Sparkles}
        />
      </div>
    ),
  },
  {
    id: 6,
    title: 'Spaced Repetition (SM-2): Come non dimenticare mai più nulla',
    pinned: false,
    category: 'Scienza & Algoritmi',
    readTime: '4 min',
    preview:
      "Come funziona l'algoritmo SM-2 dentro Memo Male? Scopri perché rivedere un concetto al momento giusto moltiplica la ritenzione.",
    content: (
      <div className="space-y-4">
        <p>
          Nel 1885, lo psicologo Hermann Ebbinghaus dimostrò che{' '}
          <strong>dopo sole 48 ore dimentichiamo gran parte delle informazioni appena studiate</strong>
          . Questa curva di decadimento è nota come <em>Curva dell&apos;Oblio</em>.
        </p>
        <p>
          Il modo più efficace per contrastarla è la <strong>Spaced Repetition</strong> (Ripetizione
          Spaziata).
        </p>

        <h4 className="font-bold text-lg text-gray-800 dark:text-gray-200">
          Come lavora SM-2 in Memo Male:
        </h4>
        <p>
          Al termine di ogni sessione di ripasso puoi valutare quanto è stato impegnativo ricordare
          l&apos;appunto con 4 livelli distinti:
        </p>
        <ul className="list-disc pl-5 space-y-2 text-sm text-gray-700 dark:text-gray-300">
          <li>
            <strong>Ripeti (1g):</strong> azzera la sequenza e ripropone subito l&apos;appunto il
            giorno dopo.
          </li>
          <li>
            <strong>Difficile:</strong> accorcia la crescita dell&apos;intervallo così consolidi
            senza sovraccaricare.
          </li>
          <li>
            <strong>Buono:</strong> intervallo standard progressivo (3g &rarr; 6g &rarr; 15g...).
          </li>
          <li>
            <strong>Facile:</strong> accelera la dilatazione (6g &rarr; 9g &rarr; 20g+...) per non
            sprecare tempo su ciò che padroneggi già.
          </li>
        </ul>
        <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 rounded-xl text-sm">
          <p className="font-bold text-amber-800 dark:text-amber-300">
            ⚡ Il segreto della massima efficienza:
          </p>
          <p className="text-gray-700 dark:text-gray-300 mt-1">
            Rivedere un concetto troppo presto è inutile; rivederlo troppo tardi ti costringe a
            ristudiarlo da zero. <strong>SM-2 ti interroga esattamente prima dell&apos;oblio</strong>
            , quando lo sforzo di richiamo è più efficace.
          </p>
        </div>
        <ForgettingCurveSlider />
        <ArticleActionCTA
          badge="SM-2 Spaced Repetition"
          title="Apri lo Study Hub e batti la Curva dell'Oblio"
          description="Nel tuo Profilo trovi lo Study Hub con le scadenze SM-2, gli errori da correggere e la coda di ripasso guidata."
          buttonText="Vai allo Study Hub"
          targetTab="profile"
          action="scroll-study-hub"
          icon={TrendingUp}
        />
      </div>
    ),
  },
  {
    id: 7,
    title: "Dal libro all'appunto in pochi secondi: OCR da foto e Auto-Magic",
    pinned: false,
    category: 'Guide & Trucchi',
    readTime: '3 min',
    preview:
      "Basta perdere ore a trascrivere a mano! Fotografa una pagina e lascia che OCR locale e Auto-Magic preparino il tuo ripasso.",
    content: (
      <div className="space-y-4">
        <p>
          Uno dei motivi principali per cui si abbandonano le flashcard tradizionali è il tempo
          speso a ricopiare tutto a mano. In Memo Male puoi velocizzare il processo in due passi:
        </p>

        <h4 className="font-bold text-lg text-gray-800 dark:text-gray-200">
          Passo 1: Scanner OCR nel browser
        </h4>
        <ol className="list-decimal pl-5 space-y-1.5 text-sm text-gray-700 dark:text-gray-300">
          <li>Apri un appunto nell&apos;Editor.</li>
          <li>
            Tocca l&apos;icona <strong>OCR / Scansione testo</strong> nella barra strumenti.
          </li>
          <li>Scatta una foto nitida o carica uno screenshot dalla galleria.</li>
          <li>
            Al primo utilizzo il browser scarica i dizionari linguistici Tesseract.js e li salva
            nella cache locale del Service Worker: tutta l&apos;elaborazione avviene poi in locale
            sul tuo dispositivo, anche offline, senza mai inviare le tue immagini a server esterni.
          </li>
        </ol>

        <h4 className="font-bold text-lg text-gray-800 dark:text-gray-200">
          Passo 2: Il tocco Auto-Magic ✨
        </h4>
        <p className="text-sm text-gray-700 dark:text-gray-300">
          Passa in Modalità Ripasso e attiva <strong>Auto-Magic</strong>. Il motore NLP locale
          filtra le parole comuni (articoli, preposizioni, congiunzioni) e oscura in automatico i
          termini tecnici, i nomi propri e le date.
        </p>
        <AutoMagicLivePreview />
        <ArticleActionCTA
          badge="OCR & Auto-Magic"
          title="Hai una pagina di appunti sotto mano?"
          description="Apri l'Editor, usa lo scanner OCR da foto o incolla il testo e attiva Auto-Magic ✨."
          buttonText="Prova l'Editor e Auto-Magic"
          targetTab="dashboard"
          action="focus-editor"
          icon={Sparkles}
        />
      </div>
    ),
  },
  {
    id: 8,
    title: 'Trasforma lo studio in un percorso: Guida a Biomi, XP e Streak',
    pinned: false,
    category: 'Gamification',
    readTime: '3 min',
    preview:
      'Guadagna XP reali studiando, mantieni acceso lo Streak giornaliero e scala gli 11 Biomi del Cammino della Conoscenza nel tuo Profilo.',
    content: (
      <div className="space-y-4">
        <p>
          La costanza è il vero fattore decisivo nello studio. Per renderla visibile e gratificante,
          Memo Male affianca allo Study Hub un sistema di progressione pulito e bilanciato:
        </p>

        <div className="space-y-3 text-sm">
          <div className="p-3 bg-gray-50 dark:bg-neutral-800 rounded-xl border border-gray-200 dark:border-neutral-700">
            <strong className="text-accent">🎮 Punti Esperienza (XP):</strong> ogni parola
            richiamata correttamente in Modalità Ripasso assegna <strong>+3 XP</strong>, con un
            tetto anti-farming di <strong>500 XP al giorno</strong> per premiare la costanza reale.
          </div>
          <div className="p-3 bg-gray-50 dark:bg-neutral-800 rounded-xl border border-gray-200 dark:border-neutral-700">
            <strong className="text-orange-500">🔥 Lo Streak (Serie giornaliera):</strong>{' '}
            raggiungendo il Daily Goal di <strong>50 XP</strong> al giorno (circa 17 concetti
            richiamati) mantieni accesa la tua serie consecutiva.
          </div>
          <div className="p-3 bg-gray-50 dark:bg-neutral-800 rounded-xl border border-gray-200 dark:border-neutral-700">
            <strong className="text-emerald-600 dark:text-emerald-400">
              🗺️ 11 Biomi nel Cammino della Conoscenza:
            </strong>{' '}
            salendo dal livello 1 al 100 attraversi 11 biomi progressivi (<em>Le Radici</em>,{' '}
            <em>Il Sottobosco</em>, <em>Le Acque Scure</em>, <em>Gli Abissi</em>,{' '}
            <em>L&apos;Etere</em>, <em>Nebulosa</em>, <em>Forza Vulcanica</em>,{' '}
            <em>Nucleo Stellare</em>, <em>Orizzonte Eventi</em>, <em>L&apos;Olimpo</em> e{' '}
            <em>Ascensione Divina</em>) sbloccando colori, forme, icone ed effetti per il tuo badge
            nel Profilo!
          </div>
        </div>
        <XpCalculatorDemo />
        <ArticleActionCTA
          badge="Gamification & Cammino"
          title="Esplora il tuo Cammino della Conoscenza"
          description="Visita il Profilo per vedere i Biomi, il Camerino del tuo badge e la Heatmap degli ultimi 60 giorni."
          buttonText="Vai al Cammino nel Profilo"
          targetTab="profile"
          action="scroll-biomes"
          icon={Gamepad2}
        />
      </div>
    ),
  },
  {
    id: 9,
    title: 'Pro Tips: Scorciatoie rapide, Formule KaTeX & Focus Reader',
    pinned: false,
    category: 'Power User',
    readTime: '3 min',
    preview:
      'Impara le scorciatoie da tastiera per Edit e Ripasso, scrivi formule matematiche in LaTeX e sfrutta la lettura a blocchi.',
    content: (
      <div className="space-y-4">
        <p>
          Se studi spesso dal computer, queste scorciatoie ti permettono di scrivere e ripassare
          quasi senza toccare il mouse:
        </p>

        <h4 className="font-bold text-lg text-gray-800 dark:text-gray-200">
          1. Scorciatoie da Tastiera (Windows / macOS)
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
          <div className="p-2.5 bg-gray-100 dark:bg-neutral-800 rounded-lg flex justify-between items-center gap-2">
            <span>Nascondi selezione</span>
            <kbd className="px-2 py-0.5 bg-white dark:bg-neutral-700 rounded shadow text-accent font-bold shrink-0">
              Ctrl/⌘ + D o H
            </kbd>
          </div>
          <div className="p-2.5 bg-gray-100 dark:bg-neutral-800 rounded-lg flex justify-between items-center gap-2">
            <span>Evidenzia selezione</span>
            <kbd className="px-2 py-0.5 bg-white dark:bg-neutral-700 rounded shadow text-accent font-bold shrink-0">
              Ctrl/⌘ + E
            </kbd>
          </div>
          <div className="p-2.5 bg-gray-100 dark:bg-neutral-800 rounded-lg flex justify-between items-center gap-2">
            <span>Annulla / Ripristina</span>
            <kbd className="px-2 py-0.5 bg-white dark:bg-neutral-700 rounded shadow text-accent font-bold shrink-0">
              Ctrl/⌘ + Z / Shift+Z
            </kbd>
          </div>
          <div className="p-2.5 bg-gray-100 dark:bg-neutral-800 rounded-lg flex justify-between items-center gap-2">
            <span>Non sapevo / Sapevo</span>
            <kbd className="px-2 py-0.5 bg-white dark:bg-neutral-700 rounded shadow text-accent font-bold shrink-0">
              1 o ← / 2 o →
            </kbd>
          </div>
        </div>

        <h4 className="font-bold text-lg text-gray-800 dark:text-gray-200 mt-4">
          2. Formule Matematiche e Fisiche con KaTeX
        </h4>
        <p className="text-sm text-gray-700 dark:text-gray-300">
          Racchiudi le formule inline tra singoli dollari <code>$E = mc^2$</code> oppure tra doppi
          dollari per i blocchi centrati:
        </p>
        <div className="p-3 bg-neutral-900 text-emerald-400 font-mono text-xs rounded-xl overflow-x-auto">
          {'$$\\int_{a}^{b} f(x)dx = F(b) - F(a)$$'}
        </div>

        <h4 className="font-bold text-lg text-gray-800 dark:text-gray-200 mt-4">
          3. Modalità Lettura a Blocchi (Focus Reader)
        </h4>
        <p className="text-sm text-gray-700 dark:text-gray-300">
          Quando ripassi testi densi di diritto, medicina o filosofia, attiva{' '}
          <strong>Blocchi</strong> nella barra di ripasso: isola un paragrafo alla volta e usa le
          frecce <kbd>↑</kbd>/<kbd>↓</kbd> per avanzare senza distrazioni.
        </p>
        <ArticleActionCTA
          badge="Power User Shortcuts"
          title="Diventa un maestro dell'Editor"
          description="Apri l'Editor e prova subito le scorciatoie da tastiera, le formule LaTeX KaTeX e il Focus Reader."
          buttonText="Apri l'Editor e prova subito"
          targetTab="dashboard"
          action="focus-editor"
          icon={Zap}
        />
      </div>
    ),
  },
];

export const PATCH_POSTS: PatchPost[] = [
  {
    id: 9,
    version: '1.0.1',
    title: 'Patch v1.0.1 — Barra Sottile Desktop, Pop-up Novità & Rifiniture',
    pinned: true,
    preview: 'Finestra desktop frameless con barra sottile, pop-up Novità collegato agli aggiornamenti e fix su updater e PWA.',
    highlights: [
      {
        icon: 'desktop',
        title: 'Barra sottile su Desktop',
        description: 'Nuova barra superiore da 34px adattata al tema con controlli finestra integrati (e semafori nativi su macOS).',
      },
      {
        icon: 'sparkles',
        title: 'Pop-up «Novità» dopo l’aggiornamento',
        description: 'Al primo avvio dopo un update vedi subito cosa cambia, con accesso rapido anche dalle Impostazioni.',
      },
      {
        icon: 'updater',
        title: 'Auto-updater più affidabile',
        description: 'Anteprima delle note di rilascio nelle notifiche, controllo manuale sempre reattivo e avvio locale sicuro senza chiavi di firma.',
      },
      {
        icon: 'zap',
        title: 'Rifiniture PWA e Bacheca',
        description: 'Risolto il ciclo rapido della guida PWA con «Riduci movimento» e ripuliti gli articoli della Bacheca.',
      },
    ],
    content: (
      <div className="leading-relaxed">
        <span className="text-blue-400">feat(desktop):</span> nuova barra superiore sottile da{' '}
        <strong>34px</strong> su Windows/Linux (finestra frameless con controlli integrati) e
        semafori nativi in overlay su macOS.<br />
        <span className="text-purple-400">feat(changelog):</span> aggiunto il pop-up compatto{' '}
        <strong>«Novità in Memo Male»</strong> al primo avvio dopo un aggiornamento (Desktop e PWA)
        e il pulsante rapido nelle Impostazioni.<br />
        <span className="text-emerald-400">fix(updater):</span> anteprima delle note di rilascio
        nel toast desktop, controllo manuale sempre reattivo durante i check automatici e avvio
        locale sicuro senza chiavi di firma.<br />
        <span className="text-amber-400">fix(pwa &amp; news):</span> corretto il ciclo rapido
        della guida PWA con <em>Riduci movimento</em> attivo e rimossi gli easter egg superflui
        dagli articoli della Bacheca.
      </div>
    ),
  },
  {
    id: 8,
    version: '1.0.0',
    title: 'Release v1.0.0 — Lancio Stabile Open Source (PWA + App Desktop)',
    pinned: false,
    preview: 'Prima release stabile 1.0: App Desktop nativa Tauri v2, auto-updater PWA/Desktop e sito portfolio collegato.',
    highlights: [
      {
        icon: 'desktop',
        title: 'App Desktop nativa',
        description: 'Disponibile per Windows, macOS e Linux con istanza singola e controlli rapidi.',
      },
      {
        icon: 'updater',
        title: 'Aggiornamenti automatici',
        description: 'Controllo automatico e manuale per Desktop e PWA, senza perdere i tuoi appunti.',
      },
      {
        icon: 'files',
        title: 'Apertura diretta dei file',
        description: 'Apri e importa .md, .txt, .json e .memo direttamente nell’app.',
      },
      {
        icon: 'shield',
        title: '100% Offline & Open Source',
        description: 'Tutti i tuoi dati restano sul dispositivo, sotto licenza MIT.',
      },
    ],
    content: (
      <div className="leading-relaxed">
        <span className="text-emerald-400">release(v1.0.0):</span> prima versione stabile di Memo
        Male sotto <strong>Licenza MIT Open Source</strong>, pronta per lo studio quotidiano su
        telefono, browser e desktop.<br />
        <span className="text-blue-400">feat(desktop):</span> aggiunta l&apos;<strong>App Desktop
        nativa Tauri v2</strong> per Windows (<code>.exe</code>/<code>.msi</code>), macOS (
        <code>.dmg</code> Apple Silicon &amp; Intel) e Linux (<code>.AppImage</code>/
        <code>.deb</code>) con protezione istanza singola e auto-updater firmato da GitHub Releases.<br />
        <span className="text-purple-400">feat(updater &amp; pwa):</span> controllo aggiornamenti
        automatico al ritorno sull&apos;app, al ripristino della connessione e ogni 30 minuti,
        pulsante manuale <em>&ldquo;Controlla aggiornamenti&rdquo;</em> nelle Impostazioni e
        apertura nativa dei file (<code>.md</code>, <code>.txt</code>, <code>.json</code>,{' '}
        <code>.memo</code>) tramite File Handling API.<br />
        <span className="text-amber-400">docs(credits):</span> collegato il sito portfolio
        ufficiale{' '}
        <a
          href={AUTHOR.website}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent hover:underline font-semibold"
        >
          {AUTHOR.websiteLabel}
        </a>{' '}
        nei crediti di Impostazioni, Privacy, Supporto e README, e aggiornati i workflow GitHub
        Actions a Node 24.
      </div>
    ),
  },
  {
    id: 1,
    version: '0.9.9',
    title: 'Release v0.9.9 — Revamp Completo & Release Candidate Open Source',
    pinned: false,
    preview: 'Release candidate Open Source (Licenza MIT) di Memo Male.',
    content: (
      <div className="leading-relaxed">
        <span className="text-emerald-400">release(v0.9.9):</span> revamp completo con{' '}
        <strong>Licenza MIT Open Source</strong>, documentazione completa in inglese e italiano e
        suite di test automatici in vista della v1.0.0.<br />
        <span className="text-blue-400">feat(srs):</span> intervalli SM-2 calibrati e distinti su
        tutti e 4 i pulsanti (Ripeti / Difficile / Buono / Facile), correzione del calcolo giorni e
        piena protezione dal cambio ora legale (DST).<br />
        <span className="text-blue-400">feat(export):</span> aggiunti <strong>Esporta Markdown (.md)</strong> e{' '}
        <strong>Copia Markdown</strong> nel menu Condividi dell&apos;Editor, oltre a JSON e Stampa/PDF
        multi-pagina pulita.<br />
        <span className="text-purple-400">feat(ocr &amp; pwa):</span> cache persistente Workbox (30
        giorni) per i dizionari Tesseract.js dopo il primo utilizzo, supporto installazione PWA
        nativa 1-click e aggiornamenti discreti tramite notifica.<br />
        <span className="text-amber-400">fix(editor &amp; recall):</span> supporto completo elisioni
        italiane (<code>l&apos;[entropia]</code>, <code>l&apos;==evidenziatore==</code>), date
        numeriche tra quadre, uscita sempre accessibile da Focus/Zen Mode, Focus Errori con snapshot
        coerente e immagini inline sicure.<br />
        <span className="text-blue-400">perf(a11y):</span> aggiornamento a Next.js 16 e React 19,
        lazy loading delle sezioni secondarie, supporto completo tastiera, contrasto WCAG AA su
        tutti i Biomi e ottimizzazione Mobile/Landscape.
      </div>
    ),
  },
  {
    id: 2,
    version: '0.9.0',
    title: 'Patch 0.9.0 — Scorciatoie da Tastiera Desktop & Flusso Studio',
    pinned: false,
    preview: 'Scorciatoie complete per lo studio attivo senza mouse.',
    content: (
      <div className="leading-relaxed">
        <span className="text-purple-400">feat(shortcuts):</span> scorciatoie desktop per lo studio
        attivo (<kbd>Spazio</kbd>/<kbd>Invio</kbd> svela, <kbd>1</kbd>/<kbd>&larr;</kbd> Non
        sapevo, <kbd>2</kbd>/<kbd>&rarr;</kbd> Sapevo +3 XP, <kbd>&uarr;</kbd>/<kbd>&darr;</kbd>{' '}
        navigazione a blocchi).<br />
        <span className="text-blue-400">feat(srs-completion):</span> controlli rapidi per la barra
        SRS a fine sessione (<kbd>1</kbd>=Ripeti, <kbd>2</kbd>=Difficile, <kbd>3</kbd>=Buono,{' '}
        <kbd>4</kbd>=Facile, <kbd>Esc</kbd>=Chiudi).<br />
        <span className="text-emerald-400">feat(editor-shortcuts):</span> supporto a{' '}
        <kbd>Ctrl/⌘+D</kbd> e <kbd>Ctrl/⌘+H</kbd> per nascondere, insieme a Grassetto, Evidenzia e
        Corsivo.
      </div>
    ),
  },
  {
    id: 3,
    version: '0.8.0',
    title: 'Patch 0.8.0 — Study Hub, Revisioni Programmate & Bacheca',
    pinned: false,
    preview: 'Introduzione dello Study Hub nel Profilo e ricerca nella Bacheca.',
    content: (
      <div className="leading-relaxed">
        <span className="text-purple-400">feat(study-hub):</span> integrato lo Study Hub nel
        Profilo con indice di prontezza, filtri per stato di salute e coda di ripasso guidata.<br />
        <span className="text-emerald-400">feat(news):</span> Bacheca rinnovata con filtri tematici,
        ricerca istantanea, preferiti salvati e simulatori didattici interattivi.<br />
        <span className="text-purple-400">fix(paper-rhythm):</span> sincronizzazione tipografica
        precisa su fogli a righe e quadretti.
      </div>
    ),
  },
  {
    id: 4,
    version: '0.7.0',
    title: 'Patch 0.7.0 — Architettura Modulare, OCR & Paper Engine',
    pinned: false,
    preview: 'Ottimizzazione digitazione, motore OCR locale e storage resiliente.',
    content: (
      <div className="leading-relaxed">
        <span className="text-purple-400">refactor(architecture):</span> scomposizione modulare di
        Editor, Dashboard e Impostazioni per prestazioni fluide durante la scrittura.<br />
        <span className="text-amber-400">fix(storage):</span> salvataggio sicuro su Page Lifecycle
        API (<code>visibilitychange</code> e <code>pagehide</code>) con IndexedDB.<br />
        <span className="text-amber-400">fix(ocr):</span> worker Tesseract.js dedicato con
        ridimensionamento automatico anti-OOM per foto ad alta risoluzione.
      </div>
    ),
  },
  {
    id: 5,
    version: '0.6.0',
    title: 'Patch 0.6.0 — Gamification, Biomi & Motore SM-2',
    pinned: false,
    preview: 'Sistema XP, 11 Biomi progressivi e ripetizione spaziata SM-2.',
    content: (
      <div className="leading-relaxed">
        <span className="text-blue-400">feat(gamification):</span> sistema XP (+3 XP/parola, cap
        500 XP/giorno), Streak giornaliero e Cammino della Conoscenza con 11 Biomi sbloccabili.<br />
        <span className="text-blue-400">feat(srs):</span> implementazione Spaced Repetition SM-2 con
        anteprima intervalli su ogni valutazione.<br />
        <span className="text-amber-400">fix(study):</span> bilanciamento Auto-Magic e gestione
        pulita dei popup di valutazione.
      </div>
    ),
  },
  {
    id: 6,
    version: '0.5.0',
    title: 'Patch 0.5.0 — Cronologia Undo/Redo, Hint Mode & Immagini',
    pinned: false,
    preview: 'Cronologia modifica, modalità indizio e supporto immagini compresse.',
    content: (
      <div className="leading-relaxed">
        <span className="text-blue-400">feat(editor):</span> aggiunta Modalità Indizio (Hint Mode),
        cronologia Undo/Redo e inserimento immagini compresse in WebP.<br />
        <span className="text-blue-400">feat(insights):</span> Heatmap attività ultimi 60 giorni e
        statistiche per categoria.<br />
        <span className="text-purple-400">feat(ux):</span> Focus Mode, Cestino con ripristino e
        migrazione dello storage a IndexedDB.
      </div>
    ),
  },
  {
    id: 7,
    version: '0.4.0',
    title: 'Patch 0.4.0 — Markdown Completo, KaTeX & Prima PWA',
    pinned: false,
    preview: 'Supporto formule LaTeX, formattazione Markdown e installazione offline.',
    content: (
      <div className="leading-relaxed">
        <span className="text-blue-400">feat(parser):</span> supporto completo Markdown e formule
        matematiche/scientifiche con KaTeX.<br />
        <span className="text-blue-400">feat(pwa):</span> supporto Progressive Web App offline e
        tema scuro adattivo.<br />
        <span className="text-gray-500 mt-2 block">
          {'// Dalle prime basi sperimentali fino alla v1.0.0 Open Source.'}
        </span>
      </div>
    ),
  },
];

/**
 * Restituisce la voce changelog di PATCH_POSTS corrispondente a una versione (es. "1.0.0" o "v1.0.0").
 */
export function getPatchPostForVersion(version: string): PatchPost | undefined {
  const normalized = version.trim().replace(/^v/i, '');
  if (!normalized) return undefined;

  const exact = PATCH_POSTS.find(
    (post) => post.version?.trim().replace(/^v/i, '') === normalized
  );
  if (exact) return exact;

  const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`(?:^|\\s)v?${escaped}(?:\\s|$|[—-])`, 'i');
  return PATCH_POSTS.find((post) => pattern.test(post.title));
}

export const PROMPT_PARTS = [
  { text: 'memomale', className: 'text-emerald-400 font-bold' },
  { text: '@', className: 'text-gray-400 mx-0.5' },
  { text: 'v1.0.1', className: 'text-blue-400 font-bold' },
  { text: ':$ ', className: 'text-gray-400 ml-0.5 mr-1' },
];

export const FUNNY_EGGS = [
  'che ne pensi di questa v1.0.1?',
  'open source & 100% offline :D',
  'niente più riletture passive!',
  'active recall + SM-2 = combo perfetta',
  'buono studio!',
  ':)',
];

export const COMMAND_EGGS = [
  'git status',
  'npm test',
  'echo "MIT License"',
  'whoami',
];
