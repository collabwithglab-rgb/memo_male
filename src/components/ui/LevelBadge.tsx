'use client';

import React, { memo } from 'react';
import { Gamepad2, Zap, Sword, Star, Flame, Crown, Eye, Brain, Rocket, Gem, Wand, type LucideIcon } from 'lucide-react';
import { useSettingsStore, type BadgeConfig } from '@/store/settingsStore';
import { getLevelFromXp, getLevelTitle } from '@/utils/xpUtils';
import { getRewardById } from '@/utils/rewardsUtils';
import { motion } from 'framer-motion';

const ICON_MAP: Record<string, LucideIcon> = {
  Gamepad2, Zap, Sword, Star, Flame, Crown, Eye, Brain, Rocket, Gem, Wand,
};

// Colors mapping (tutti WCAG AA >= 4.5:1)
const COLOR_CLASSES: Record<string, string> = {
  amber: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-900/50',
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-900/50',
  blue: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-900/50',
  purple: 'bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-900/50',
  rose: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-900/50',
  slate: 'bg-slate-800 text-slate-100 border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700',
  ruby: 'bg-red-900 text-red-100 border-red-700 dark:bg-red-950 dark:text-red-200 dark:border-red-800',
  cosmic: 'bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white border-transparent shadow-lg shadow-purple-500/30',
  gold: 'bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500 text-amber-950 border-amber-500/40 shadow-xl shadow-yellow-500/30',
};

// Shapes mapping
const SHAPE_CLASSES: Record<string, string> = {
  pill: 'rounded-full px-4 py-1.5',
  square: 'rounded-md px-4 py-1.5',
  diamond: 'rounded-none px-5 py-1.5 border-l-[6px] border-r-[6px]',
  shield: 'rounded-t-sm rounded-b-2xl px-5 py-2',
  leaf: 'rounded-tl-full rounded-br-full rounded-tr-md rounded-bl-md px-5 py-1.5',
  hexagon: 'rounded-[20px] px-5 py-1.5',
  star_shape: 'rounded-3xl px-5 py-1.5 outline-dashed outline-2 outline-offset-2',
};

export interface LevelBadgeProps {
  overrideConfig?: BadgeConfig;
  className?: string;
  /** Impostare a true quando il badge è annidato dentro un <button> per evitare role="status" annidati */
  asDecorative?: boolean;
}

export const LevelBadge = memo(function LevelBadge({ overrideConfig, className, asDecorative = false }: LevelBadgeProps) {
  const globalXp = useSettingsStore((s) => s.globalXp);
  const badgeConfig = useSettingsStore((s) => s.badgeConfig);
  const level = getLevelFromXp(globalXp);
  const title = getLevelTitle(level);

  const configToUse = overrideConfig || badgeConfig || {
    color: 'col_amber',
    shape: 'shp_pill',
    icon: 'ico_gamepad',
    effect: 'eff_none',
  };

  const colorReward = getRewardById(configToUse.color)?.value || 'amber';
  const shapeReward = getRewardById(configToUse.shape)?.value || 'pill';
  const iconReward = getRewardById(configToUse.icon)?.value || 'Gamepad2';
  const effectReward = getRewardById(configToUse.effect)?.value || 'none';

  const IconComp = ICON_MAP[iconReward] || Gamepad2;

  let animationProps = {};
  if (effectReward === 'pulse') {
    animationProps = {
      animate: { scale: [1, 1.05, 1] },
      transition: { repeat: Infinity, duration: 2, ease: 'easeInOut' },
    };
  } else if (effectReward === 'glow') {
    animationProps = {
      animate: { filter: ['drop-shadow(0px 0px 0px rgba(0,0,0,0))', 'drop-shadow(0px 0px 10px currentColor)', 'drop-shadow(0px 0px 0px rgba(0,0,0,0))'] },
      transition: { repeat: Infinity, duration: 2, ease: 'easeInOut' },
    };
  } else if (effectReward === 'float') {
    animationProps = {
      animate: { y: [0, -4, 0] },
      transition: { repeat: Infinity, duration: 3, ease: 'easeInOut' },
    };
  }

  const baseClass = `relative inline-flex items-center justify-center gap-2 font-bold text-sm shadow-sm border ${COLOR_CLASSES[colorReward] || COLOR_CLASSES.amber} ${SHAPE_CLASSES[shapeReward] || SHAPE_CLASSES.pill} overflow-hidden max-w-full ${className || ''}`;

  return (
    <motion.div
      className={baseClass}
      role={asDecorative ? undefined : 'status'}
      aria-label={asDecorative ? undefined : `Livello ${level}: ${title}`}
      {...animationProps}
    >
      {effectReward === 'beam' && (
        <motion.div
          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent"
          animate={{ x: ['-100%', '200%'] }}
          transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
        />
      )}
      {effectReward === 'divine' && (
        <div
          className="absolute inset-0 opacity-40 mix-blend-overlay animate-pulse pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(circle at 50% 50%, white 1px, transparent 1px), radial-gradient(circle at 20% 80%, white 1px, transparent 1px), radial-gradient(circle at 80% 20%, white 1.5px, transparent 1.5px)',
            backgroundSize: '12px 12px, 16px 16px, 20px 20px',
          }}
        />
      )}

      <IconComp className="w-4 h-4 relative z-10 shrink-0" aria-hidden="true" />
      <span className="relative z-10 truncate">Lvl {level}: {title}</span>
    </motion.div>
  );
});
