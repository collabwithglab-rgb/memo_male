'use client';

import React, { memo } from 'react';
import { motion } from 'framer-motion';
import { Shield, ExternalLink } from 'lucide-react';
import { APP_NAME, APP_VERSION, AUTHOR, ISSUES_URL, REPO_URL } from '@/config/appConfig';

export interface HomePrivacyTabProps {
  onCrossLink: (tabIndex: number) => void;
}

export const HomePrivacyTab = memo(function HomePrivacyTab({ onCrossLink }: HomePrivacyTabProps) {
  return (
    <div className="flex-1 flex flex-col items-center p-6 pb-24 sm:p-10 md:pb-10 bg-white dark:bg-neutral-900 rounded-t-2xl sm:rounded-2xl border-t border-l border-r sm:border-b border-gray-200 dark:border-neutral-800 shadow-sm overflow-y-auto no-scrollbar">
      <div className="relative mb-6 shrink-0">
        <motion.div
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 2, ease: 'easeInOut', repeat: Infinity, repeatDelay: 3 }}
        >
          <Shield className="w-12 h-12 text-emerald-500" />
          <motion.div
            animate={{ opacity: [0, 1, 0] }}
            transition={{ duration: 1.5, ease: 'easeInOut', repeat: Infinity, repeatDelay: 3.5 }}
            className="absolute inset-0"
          >
            <Shield className="w-12 h-12 text-emerald-300 blur-[3px]" />
          </motion.div>
        </motion.div>
      </div>
      <h2 className="text-2xl font-bold mb-6 text-center">Privacy e Termini</h2>

      <div className="w-full max-w-2xl space-y-6 text-left pb-8">
        <div className="text-center mb-8">
          <p className="text-gray-500 dark:text-gray-400">
            La tua privacy e la licenza open source, spiegate in modo semplice e trasparente.
          </p>
          <span className="inline-block text-xs text-gray-500 dark:text-neutral-400 mt-1 font-mono">
            {APP_NAME} v{APP_VERSION} • Licenza MIT
          </span>
        </div>

        <div className="space-y-6">
          {/* Intro Privacy */}
          <div className="bg-gray-50 dark:bg-neutral-800/50 p-5 rounded-xl border border-gray-100 dark:border-neutral-800">
            <h3 className="font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Informativa sulla Privacy (GDPR UE 2016/679)
            </h3>
            <p className="text-sm sm:text-base text-gray-600 dark:text-neutral-300 leading-relaxed">
              <span className="font-semibold text-gray-800 dark:text-gray-200">In parole semplici:</span>{' '}
              i tuoi dati sono e restano solo tuoi. Non vengono raccolti su server esterni, non
              esiste alcun account e non c&apos;è alcuna profilazione. Sono{' '}
              <strong>{AUTHOR.name}</strong> e ho progettato Memo Male come software{' '}
              <strong>open source e offline-first</strong> affinché tu possa verificare in piena
              trasparenza come funziona.
            </p>
          </div>

          {/* 1. Architettura */}
          <div className="bg-gray-50 dark:bg-neutral-800/50 p-5 rounded-xl border border-gray-100 dark:border-neutral-800">
            <h4 className="font-bold text-gray-900 dark:text-white mb-2">
              1. Chi ha creato l&apos;app e dove risiedono i dati?
            </h4>
            <p className="text-sm sm:text-base text-gray-600 dark:text-neutral-300 leading-relaxed">
              Memo Male è un progetto open source creato da <strong>{AUTHOR.name}</strong> con
              architettura <strong>100% Client-Side (Offline-First)</strong>: non dispone di un
              database remoto per i tuoi appunti. Tutto ciò che scrivi (appunti, formule LaTeX,
              immagini, categorie, tag, statistiche SM-2, XP e preferenze) viene memorizzato{' '}
              <strong>esclusivamente sul tuo dispositivo</strong> tramite IndexedDB e LocalStorage
              (trattamento per fini strettamente personali, Art. 2.2.c GDPR).
            </p>
            <p className="text-sm sm:text-base text-gray-600 dark:text-neutral-300 leading-relaxed mt-3">
              ⚠️ <strong>Da ricordare:</strong> poiché i dati restano solo sul tuo browser, ti
              consigliamo di fare periodicamente una copia di sicurezza con &quot;Esporta Backup&quot;{' '}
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

          {/* 2. Tracker, Cookie, OCR */}
          <div className="bg-gray-50 dark:bg-neutral-800/50 p-5 rounded-xl border border-gray-100 dark:border-neutral-800">
            <h4 className="font-bold text-gray-900 dark:text-white mb-2">
              2. Cookie, Tracciamento e Scanner OCR
            </h4>
            <div className="text-sm sm:text-base text-gray-600 dark:text-neutral-300 leading-relaxed space-y-3">
              <p>
                • <strong>Zero Cookie di Tracciamento:</strong> nessun cookie pubblicitario,
                nessun Google Analytics, nessun pixel o tracker di terze parti.
              </p>
              <p>
                • <strong>Font Self-Hosted:</strong> i font sono incorporati durante il build
                dell&apos;app; durante l&apos;uso non vengono contattati server esterni di font.
              </p>
              <p>
                • <strong>Scanner OCR Locale con Cache Offline:</strong> il riconoscimento del
                testo dalle foto utilizza <strong>Tesseract.js</strong> in locale nel browser via
                WebAssembly. Solo al primo utilizzo il browser scarica i dizionari linguistici dal
                CDN e il Service Worker li memorizza in cache locale (<code>CacheFirst</code> per 30
                giorni) affinché funzionino anche offline. Le tue foto e il testo estratto non
                lasciano mai il tuo dispositivo.
              </p>
              <p>
                • <strong>Hosting Statico:</strong> i normali log tecnici di rete dell&apos;hosting
                servono solo a distribuire i file dell&apos;app web e non hanno alcun accesso ai
                tuoi appunti locali.
              </p>
            </div>
          </div>

          {/* 3. Diritti */}
          <div className="bg-gray-50 dark:bg-neutral-800/50 p-5 rounded-xl border border-gray-100 dark:border-neutral-800">
            <h4 className="font-bold text-gray-900 dark:text-white mb-2">
              3. I tuoi diritti e controllo totale (Art. 15–22 GDPR)
            </h4>
            <div className="text-sm sm:text-base text-gray-600 dark:text-neutral-300 leading-relaxed space-y-3">
              <p>
                • <strong>Portabilità (Art. 20 GDPR):</strong> puoi esportare in qualsiasi momento
                tutti i tuoi dati in formato aperto JSON oppure singoli appunti in Markdown (
                <code>.md</code>) e PDF.
              </p>
              <p>
                • <strong>Cancellazione immediata (Art. 17 GDPR):</strong> puoi eliminare singole
                note, svuotare il Cestino oppure azzerare tutto dal pulsante &quot;Elimina Tutti i
                Dati&quot;{' '}
                <button
                  type="button"
                  onClick={() => onCrossLink(3)}
                  className="text-accent hover:underline font-medium focus:outline-none cursor-pointer"
                >
                  in Impostazioni → Dati &amp; Backup
                </button>
                .
              </p>
            </div>
          </div>

          {/* 4. Licenza Open Source MIT & Termini */}
          <div className="bg-gray-50 dark:bg-neutral-800/50 p-5 rounded-xl border border-gray-100 dark:border-neutral-800 mt-8">
            <h3 className="font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Termini di Utilizzo &amp; Licenza Open Source (MIT)
            </h3>
            <div className="text-sm sm:text-base text-gray-600 dark:text-neutral-300 leading-relaxed space-y-3">
              <p>
                • <strong>Licenza MIT:</strong> Memo Male è rilasciato come software libero e open
                source sotto{' '}
                <a
                  href={`${REPO_URL}/blob/public/LICENSE`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent hover:underline font-semibold"
                >
                  Licenza MIT
                </a>{' '}
                (Copyright &copy; 2026 {AUTHOR.name}). Puoi usarlo, studiarlo, modificarlo e
                ridistribuirlo liberamente rispettando i termini della licenza MIT.
              </p>
              <p>
                • <strong>Proprietà dei Tuoi Contenuti:</strong> resti l&apos;unico proprietario di
                tutti gli appunti, formule e materiali che scrivi o importi.
              </p>
              <p>
                • <strong>Software &quot;As Is&quot; &amp; Backup:</strong> come previsto dalla
                licenza MIT, il software è fornito &quot;così com&apos;è&quot;, senza garanzie. La
                conservazione delle copie di sicurezza spetta all&apos;utente.
              </p>
            </div>
            <p className="text-sm sm:text-base text-gray-600 dark:text-neutral-300 leading-relaxed mt-4 pt-3 border-t border-gray-200 dark:border-neutral-700/60">
              💡 <strong>Consiglio:</strong> fai backup regolari! Scopri di più nelle{' '}
              <button
                type="button"
                onClick={() => onCrossLink(4)}
                className="text-accent hover:underline font-medium focus:outline-none cursor-pointer"
              >
                FAQ del Supporto
              </button>{' '}
              o vai{' '}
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

        <div className="text-center mt-10 space-y-4">
          <p className="text-sm text-gray-500 dark:text-neutral-400">
            Segnalazioni, dubbi sulla privacy o contributi open source?{' '}
            <a
              href={ISSUES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline font-semibold"
            >
              Apri una Issue su GitHub
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </p>

          <div className="pt-2">
            <p className="font-semibold text-gray-900 dark:text-white text-lg mb-2">
              Buono Studio! :)
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-sm text-gray-500 dark:text-neutral-400">
              <a href={AUTHOR.website} target="_blank" rel="noopener noreferrer" className="text-emerald-600 dark:text-emerald-400 hover:underline font-medium">
                Portfolio ({AUTHOR.websiteLabel})
              </a>
              <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="text-emerald-600 dark:text-emerald-400 hover:underline font-medium">
                GitHub
              </a>
              <a href={AUTHOR.x} target="_blank" rel="noopener noreferrer" className="text-emerald-600 dark:text-emerald-400 hover:underline font-medium">
                X ({AUTHOR.xHandle})
              </a>
              <a href={AUTHOR.youtube} target="_blank" rel="noopener noreferrer" className="text-emerald-600 dark:text-emerald-400 hover:underline font-medium">
                YouTube ({AUTHOR.youtubeHandle})
              </a>
              <a href={AUTHOR.instagram} target="_blank" rel="noopener noreferrer" className="text-emerald-600 dark:text-emerald-400 hover:underline font-medium">
                Instagram ({AUTHOR.instagramHandle})
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
