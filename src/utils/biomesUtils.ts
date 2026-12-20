export interface Biome {
  name: string;
  gradient: string;
  groupHoverGradient: string;
  textGradient: string;
  border: string;
  borderSoft: string;
  hoverBorder: string;
  text: string;
  shadow: string;
  shadowStrong: string;
  dropShadow: string;
  bgSoft: string;
  hoverBgSoft: string;
  accentVar: string;
  accentRgb: string;
  lineStyle: string;
}

export const getBiome = (lvl: number): Biome => {
  const safeLvl = Number.isFinite(lvl) && lvl > 0 ? Math.floor(lvl) : 1;

  if (safeLvl <= 5) return {
    name: 'Le Radici',
    gradient: 'from-emerald-600 to-teal-500',
    groupHoverGradient: 'group-hover:from-emerald-600 group-hover:to-teal-500',
    textGradient: 'from-emerald-700 to-teal-700 dark:from-emerald-400 dark:to-teal-300',
    border: 'border-emerald-600 dark:border-emerald-500',
    borderSoft: 'border-emerald-500/40',
    hoverBorder: 'hover:border-emerald-600 dark:hover:border-emerald-500',
    text: 'text-emerald-800 dark:text-emerald-300',
    shadow: 'shadow-[0_0_20px_rgba(16,185,129,0.4)]',
    shadowStrong: 'shadow-[0_0_32px_rgba(16,185,129,0.6)]',
    dropShadow: 'drop-shadow-[0_0_10px_rgba(16,185,129,0.4)]',
    bgSoft: 'bg-emerald-500/10',
    hoverBgSoft: 'hover:bg-emerald-500/10',
    accentVar: '16, 185, 129',
    accentRgb: 'rgb(16, 185, 129)',
    lineStyle: 'border-solid',
  };
  if (safeLvl <= 10) return {
    name: 'Il Sottobosco',
    gradient: 'from-teal-600 to-cyan-500',
    groupHoverGradient: 'group-hover:from-teal-600 group-hover:to-cyan-500',
    textGradient: 'from-teal-700 to-cyan-700 dark:from-teal-400 dark:to-cyan-300',
    border: 'border-teal-600 dark:border-teal-500',
    borderSoft: 'border-teal-500/40',
    hoverBorder: 'hover:border-teal-600 dark:hover:border-teal-500',
    text: 'text-teal-800 dark:text-teal-300',
    shadow: 'shadow-[0_0_20px_rgba(20,184,166,0.4)]',
    shadowStrong: 'shadow-[0_0_32px_rgba(20,184,166,0.6)]',
    dropShadow: 'drop-shadow-[0_0_10px_rgba(20,184,166,0.4)]',
    bgSoft: 'bg-teal-500/10',
    hoverBgSoft: 'hover:bg-teal-500/10',
    accentVar: '20, 184, 166',
    accentRgb: 'rgb(20, 184, 166)',
    lineStyle: 'border-dashed',
  };
  if (safeLvl <= 15) return {
    name: 'Le Acque Scure',
    gradient: 'from-blue-600 to-indigo-500',
    groupHoverGradient: 'group-hover:from-blue-600 group-hover:to-indigo-500',
    textGradient: 'from-blue-700 to-indigo-700 dark:from-blue-400 dark:to-indigo-300',
    border: 'border-blue-600 dark:border-blue-500',
    borderSoft: 'border-blue-500/40',
    hoverBorder: 'hover:border-blue-600 dark:hover:border-blue-500',
    text: 'text-blue-800 dark:text-blue-300',
    shadow: 'shadow-[0_0_20px_rgba(59,130,246,0.4)]',
    shadowStrong: 'shadow-[0_0_32px_rgba(59,130,246,0.6)]',
    dropShadow: 'drop-shadow-[0_0_10px_rgba(59,130,246,0.4)]',
    bgSoft: 'bg-blue-500/10',
    hoverBgSoft: 'hover:bg-blue-500/10',
    accentVar: '59, 130, 246',
    accentRgb: 'rgb(59, 130, 246)',
    lineStyle: 'border-solid',
  };
  if (safeLvl <= 20) return {
    name: 'Gli Abissi',
    gradient: 'from-indigo-600 to-violet-500',
    groupHoverGradient: 'group-hover:from-indigo-600 group-hover:to-violet-500',
    textGradient: 'from-indigo-700 to-violet-700 dark:from-indigo-400 dark:to-violet-300',
    border: 'border-indigo-600 dark:border-indigo-500',
    borderSoft: 'border-indigo-500/40',
    hoverBorder: 'hover:border-indigo-600 dark:hover:border-indigo-500',
    text: 'text-indigo-800 dark:text-indigo-300',
    shadow: 'shadow-[0_0_20px_rgba(99,102,241,0.4)]',
    shadowStrong: 'shadow-[0_0_32px_rgba(99,102,241,0.6)]',
    dropShadow: 'drop-shadow-[0_0_10px_rgba(99,102,241,0.4)]',
    bgSoft: 'bg-indigo-500/10',
    hoverBgSoft: 'hover:bg-indigo-500/10',
    accentVar: '99, 102, 241',
    accentRgb: 'rgb(99, 102, 241)',
    lineStyle: 'border-dotted',
  };
  if (safeLvl <= 25) return {
    name: "L'Etere",
    gradient: 'from-purple-600 to-fuchsia-500',
    groupHoverGradient: 'group-hover:from-purple-600 group-hover:to-fuchsia-500',
    textGradient: 'from-purple-700 to-fuchsia-700 dark:from-purple-400 dark:to-fuchsia-300',
    border: 'border-purple-600 dark:border-purple-500',
    borderSoft: 'border-purple-500/40',
    hoverBorder: 'hover:border-purple-600 dark:hover:border-purple-500',
    text: 'text-purple-800 dark:text-purple-300',
    shadow: 'shadow-[0_0_20px_rgba(168,85,247,0.4)]',
    shadowStrong: 'shadow-[0_0_32px_rgba(168,85,247,0.6)]',
    dropShadow: 'drop-shadow-[0_0_10px_rgba(168,85,247,0.4)]',
    bgSoft: 'bg-purple-500/10',
    hoverBgSoft: 'hover:bg-purple-500/10',
    accentVar: '168, 85, 247',
    accentRgb: 'rgb(168, 85, 247)',
    lineStyle: 'border-solid',
  };
  if (safeLvl <= 35) return {
    name: 'Nebulosa',
    gradient: 'from-fuchsia-600 to-pink-500',
    groupHoverGradient: 'group-hover:from-fuchsia-600 group-hover:to-pink-500',
    textGradient: 'from-fuchsia-700 to-pink-700 dark:from-fuchsia-400 dark:to-pink-300',
    border: 'border-fuchsia-600 dark:border-fuchsia-500',
    borderSoft: 'border-fuchsia-500/40',
    hoverBorder: 'hover:border-fuchsia-600 dark:hover:border-fuchsia-500',
    text: 'text-fuchsia-800 dark:text-fuchsia-300',
    shadow: 'shadow-[0_0_20px_rgba(217,70,239,0.4)]',
    shadowStrong: 'shadow-[0_0_32px_rgba(217,70,239,0.6)]',
    dropShadow: 'drop-shadow-[0_0_10px_rgba(217,70,239,0.4)]',
    bgSoft: 'bg-fuchsia-500/10',
    hoverBgSoft: 'hover:bg-fuchsia-500/10',
    accentVar: '217, 70, 239',
    accentRgb: 'rgb(217, 70, 239)',
    lineStyle: 'border-dashed',
  };
  if (safeLvl <= 45) return {
    name: 'Forza Vulcanica',
    gradient: 'from-orange-600 to-red-500',
    groupHoverGradient: 'group-hover:from-orange-600 group-hover:to-red-500',
    textGradient: 'from-orange-700 to-red-700 dark:from-orange-400 dark:to-red-300',
    border: 'border-orange-600 dark:border-orange-500',
    borderSoft: 'border-orange-500/40',
    hoverBorder: 'hover:border-orange-600 dark:hover:border-orange-500',
    text: 'text-orange-800 dark:text-orange-300',
    shadow: 'shadow-[0_0_20px_rgba(249,115,22,0.4)]',
    shadowStrong: 'shadow-[0_0_32px_rgba(249,115,22,0.6)]',
    dropShadow: 'drop-shadow-[0_0_10px_rgba(249,115,22,0.4)]',
    bgSoft: 'bg-orange-500/10',
    hoverBgSoft: 'hover:bg-orange-500/10',
    accentVar: '249, 115, 22',
    accentRgb: 'rgb(249, 115, 22)',
    lineStyle: 'border-solid',
  };
  if (safeLvl <= 55) return {
    name: 'Nucleo Stellare',
    gradient: 'from-rose-600 to-pink-600',
    groupHoverGradient: 'group-hover:from-rose-600 group-hover:to-pink-600',
    textGradient: 'from-rose-700 to-pink-700 dark:from-rose-400 dark:to-pink-300',
    border: 'border-rose-600 dark:border-rose-500',
    borderSoft: 'border-rose-500/40',
    hoverBorder: 'hover:border-rose-600 dark:hover:border-rose-500',
    text: 'text-rose-800 dark:text-rose-300',
    shadow: 'shadow-[0_0_20px_rgba(244,63,94,0.4)]',
    shadowStrong: 'shadow-[0_0_32px_rgba(244,63,94,0.6)]',
    dropShadow: 'drop-shadow-[0_0_10px_rgba(244,63,94,0.4)]',
    bgSoft: 'bg-rose-500/10',
    hoverBgSoft: 'hover:bg-rose-500/10',
    accentVar: '244, 63, 94',
    accentRgb: 'rgb(244, 63, 94)',
    lineStyle: 'border-dotted',
  };
  if (safeLvl <= 65) return {
    name: 'Orizzonte Eventi',
    gradient: 'from-slate-800 to-violet-900',
    groupHoverGradient: 'group-hover:from-slate-800 group-hover:to-violet-900',
    textGradient: 'from-slate-800 to-violet-800 dark:from-slate-200 dark:to-violet-300',
    border: 'border-slate-800 dark:border-slate-500',
    borderSoft: 'border-slate-700/40 dark:border-slate-500/40',
    hoverBorder: 'hover:border-slate-800 dark:hover:border-slate-400',
    text: 'text-slate-800 dark:text-slate-200',
    shadow: 'shadow-[0_0_20px_rgba(30,41,59,0.4)]',
    shadowStrong: 'shadow-[0_0_32px_rgba(30,41,59,0.6)]',
    dropShadow: 'drop-shadow-[0_0_10px_rgba(30,41,59,0.4)]',
    bgSoft: 'bg-slate-800/10 dark:bg-slate-700/20',
    hoverBgSoft: 'hover:bg-slate-800/10 dark:hover:bg-slate-700/20',
    accentVar: '30, 41, 59',
    accentRgb: 'rgb(30, 41, 59)',
    lineStyle: 'border-dashed',
  };
  if (safeLvl <= 80) return {
    name: "L'Olimpo",
    gradient: 'from-amber-500 to-yellow-500',
    groupHoverGradient: 'group-hover:from-amber-500 group-hover:to-yellow-500',
    textGradient: 'from-amber-800 to-yellow-700 dark:from-yellow-300 dark:to-amber-300',
    border: 'border-amber-600 dark:border-yellow-400',
    borderSoft: 'border-amber-500/40 dark:border-yellow-400/40',
    hoverBorder: 'hover:border-amber-600 dark:hover:border-yellow-400',
    text: 'text-amber-800 dark:text-yellow-300',
    shadow: 'shadow-[0_0_20px_rgba(245,158,11,0.4)] dark:shadow-[0_0_20px_rgba(250,204,21,0.4)]',
    shadowStrong: 'shadow-[0_0_32px_rgba(245,158,11,0.6)] dark:shadow-[0_0_32px_rgba(250,204,21,0.6)]',
    dropShadow: 'drop-shadow-[0_0_10px_rgba(245,158,11,0.4)]',
    bgSoft: 'bg-amber-500/10 dark:bg-yellow-400/10',
    hoverBgSoft: 'hover:bg-amber-500/10 dark:hover:bg-yellow-400/10',
    accentVar: '245, 158, 11',
    accentRgb: 'rgb(245, 158, 11)',
    lineStyle: 'border-solid',
  };
  return {
    name: 'Ascensione Divina',
    gradient: 'from-amber-400 via-yellow-300 to-amber-500 dark:from-yellow-200 dark:via-amber-100 dark:to-yellow-300',
    groupHoverGradient: 'group-hover:from-amber-400 group-hover:via-yellow-300 group-hover:to-amber-500',
    textGradient: 'from-amber-800 to-yellow-700 dark:from-yellow-200 dark:to-white',
    border: 'border-amber-600 dark:border-yellow-200',
    borderSoft: 'border-amber-500/40 dark:border-yellow-200/40',
    hoverBorder: 'hover:border-amber-600 dark:hover:border-yellow-200',
    text: 'text-amber-900 dark:text-yellow-200',
    shadow: 'shadow-[0_0_24px_rgba(245,158,11,0.45)] dark:shadow-[0_0_24px_rgba(254,240,138,0.6)]',
    shadowStrong: 'shadow-[0_0_40px_rgba(245,158,11,0.65)] dark:shadow-[0_0_40px_rgba(254,240,138,0.85)]',
    dropShadow: 'drop-shadow-[0_0_12px_rgba(245,158,11,0.5)]',
    bgSoft: 'bg-amber-500/10 dark:bg-yellow-200/20',
    hoverBgSoft: 'hover:bg-amber-500/10 dark:hover:bg-yellow-200/20',
    accentVar: '245, 158, 11',
    accentRgb: 'rgb(245, 158, 11)',
    lineStyle: 'border-dashed',
  };
};
