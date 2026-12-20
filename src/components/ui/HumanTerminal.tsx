'use client';

import React, { useState, useEffect, memo } from 'react';
import { motion } from 'framer-motion';
import { PROMPT_PARTS, FUNNY_EGGS, COMMAND_EGGS } from '@/data/newsData';

const TOTAL_PROMPT_LENGTH = PROMPT_PARTS.reduce((acc, p) => acc + p.text.length, 0);

export const HumanTerminal = memo(function HumanTerminal() {
  const [promptCursor, setPromptCursor] = useState(0);
  const [commandText, setCommandText] = useState('');

  useEffect(() => {
    let isCancelled = false;
    let activeTimer: ReturnType<typeof setTimeout> | null = null;

    const sleep = (ms: number): Promise<void> =>
      new Promise((resolve) => {
        if (isCancelled) {
          resolve();
          return;
        }
        activeTimer = setTimeout(() => {
          activeTimer = null;
          resolve();
        }, ms);
      });

    const waitUntilVisible = async () => {
      while (!isCancelled && typeof document !== 'undefined' && document.hidden) {
        await sleep(500);
      }
    };

    const getTypeDelay = () => {
      let delay = Math.random() * 80 + 50;
      if (Math.random() < 0.15) delay += Math.random() * 150;
      return delay;
    };

    const getDeleteDelay = () => Math.random() * 20 + 20;

    const run = async () => {
      await sleep(700);

      for (let i = 1; i <= TOTAL_PROMPT_LENGTH; i++) {
        await waitUntilVisible();
        if (isCancelled) return;
        setPromptCursor(i);
        await sleep(getTypeDelay());
      }

      let availableEggs: string[] = [];
      let isFirstEgg = true;

      const getNextEgg = () => {
        if (isFirstEgg) {
          isFirstEgg = false;
          availableEggs = [...FUNNY_EGGS, ...COMMAND_EGGS].sort(() => Math.random() - 0.5);
          const firstIndex = availableEggs.findIndex((e) => FUNNY_EGGS.includes(e));
          return availableEggs.splice(Math.max(0, firstIndex), 1)[0];
        }
        if (availableEggs.length === 0) {
          availableEggs = [...FUNNY_EGGS, ...COMMAND_EGGS].sort(() => Math.random() - 0.5);
        }
        return availableEggs.pop()!;
      };

      while (!isCancelled) {
        await sleep(4500);
        await waitUntilVisible();
        if (isCancelled) return;

        const egg = getNextEgg();

        for (let i = 1; i <= egg.length; i++) {
          await waitUntilVisible();
          if (isCancelled) return;
          setCommandText(egg.slice(0, i));
          await sleep(getTypeDelay());
        }

        await sleep(4500);
        await waitUntilVisible();
        if (isCancelled) return;

        for (let i = egg.length - 1; i >= 0; i--) {
          await waitUntilVisible();
          if (isCancelled) return;
          setCommandText(egg.slice(0, i));
          await sleep(getDeleteDelay());
        }
      }
    };

    run();
    return () => {
      isCancelled = true;
      if (activeTimer !== null) clearTimeout(activeTimer);
    };
  }, []);

  return (
    <div className="pt-2 flex flex-wrap items-center min-h-[24px] whitespace-pre-wrap break-words">
      <div className="inline-flex items-center shrink-0">
        {PROMPT_PARTS.map((part, i) => {
          const prevChars = PROMPT_PARTS.slice(0, i).reduce((acc, p) => acc + p.text.length, 0);
          const charsAvailableForThisPart = promptCursor - prevChars;
          if (charsAvailableForThisPart <= 0) return null;
          const toShow = part.text.slice(0, charsAvailableForThisPart);
          return (
            <span key={i} className={part.className}>
              {toShow}
            </span>
          );
        })}
      </div>
      <span className="text-gray-200 break-words">{commandText}</span>
      <motion.span
        animate={{ opacity: [1, 0] }}
        transition={{ repeat: Infinity, duration: 0.9, ease: 'linear' }}
        className="inline-block w-2 sm:w-2.5 h-3.5 sm:h-4 bg-violet-500 shadow-sm ml-0.5 shrink-0"
      />
    </div>
  );
});
