'use client';

import React, { memo } from 'react';
import { motion } from 'framer-motion';
import { HelpCircle, ExternalLink } from 'lucide-react';
import { AUTHOR, ISSUES_URL, REPO_URL } from '@/config/appConfig';

export interface HomeSupportTabProps {
  onCrossLink: (tabIndex: number) => void;
}

export const HomeSupportTab = memo(function HomeSupportTab({ onCrossLink }: HomeSupportTabProps) {
  return (
    <div className="flex-1 flex flex-col items-center p-6 pb-24 sm:p-10 md:pb-10 bg-white dark:bg-neutral-900 rounded-t-2xl sm:rounded-2xl border-t border-l border-r sm:border-b border-gray-200 dark:border-neutral-800 shadow-sm overflow-y-auto no-scrollbar">
      <motion.div
        animate={{ rotate: [0, 18, 18, 0], y: [0, -3, -3, 0] }}
        transition={{
          duration: 1.5,
          times: [0, 0.3, 0.8, 1],
          ease: 'easeInOut',
          repeat: Infinity,
          repeatDelay: 4,
        }}
        className="mb-6 shrink-0"
      >
        <HelpCircle className="w-12 h-12 text-amber-500" />
      </motion.div>
      <h2 className="text-2xl font-bold mb-6 text-center">Supporto &amp; FAQ</h2>
      <div className="w-full max-w-2xl space-y-10 text-left pb-8">
        <p className="text-gray-500 dark:text-gray-400 text-center mb-4">
          Hai dubbi su come sfruttare al massimo Memo Male? Ecco le risposte alle domande più
          frequenti.
        </p>

        {/* Gruppo 0: I Primi Passi */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-gray-800 dark:text-gray-200 border-b border-gray-200 dark:border-neutral-800 pb-2 flex items-center gap-2">
            <span>🌱</span> I Primi Passi
          </h3>

          <div className="bg-emerald-50 dark:bg-emerald-900/20 p-5 rounded-xl border border-emerald-100 dark:border-emerald-800/50">
            <h4 className="font-bold text-gray-900 dark:text-white mb-2 flex items-start gap-2">
              <span className="text-amber-500">Q.</span> Come creo il mio primissimo appunto?
            </h4>
            <p className="text-sm sm:text-base text-gray-600 dark:text-neutral-300 leading-relaxed pl-6">
              <span className="font-semibold text-gray-800 dark:text-gray-300">A.</span> Dalla{' '}
              <button
                type="button"
                onClick={() => onCrossLink(0)}
                className="text-accent hover:underline font-medium focus:outline-none cursor-pointer"
              >
                Dashboard
              </button>
              , digita il titolo nella barra in alto e premi <strong>Invio</strong>, oppure tocca
              una delle pillole categoria che appaiono mentre scrivi. Toccando il pulsante{' '}
              <strong>&quot;+&quot;</strong> a barra vuota puoi anche scegliere una categoria
              predefinita o importare file (<code>.json</code>, <code>.memo</code>, <code>.md</code>
              , <code>.txt</code>). Ogni modifica viene salvata automaticamente in tempo reale!
            </p>
          </div>

          <div className="bg-emerald-50 dark:bg-emerald-900/20 p-5 rounded-xl border border-emerald-100 dark:border-emerald-800/50">
            <h4 className="font-bold text-gray-900 dark:text-white mb-2 flex items-start gap-2">
              <span className="text-amber-500">Q.</span> Perché alcune parole sono &quot;coperte&quot;
              quando studio?
            </h4>
            <p className="text-sm sm:text-base text-gray-600 dark:text-neutral-300 leading-relaxed pl-6">
              <span className="font-semibold text-gray-800 dark:text-gray-300">A.</span> È
              l&apos;Active Recall! Sono i concetti chiave nascosti per metterti alla prova. Passa
              alla scheda <strong>Ripasso</strong> in alto a destra nell&apos;Editor, richiama la
              risposta a mente e poi cliccala (o premi <kbd className="bg-gray-200 dark:bg-neutral-700 px-1.5 py-0.5 rounded text-xs font-mono">Spazio</kbd>) per svelarla e autovalutarti.
            </p>
          </div>

          <div className="bg-emerald-50 dark:bg-emerald-900/20 p-5 rounded-xl border border-emerald-100 dark:border-emerald-800/50">
            <h4 className="font-bold text-gray-900 dark:text-white mb-2 flex items-start gap-2">
              <span className="text-amber-500">Q.</span> Come elimino o ripristino un appunto?
            </h4>
            <p className="text-sm sm:text-base text-gray-600 dark:text-neutral-300 leading-relaxed pl-6">
              <span className="font-semibold text-gray-800 dark:text-gray-300">A.</span> Tocca
              l&apos;icona del cestino sulla card (o dentro l&apos;Editor): l&apos;appunto finisce
              nel <strong>Cestino protetto</strong>, accessibile dall&apos;icona del cestino in alto
              a destra nella sezione <em>&quot;I tuoi appunti&quot;</em>. Da lì puoi ripristinarlo
              con un clic oppure usare <em>&quot;Svuota Cestino&quot;</em>.
            </p>
          </div>
        </div>

        {/* Gruppo 1: Studio e Metodologia */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-gray-800 dark:text-gray-200 border-b border-gray-200 dark:border-neutral-800 pb-2 flex items-center gap-2">
            <span>📚</span> Studio e Metodologia
          </h3>

          <div className="bg-gray-50 dark:bg-neutral-800/50 p-5 rounded-xl border border-gray-100 dark:border-neutral-800">
            <h4 className="font-bold text-gray-900 dark:text-white mb-2 flex items-start gap-2">
              <span className="text-amber-500">Q.</span> Come funziona la Ripetizione Spaziata SM-2?
            </h4>
            <p className="text-sm sm:text-base text-gray-600 dark:text-neutral-300 leading-relaxed pl-6">
              <span className="font-semibold text-gray-800 dark:text-gray-300">A.</span> A fine
              ripasso puoi scegliere tra <strong>Ripeti</strong>, <strong>Difficile</strong>,{' '}
              <strong>Buono</strong> e <strong>Facile</strong>. L&apos;algoritmo SM-2 programma la
              prossima scadenza al momento ottimale prima che la memoria decada, e raccoglie tutte le
              scadenze nello{' '}
              <button
                type="button"
                onClick={() => onCrossLink(1)}
                className="text-accent hover:underline font-medium focus:outline-none cursor-pointer"
              >
                Study Hub del Profilo
              </button>
              .
            </p>
          </div>

          <div className="bg-gray-50 dark:bg-neutral-800/50 p-5 rounded-xl border border-gray-100 dark:border-neutral-800">
            <h4 className="font-bold text-gray-900 dark:text-white mb-2 flex items-start gap-2">
              <span className="text-amber-500">Q.</span> Come funziona la Modalità Indizio (Hint Mode)?
            </h4>
            <p className="text-sm sm:text-base text-gray-600 dark:text-neutral-300 leading-relaxed pl-6">
              <span className="font-semibold text-gray-800 dark:text-gray-300">A.</span> Puoi
              attivarla dalla barra di Ripasso o{' '}
              <button
                type="button"
                onClick={() => onCrossLink(3)}
                className="text-accent hover:underline font-medium focus:outline-none cursor-pointer"
              >
                nelle Impostazioni
              </button>
              : invece di un rettangolo completamente coperto vedrai prima e ultima lettera della
              parola nascosta (es.{' '}
              <code className="bg-gray-200 dark:bg-neutral-700 px-1 py-0.5 rounded text-xs">R••a</code>
              ).
            </p>
          </div>
        </div>

        {/* Gruppo 2: Scrittura ed Editor */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-gray-800 dark:text-gray-200 border-b border-gray-200 dark:border-neutral-800 pb-2 flex items-center gap-2">
            <span>✍️</span> Scrittura, Immagini &amp; Export
          </h3>

          <div className="bg-gray-50 dark:bg-neutral-800/50 p-5 rounded-xl border border-gray-100 dark:border-neutral-800">
            <h4 className="font-bold text-gray-900 dark:text-white mb-2 flex items-start gap-2">
              <span className="text-amber-500">Q.</span> Come faccio ad oscurare una parola mentre
              scrivo?
            </h4>
            <div className="text-sm sm:text-base text-gray-600 dark:text-neutral-300 leading-relaxed pl-6 space-y-2">
              <ul className="list-disc pl-4 space-y-1">
                <li>
                  <strong>Menu Contestuale / Toolbar:</strong> seleziona la parola e tocca{' '}
                  <strong>Nascondi</strong>.
                </li>
                <li>
                  <strong>Scorciatoia Rapida:</strong> seleziona il testo e premi{' '}
                  <kbd className="bg-gray-200 dark:bg-neutral-700 px-1.5 py-0.5 rounded text-xs font-mono">
                    Ctrl/⌘ + D
                  </kbd>{' '}
                  oppure{' '}
                  <kbd className="bg-gray-200 dark:bg-neutral-700 px-1.5 py-0.5 rounded text-xs font-mono">
                    Ctrl/⌘ + H
                  </kbd>
                  .
                </li>
                <li>
                  <strong>Parentesi quadre manuali:</strong> scrivi direttamente{' '}
                  <code className="bg-gray-200 dark:bg-neutral-700 px-1 py-0.5 rounded text-xs">
                    La capitale d&apos;Italia è [Roma]
                  </code>
                  .
                </li>
                <li>
                  <strong>Auto-Magic ✨:</strong> in Modalità Ripasso oscura automaticamente
                  concetti chiave, date e nomi propri senza scrivere nessuna sintassi.
                </li>
              </ul>
            </div>
          </div>

          <div className="bg-gray-50 dark:bg-neutral-800/50 p-5 rounded-xl border border-gray-100 dark:border-neutral-800">
            <h4 className="font-bold text-gray-900 dark:text-white mb-2 flex items-start gap-2">
              <span className="text-amber-500">Q.</span> Posso inserire immagini o estrarre testo da
              foto (OCR)?
            </h4>
            <p className="text-sm sm:text-base text-gray-600 dark:text-neutral-300 leading-relaxed pl-6">
              <span className="font-semibold text-gray-800 dark:text-gray-300">A.</span>{' '}
              <strong>Sì, entrambe le cose!</strong> Dalla barra strumenti dell&apos;Editor puoi
              inserire immagini (incollandole, trascinandole o dal selettore file: vengono compresse
              automaticamente in WebP locale per occupare pochissimo spazio) oppure usare lo{' '}
              <strong>Scanner OCR</strong> (Tesseract.js) per estrarre testo da dispense e libri. I
              dizionari OCR si scaricano al primo utilizzo e vengono poi salvati in cache locale per
              lavorare anche offline, senza mai caricare le tue immagini su server esterni.
            </p>
          </div>

          <div className="bg-gray-50 dark:bg-neutral-800/50 p-5 rounded-xl border border-gray-100 dark:border-neutral-800">
            <h4 className="font-bold text-gray-900 dark:text-white mb-2 flex items-start gap-2">
              <span className="text-amber-500">Q.</span> In quali formati posso esportare i miei
              appunti?
            </h4>
            <p className="text-sm sm:text-base text-gray-600 dark:text-neutral-300 leading-relaxed pl-6">
              <span className="font-semibold text-gray-800 dark:text-gray-300">A.</span> Dal menu{' '}
              <strong>Condividi</strong> nell&apos;Editor puoi esportare la singola nota in{' '}
              <strong>Markdown (<code>.md</code>)</strong>, copiarla in Markdown o per WhatsApp,
              condividerla come file <strong>JSON</strong> (con categoria inclusa) oppure salvarla in{' '}
              <strong>Stampa / PDF</strong> pulito multi-pagina. Per un backup completo di tutto
              l&apos;archivio usa &quot;Esporta Backup&quot;{' '}
              <button
                type="button"
                onClick={() => onCrossLink(3)}
                className="text-accent hover:underline font-medium focus:outline-none cursor-pointer"
              >
                nelle Impostazioni
              </button>
              .
            </p>
          </div>
        </div>

        {/* Gruppo 3: Salvataggio & Gamification */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-gray-800 dark:text-gray-200 border-b border-gray-200 dark:border-neutral-800 pb-2 flex items-center gap-2">
            <span>💾</span> Offline, Dispositivi &amp; Cammino della Conoscenza
          </h3>

          <div className="bg-gray-50 dark:bg-neutral-800/50 p-5 rounded-xl border border-gray-100 dark:border-neutral-800">
            <h4 className="font-bold text-gray-900 dark:text-white mb-2 flex items-start gap-2">
              <span className="text-amber-500">Q.</span> Come sposto i miei appunti tra telefono e
              PC?
            </h4>
            <p className="text-sm sm:text-base text-gray-600 dark:text-neutral-300 leading-relaxed pl-6">
              <span className="font-semibold text-gray-800 dark:text-gray-300">A.</span> Per
              garantire privacy totale senza server cloud, non esiste sincronizzazione automatica.
              Ti basta esportare il backup JSON{' '}
              <button
                type="button"
                onClick={() => onCrossLink(3)}
                className="text-accent hover:underline font-medium focus:outline-none cursor-pointer"
              >
                nelle Impostazioni
              </button>
              , inviarlo all&apos;altro dispositivo (AirDrop, email, chat) e importarlo o trascinarlo
              sulla Dashboard.
            </p>
          </div>

          <div className="bg-gray-50 dark:bg-neutral-800/50 p-5 rounded-xl border border-gray-100 dark:border-neutral-800">
            <h4 className="font-bold text-gray-900 dark:text-white mb-2 flex items-start gap-2">
              <span className="text-amber-500">Q.</span> Come funzionano XP, Streak e Biomi?
            </h4>
            <p className="text-sm sm:text-base text-gray-600 dark:text-neutral-300 leading-relaxed pl-6">
              <span className="font-semibold text-gray-800 dark:text-gray-300">A.</span> Ogni parola
              ricordata in Ripasso assegna <strong>+3 XP</strong> (fino a 500 XP al giorno). Con 50
              XP giornalieri mantieni acceso il tuo <strong>Streak</strong> e scali gli 11 Biomi del
              Cammino della Conoscenza nel{' '}
              <button
                type="button"
                onClick={() => onCrossLink(1)}
                className="text-accent hover:underline font-medium focus:outline-none cursor-pointer"
              >
                Profilo
              </button>
              , sbloccando colori, forme, icone ed effetti per il tuo badge personale!
            </p>
          </div>
        </div>

        {/* Footer GitHub Issues & Social */}
        <div className="text-center mt-10 space-y-3 pt-4 border-t border-gray-100 dark:border-neutral-800">
          <p className="text-sm text-gray-500 dark:text-neutral-400">
            Hai altre domande, hai trovato un bug o vuoi proporre un miglioramento?
            <br />
            <a
              href={ISSUES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 hover:underline font-semibold mt-1"
            >
              Segnalalo su GitHub Issues
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-gray-500 dark:text-neutral-400">
            <a href={AUTHOR.website} target="_blank" rel="noopener noreferrer" className="hover:text-accent hover:underline font-medium">
              Portfolio ({AUTHOR.websiteLabel})
            </a>
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="hover:text-accent hover:underline">
              Repository GitHub
            </a>
            <a href={AUTHOR.x} target="_blank" rel="noopener noreferrer" className="hover:text-accent hover:underline">
              X ({AUTHOR.xHandle})
            </a>
            <a href={AUTHOR.youtube} target="_blank" rel="noopener noreferrer" className="hover:text-accent hover:underline">
              YouTube ({AUTHOR.youtubeHandle})
            </a>
            <a href={AUTHOR.instagram} target="_blank" rel="noopener noreferrer" className="hover:text-accent hover:underline">
              Instagram ({AUTHOR.instagramHandle})
            </a>
          </div>
        </div>
      </div>
    </div>
  );
});
