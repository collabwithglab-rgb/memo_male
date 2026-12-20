'use client';

import React, { memo } from 'react';
import { motion } from 'framer-motion';
import { Lock, CheckCircle2, Star } from 'lucide-react';
import { type Reward } from '@/utils/rewardsUtils';
import { type Biome } from '@/utils/biomesUtils';
import { RewardPreview } from './RewardPreview';

const REWARD_TYPE_LABELS: Record<Reward['type'], string> = {
  color: 'Colore',
  shape: 'Forma',
  icon: 'Icona',
  effect: 'Effetto',
};

export interface LevelSerpentNodeProps {
  lvl: number;
  rewards: Reward[];
  idx: number;
  isLast: boolean;
  unlocked: boolean;
  isCurrentTarget: boolean;
  reqXp: number;
  isMilestone: boolean;
  isPathCompleted: boolean;
  isPathInProgress: boolean;
  segmentProgress: number;
  biome: Biome;
  currentTargetRef: React.RefObject<HTMLDivElement | null> | null;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
  isEquipped: (reward: Reward) => boolean;
  onClickReward: (reward: Reward, unlocked: boolean) => void;
  onHoverReward: (reward: Reward) => void;
  onLeaveReward: () => void;
}

export const LevelSerpentNode = memo(function LevelSerpentNode({
  lvl,
  rewards,
  idx,
  isLast,
  unlocked,
  isCurrentTarget,
  reqXp,
  isMilestone,
  isPathCompleted,
  isPathInProgress,
  segmentProgress,
  biome,
  currentTargetRef,
  scrollContainerRef,
  isEquipped,
  onClickReward,
  onHoverReward,
  onLeaveReward,
}: LevelSerpentNodeProps) {
  const isEven = idx % 2 === 0;

  // Classi statiche complete Tailwind v4 (zero interpolazione dinamica a runtime!)
  const pathBorderClass = isPathCompleted
    ? `${biome.border} ${biome.dropShadow} animate-energy-flow`
    : isPathInProgress
    ? biome.borderSoft
    : 'border-gray-200/50 dark:border-neutral-800/40';

  const containerShapeClass = isEven
    ? `pl-6 sm:pl-12 pr-2 sm:pr-4 ${
        isLast
          ? 'border-0 pb-0'
          : 'border-l-[4px] sm:border-l-[8px] border-b-[4px] sm:border-b-[8px] border-transparent rounded-bl-[40px] sm:rounded-bl-[60px] pb-10 sm:pb-24'
      }`
    : `pr-6 sm:pr-12 pl-2 sm:pl-4 ${
        isLast
          ? 'border-0 pb-0'
          : 'border-r-[4px] sm:border-r-[8px] border-b-[4px] sm:border-b-[8px] border-transparent rounded-br-[40px] sm:rounded-br-[60px] pb-10 sm:pb-24'
      }`;

  const nodeAlignClass = isEven
    ? 'left-[-2px] sm:left-[-4px] -translate-x-1/2'
    : 'right-[-2px] sm:right-[-4px] translate-x-1/2';

  const safeProgress = Number.isFinite(segmentProgress) ? Math.max(0, Math.min(100, segmentProgress)) : 0;

  return (
    <motion.div
      key={lvl}
      ref={isCurrentTarget ? currentTargetRef : null}
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ root: scrollContainerRef, once: true, margin: '-50px' }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      role="listitem"
      aria-label={`Livello ${lvl} (${biome.name}), ${reqXp} XP richiesti. ${unlocked ? 'Sbloccato' : 'Bloccato'}`}
      className={`relative flex flex-col w-full transition-all duration-700 ${containerShapeClass} ${
        unlocked ? 'opacity-100' : 'opacity-90'
      }`}
      style={{ '--biome-accent': biome.accentRgb } as React.CSSProperties}
    >
      {/* Linea del percorso */}
      {!isLast && (
        <div
          className={`absolute top-0 -bottom-[4px] sm:-bottom-[8px] pointer-events-none z-[-1]
          ${
            isEven
              ? '-left-[4px] sm:-left-[8px] right-0 border-l-[4px] sm:border-l-[8px] border-b-[4px] sm:border-b-[8px] rounded-bl-[40px] sm:rounded-bl-[60px]'
              : 'left-0 -right-[4px] sm:-right-[8px] border-r-[4px] sm:border-r-[8px] border-b-[4px] sm:border-b-[8px] rounded-br-[40px] sm:rounded-br-[60px]'
          }
          ${pathBorderClass}
        `}
        />
      )}

      {/* Radar Ping sul target corrente */}
      {isCurrentTarget && (
        <div
          className={`absolute top-[-2px] sm:top-[-4px] w-11 h-11 sm:w-14 sm:h-14 -translate-y-1/2 rounded-full animate-ping opacity-40 bg-gradient-to-br ${biome.gradient} z-0 ${nodeAlignClass}`}
        />
      )}

      {/* Nodo centrale livello */}
      <div
        className={`absolute top-[-2px] sm:top-[-4px] -translate-y-1/2 w-11 h-11 sm:w-14 sm:h-14 rounded-full border-[3px] sm:border-[4px] flex flex-col items-center justify-center font-black z-20 transition-all duration-500
        ${nodeAlignClass}
        ${
          isMilestone
            ? unlocked
              ? `scale-[1.15] sm:scale-[1.4] ${biome.shadowStrong} border-white/40`
              : isCurrentTarget
              ? 'scale-[1.25] sm:scale-[1.5]'
              : 'scale-100 sm:scale-125'
            : unlocked
            ? 'scale-100 sm:scale-110'
            : isCurrentTarget
            ? 'scale-105 sm:scale-125'
            : 'scale-90 sm:scale-100'
        }
        ${
          unlocked
            ? `bg-gradient-to-br ${biome.gradient} text-white ${biome.shadow} border-white/20`
            : isCurrentTarget
            ? `bg-white dark:bg-neutral-800 ${biome.text} ${biome.border} ${biome.shadow}`
            : 'bg-gray-100/90 dark:bg-neutral-800/90 text-gray-500 dark:text-gray-400 backdrop-blur-sm border-gray-200 dark:border-neutral-700'
        }`}
      >
        {isCurrentTarget && (
          <svg
            viewBox="0 0 72 72"
            className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[52px] h-[52px] sm:w-[72px] sm:h-[72px] -rotate-90 pointer-events-none ${biome.dropShadow}`}
          >
            <circle
              cx="36"
              cy="36"
              r="32"
              stroke="currentColor"
              strokeWidth="4"
              fill="none"
              className="text-gray-200/50 dark:text-neutral-800/50"
            />
            <circle
              cx="36"
              cy="36"
              r="32"
              stroke="currentColor"
              strokeWidth="4"
              fill="none"
              className={`${biome.text} transition-all duration-1000 ease-out`}
              strokeDasharray="201"
              strokeDashoffset={201 * (1 - safeProgress / 100)}
              strokeLinecap="round"
            />
          </svg>
        )}
        {isMilestone && (
          <Star
            className={`w-2.5 h-2.5 sm:w-3 sm:h-3 mb-[-2px] ${
              unlocked ? 'text-yellow-300 drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]' : 'text-current'
            }`}
            fill="currentColor"
          />
        )}
        <span
          className={`${isMilestone ? 'text-xs sm:text-sm leading-none mt-1' : 'text-sm sm:text-lg'} ${
            unlocked ? 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]' : ''
          }`}
        >
          {lvl}
        </span>
      </div>

      <div className={`w-full flex flex-col mt-4 sm:mt-8 relative z-10 ${isEven ? 'items-start' : 'items-end'}`}>
        <div className={`mb-4 sm:mb-8 flex flex-col ${isEven ? 'items-start' : 'items-end'}`}>
          {isCurrentTarget && (
            <span
              className={`mb-3 text-[10px] uppercase tracking-[0.2em] bg-gradient-to-r ${biome.gradient} text-white px-4 py-1.5 rounded-full font-black shadow-lg ${biome.shadow} animate-pulse`}
            >
              Prossimo Obiettivo
            </span>
          )}
          <div className={`flex flex-wrap items-center gap-3 sm:gap-4 ${isEven ? 'justify-start' : 'justify-end'}`}>
            <h3
              className={`text-2xl sm:text-3xl font-black tracking-tight ${
                unlocked
                  ? `bg-clip-text text-transparent bg-gradient-to-r ${biome.textGradient}`
                  : 'text-gray-500 dark:text-gray-400'
              }`}
            >
              Lvl {lvl}
            </h3>
            <span
              className={`text-xs font-bold px-3 py-1.5 rounded-xl mb-1 ${
                unlocked ? `${biome.bgSoft} ${biome.text}` : 'bg-gray-100 dark:bg-neutral-800/80 text-gray-500 dark:text-gray-400'
              }`}
            >
              {reqXp} XP
            </span>
          </div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-neutral-400">
            {biome.name}
          </span>
        </div>

        <div className="flex flex-col gap-3 w-full max-w-sm">
          {rewards.map((reward) => {
            const equipped = isEquipped(reward);
            const typeLabel = REWARD_TYPE_LABELS[reward.type] || reward.type;
            return (
              <button
                key={reward.id}
                type="button"
                data-reward-card="true"
                onClick={() => onClickReward(reward, unlocked)}
                onMouseEnter={() => onHoverReward(reward)}
                onMouseLeave={onLeaveReward}
                className={`relative flex items-center gap-3.5 sm:gap-4 p-3.5 sm:p-4 rounded-2xl border text-left transition-all duration-300 group overflow-hidden cursor-pointer
                  ${
                    equipped
                      ? `${biome.border} ${biome.bgSoft} ${biome.shadowStrong} ring-1 ring-white/40 scale-[1.02] z-10`
                      : `${biome.borderSoft} bg-white/75 dark:bg-neutral-800/40 backdrop-blur-md ${biome.hoverBgSoft} ${biome.hoverBorder} hover:shadow-xl hover:-translate-y-0.5`
                  }
                  ${!unlocked ? 'opacity-70 grayscale-[40%] hover:grayscale-0 hover:opacity-100' : ''}
                `}
              >
                {!unlocked && (
                  <>
                    <div className="absolute inset-0 bg-white/60 dark:bg-neutral-900/60 backdrop-blur-sm z-20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
                      <div className="bg-white dark:bg-neutral-800 rounded-full p-2 shadow-lg transform scale-90 group-hover:scale-100 transition-transform">
                        <Lock className="w-5 h-5 text-gray-600 dark:text-neutral-300" />
                      </div>
                    </div>
                    <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 dark:via-white/10 to-transparent skew-x-[-20deg] group-hover:animate-shimmer z-10 pointer-events-none" />
                  </>
                )}

                <div
                  className={`relative shrink-0 w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 z-10
                  ${
                    equipped
                      ? `bg-gradient-to-br ${biome.gradient} text-white shadow-lg ${biome.shadow} scale-105`
                      : `${biome.bgSoft} ${biome.text} group-hover:bg-gradient-to-br ${biome.groupHoverGradient} group-hover:text-white group-hover:shadow-lg group-hover:scale-105`
                  }`}
                >
                  {unlocked ? (
                    <>
                      <RewardPreview reward={reward} className="w-6 h-6" />
                      {equipped && (
                        <div className="absolute -top-1.5 -right-1.5 bg-white dark:bg-neutral-800 rounded-full shadow-md">
                          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                        </div>
                      )}
                    </>
                  ) : (
                    <Lock className="w-5 h-5 opacity-60" />
                  )}
                </div>

                <div className="relative z-10 flex-1 min-w-0">
                  <div className="font-bold text-sm text-gray-900 dark:text-white mb-0.5 truncate">
                    {reward.name}
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-300 leading-snug line-clamp-2">
                    {reward.description}
                  </div>
                </div>

                <div
                  className={`relative z-10 shrink-0 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-lg transition-colors ${
                    equipped
                      ? 'bg-gray-900/10 text-gray-900 dark:bg-white/20 dark:text-white'
                      : `${biome.bgSoft} ${biome.text}`
                  }`}
                >
                  {typeLabel}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
});
