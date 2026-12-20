import React from 'react';
import {
  BookOpen, Briefcase, Globe, Folder, GraduationCap, Laptop,
  Code, PenTool, Lightbulb, Music, Gamepad2, Heart
} from 'lucide-react';

export const ICON_MAP: Record<string, React.ElementType> = {
  BookOpen, Briefcase, Globe, Folder, GraduationCap, Laptop,
  Code, PenTool, Lightbulb, Music, Gamepad2, Heart,
};

export interface CategoryColorTheme {
  id: string;
  bg: string;
  bg_soft: string;
  text: string;
  ring: string;
}

export const CATEGORY_COLORS: CategoryColorTheme[] = [
  {
    id: 'rose',
    bg: 'bg-rose-500',
    bg_soft: 'bg-rose-100 dark:bg-rose-950/40',
    text: 'text-rose-700 dark:text-rose-300',
    ring: 'ring-rose-500',
  },
  {
    id: 'emerald',
    bg: 'bg-emerald-500',
    bg_soft: 'bg-emerald-100 dark:bg-emerald-950/40',
    text: 'text-emerald-700 dark:text-emerald-300',
    ring: 'ring-emerald-500',
  },
  {
    id: 'blue',
    bg: 'bg-blue-500',
    bg_soft: 'bg-blue-100 dark:bg-blue-950/40',
    text: 'text-blue-700 dark:text-blue-300',
    ring: 'ring-blue-500',
  },
  {
    id: 'amber',
    bg: 'bg-amber-500',
    bg_soft: 'bg-amber-100 dark:bg-amber-950/40',
    text: 'text-amber-800 dark:text-amber-300',
    ring: 'ring-amber-500',
  },
  {
    id: 'purple',
    bg: 'bg-purple-500',
    bg_soft: 'bg-purple-100 dark:bg-purple-950/40',
    text: 'text-purple-700 dark:text-purple-300',
    ring: 'ring-purple-500',
  },
  {
    id: 'neutral',
    bg: 'bg-neutral-500',
    bg_soft: 'bg-neutral-100 dark:bg-neutral-800/60',
    text: 'text-neutral-700 dark:text-neutral-300',
    ring: 'ring-neutral-500',
  },
];

/**
 * Risolve in modo sicuro il tema cromatico di una categoria,
 * proteggendo da tipi non-stringa e gestendo alias (es. 'ZINC' -> 'neutral').
 */
export function getCategoryTheme(colorId?: unknown): CategoryColorTheme {
  if (typeof colorId !== 'string' || !colorId.trim()) return CATEGORY_COLORS[5];
  const lower = colorId.trim().toLowerCase();
  const normalized = lower === 'zinc' ? 'neutral' : lower;
  return CATEGORY_COLORS.find((c) => c.id === normalized) || CATEGORY_COLORS[5];
}
