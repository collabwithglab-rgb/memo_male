export type RewardType = 'color' | 'shape' | 'icon' | 'effect';

export interface Reward {
  id: string;
  type: RewardType;
  requiredLevel: number;
  name: string;
  value: string; // The CSS class, icon name, or specific identifier
  description: string;
}

export const REWARDS: Reward[] = [
  // COLORS
  { id: 'col_amber', type: 'color', requiredLevel: 1, name: 'Ambra Novizio', value: 'amber', description: 'Colore di base.' },
  { id: 'col_emerald', type: 'color', requiredLevel: 5, name: 'Smeraldo Apprendista', value: 'emerald', description: 'Un verde brillante.' },
  { id: 'col_blue', type: 'color', requiredLevel: 10, name: 'Blu Studioso', value: 'blue', description: 'Il colore della concentrazione.' },
  { id: 'col_rose', type: 'color', requiredLevel: 15, name: 'Quarzo Rosa', value: 'rose', description: 'Misterioso ed elegante.' },
  { id: 'col_purple', type: 'color', requiredLevel: 25, name: 'Viola Reale', value: 'purple', description: 'Colore nobile per le menti superiori.' },
  { id: 'col_slate', type: 'color', requiredLevel: 40, name: 'Ossidiana', value: 'slate', description: "Oscuro come l'ignoto, puro come la notte." },
  { id: 'col_cosmic', type: 'color', requiredLevel: 50, name: 'Gradiente Cosmico', value: 'cosmic', description: 'Un vortice di energia cosmica.' },
  { id: 'col_ruby', type: 'color', requiredLevel: 75, name: 'Rubino Sangue', value: 'ruby', description: 'Intenso, passionale e inarrestabile.' },
  { id: 'col_gold', type: 'color', requiredLevel: 90, name: 'Oro Divino', value: 'gold', description: 'Riservato alle leggende.' },

  // SHAPES
  { id: 'shp_pill', type: 'shape', requiredLevel: 1, name: 'Pillola Classica', value: 'pill', description: 'Forma arrotondata classica.' },
  { id: 'shp_square', type: 'shape', requiredLevel: 8, name: 'Pergamena Squadrata', value: 'square', description: 'Forma più severa e accademica.' },
  { id: 'shp_diamond', type: 'shape', requiredLevel: 20, name: 'Diamante Tagliente', value: 'diamond', description: 'Rigoroso ed equilibrato.' },
  { id: 'shp_shield', type: 'shape', requiredLevel: 30, name: 'Scudo del Sapere', value: 'shield', description: 'Uno scudo per difendere i tuoi appunti.' },
  { id: 'shp_leaf', type: 'shape', requiredLevel: 45, name: 'Goccia della Natura', value: 'leaf', description: 'Sagoma asimmetrica e organica.' },
  { id: 'shp_hexagon', type: 'shape', requiredLevel: 60, name: 'Esagono Magico', value: 'hexagon', description: 'Geometria sacra.' },
  { id: 'shp_star', type: 'shape', requiredLevel: 85, name: 'Stella Radiosa', value: 'star_shape', description: 'Per chi brilla di luce propria.' },

  // ICONS
  { id: 'ico_gamepad', type: 'icon', requiredLevel: 1, name: 'Gamepad', value: 'Gamepad2', description: 'Pronto a giocare?' },
  { id: 'ico_eye', type: 'icon', requiredLevel: 3, name: 'Occhio Indagatore', value: 'Eye', description: 'Sempre attento ai dettagli.' },
  { id: 'ico_zap', type: 'icon', requiredLevel: 7, name: 'Fulmine', value: 'Zap', description: 'Velocità di pensiero.' },
  { id: 'ico_brain', type: 'icon', requiredLevel: 12, name: 'Cervello', value: 'Brain', description: 'Sviluppo neurale in corso.' },
  { id: 'ico_sword', type: 'icon', requiredLevel: 18, name: 'Spada', value: 'Sword', description: 'Tagliente come la tua memoria.' },
  { id: 'ico_rocket', type: 'icon', requiredLevel: 28, name: 'Razzo', value: 'Rocket', description: "Verso l'infinito e oltre." },
  { id: 'ico_star', type: 'icon', requiredLevel: 35, name: 'Stella', value: 'Star', description: 'Una mente brillante.' },
  { id: 'ico_gem', type: 'icon', requiredLevel: 55, name: 'Gemma', value: 'Gem', description: 'Pura, incorruttibile, preziosa.' },
  { id: 'ico_flame', type: 'icon', requiredLevel: 65, name: 'Fiamma', value: 'Flame', description: 'Brucia di passione per lo studio.' },
  { id: 'ico_crown', type: 'icon', requiredLevel: 80, name: 'Corona', value: 'Crown', description: 'Il re della conoscenza.' },
  { id: 'ico_wand', type: 'icon', requiredLevel: 95, name: 'Bacchetta Magica', value: 'Wand', description: "Piena padronanza dell'arte dello studio." },

  // EFFECTS
  { id: 'eff_none', type: 'effect', requiredLevel: 1, name: 'Nessuno', value: 'none', description: 'Semplice e pulito.' },
  { id: 'eff_glow', type: 'effect', requiredLevel: 22, name: 'Aura Leggera', value: 'glow', description: 'Un leggero alone luminoso.' },
  { id: 'eff_float', type: 'effect', requiredLevel: 38, name: 'Levitazione', value: 'float', description: 'Il badge fluttua delicatamente.' },
  { id: 'eff_pulse', type: 'effect', requiredLevel: 48, name: 'Pulsazione Magica', value: 'pulse', description: 'Il badge respira con te.' },
  { id: 'eff_beam', type: 'effect', requiredLevel: 70, name: 'Raggio Cosmico', value: 'beam', description: 'Un bordo di energia in movimento.' },
  { id: 'eff_divine', type: 'effect', requiredLevel: 100, name: 'Aura Divina', value: 'divine', description: 'Luce accecante e scintille infinite.' },
];

export const REWARDS_BY_ID: ReadonlyMap<string, Reward> = new Map(
  REWARDS.map(r => [r.id, r])
);

export function getRewardById(rewardId: string): Reward | undefined {
  return REWARDS_BY_ID.get(rewardId);
}

export function getUnlockedRewards(currentLevel: number): Reward[] {
  const safeLevel = Number.isFinite(currentLevel) && currentLevel > 0 ? Math.floor(currentLevel) : 1;
  return REWARDS.filter(r => r.requiredLevel <= safeLevel);
}

export function isRewardUnlocked(rewardId: string, currentLevel: number): boolean {
  const safeLevel = Number.isFinite(currentLevel) && currentLevel > 0 ? Math.floor(currentLevel) : 1;
  const reward = getRewardById(rewardId);
  if (!reward) return false;
  return reward.requiredLevel <= safeLevel;
}

