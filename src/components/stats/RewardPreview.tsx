'use client';

import React, { memo } from 'react';
import {
  Gamepad2,
  Zap,
  Sword,
  Star,
  Flame,
  Crown,
  Eye,
  Brain,
  Rocket,
  Gem,
  Wand,
  type LucideIcon,
} from 'lucide-react';
import { type Reward } from '@/utils/rewardsUtils';

const ICON_COMPONENTS: Record<string, LucideIcon> = {
  Gamepad2,
  Zap,
  Sword,
  Star,
  Flame,
  Crown,
  Eye,
  Brain,
  Rocket,
  Gem,
  Wand,
};

const COLOR_CLASSES: Record<string, string> = {
  amber: 'bg-amber-400',
  emerald: 'bg-emerald-400',
  blue: 'bg-blue-400',
  purple: 'bg-purple-400',
  rose: 'bg-rose-400',
  cosmic: 'bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500',
  gold: 'bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600',
  slate: 'bg-slate-700',
  ruby: 'bg-red-800',
};

const SHAPE_CLASSES: Record<string, string> = {
  pill: 'rounded-[10px]',
  square: 'rounded-sm',
  shield: 'rounded-t-[4px] rounded-b-[12px]',
  hexagon: 'rounded-[8px]',
  leaf: 'rounded-tl-[10px] rounded-br-[10px] rounded-tr-[2px] rounded-bl-[2px]',
  star_shape: 'rounded-full outline-dashed outline-1 outline-offset-1',
};

export const RewardPreview = memo(function RewardPreview({
  reward,
  className,
}: {
  reward: Reward;
  className?: string;
}) {
  const cn = className || 'w-6 h-6';

  if (reward.type === 'icon') {
    const Icon = ICON_COMPONENTS[reward.value] || Star;
    return <Icon className={cn} aria-hidden="true" />;
  }

  if (reward.type === 'color') {
    return (
      <div
        className={`rounded-full shadow-inner ${COLOR_CLASSES[reward.value] || 'bg-gray-400'} ${cn}`}
        aria-hidden="true"
      />
    );
  }

  if (reward.type === 'shape') {
    // Distingui nettamente la forma Diamante da Quadrato
    if (reward.value === 'diamond') {
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={cn} aria-hidden="true">
          <polygon points="12 2 22 12 12 22 2 12" />
        </svg>
      );
    }
    if (reward.value === 'hexagon') {
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={cn} aria-hidden="true">
          <polygon points="12 2 21 7 21 17 12 22 3 17 3 7" />
        </svg>
      );
    }
    return (
      <div
        className={`border-2 border-current ${SHAPE_CLASSES[reward.value] || 'rounded-full'} ${cn}`}
        aria-hidden="true"
      />
    );
  }

  if (reward.type === 'effect') {
    return (
      <Star
        aria-hidden="true"
        className={`${cn} ${
          reward.value === 'glow'
            ? 'drop-shadow-[0_0_8px_currentColor]'
            : reward.value === 'pulse'
            ? 'animate-pulse'
            : reward.value === 'float'
            ? 'animate-bounce'
            : reward.value === 'beam'
            ? 'drop-shadow-[0_0_12px_currentColor] animate-pulse'
            : reward.value === 'divine'
            ? 'drop-shadow-[0_0_16px_currentColor] animate-pulse'
            : ''
        }`}
      />
    );
  }

  return <Star className={cn} aria-hidden="true" />;
});
