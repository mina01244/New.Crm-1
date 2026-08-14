export type TemplateColorKey = 'cyan' | 'purple' | 'blue' | 'rose' | 'emerald' | 'amber';

export interface TemplateColorDef {
  key: TemplateColorKey;
  name: string;
  nameAr: string;
  hex: string;
  borderClass: string;
  bgLightClass: string;
  dotClass: string;
  textClass: string;
  badgeClass: string;
  ringClass: string;
  activeRing: string;
}

export const TEMPLATE_COLORS: Record<TemplateColorKey, TemplateColorDef> = {
  cyan: {
    key: 'cyan',
    name: 'Cyan',
    nameAr: 'سماوي ملكي',
    hex: '#06b6d4',
    borderClass: 'border-cyan-400',
    bgLightClass: 'bg-cyan-50/40',
    dotClass: 'bg-cyan-500',
    textClass: 'text-cyan-700',
    badgeClass: 'bg-cyan-100 text-cyan-800 border-cyan-300',
    ringClass: 'ring-cyan-400/40',
    activeRing: 'ring-cyan-500',
  },
  purple: {
    key: 'purple',
    name: 'Purple',
    nameAr: 'بنفسجي ملكي',
    hex: '#a855f7',
    borderClass: 'border-purple-400',
    bgLightClass: 'bg-purple-50/40',
    dotClass: 'bg-purple-500',
    textClass: 'text-purple-700',
    badgeClass: 'bg-purple-100 text-purple-800 border-purple-300',
    ringClass: 'ring-purple-400/40',
    activeRing: 'ring-purple-500',
  },
  blue: {
    key: 'blue',
    name: 'Blue',
    nameAr: 'أزرق ملكي',
    hex: '#3b82f6',
    borderClass: 'border-blue-400',
    bgLightClass: 'bg-blue-50/40',
    dotClass: 'bg-blue-500',
    textClass: 'text-blue-700',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-300',
    ringClass: 'ring-blue-400/40',
    activeRing: 'ring-blue-500',
  },
  rose: {
    key: 'rose',
    name: 'Rose',
    nameAr: 'وردي ملكي',
    hex: '#f43f5e',
    borderClass: 'border-rose-400',
    bgLightClass: 'bg-rose-50/40',
    dotClass: 'bg-rose-500',
    textClass: 'text-rose-700',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
    ringClass: 'ring-rose-400/40',
    activeRing: 'ring-rose-500',
  },
  emerald: {
    key: 'emerald',
    name: 'Emerald',
    nameAr: 'زمردي ملكي',
    hex: '#10b981',
    borderClass: 'border-emerald-400',
    bgLightClass: 'bg-emerald-50/40',
    dotClass: 'bg-emerald-500',
    textClass: 'text-emerald-700',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    ringClass: 'ring-emerald-400/40',
    activeRing: 'ring-emerald-500',
  },
  amber: {
    key: 'amber',
    name: 'Amber',
    nameAr: 'ذهبي ملكي',
    hex: '#f59e0b',
    borderClass: 'border-amber-400',
    bgLightClass: 'bg-amber-50/40',
    dotClass: 'bg-amber-500',
    textClass: 'text-amber-700',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
    ringClass: 'ring-amber-400/40',
    activeRing: 'ring-amber-500',
  },
};

export const COLOR_LIST: TemplateColorDef[] = Object.values(TEMPLATE_COLORS);

export function getTemplateColor(colorKey?: string): TemplateColorDef {
  if (colorKey && colorKey in TEMPLATE_COLORS) {
    return TEMPLATE_COLORS[colorKey as TemplateColorKey];
  }
  return TEMPLATE_COLORS.cyan;
}
