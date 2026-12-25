export interface CategoryStyle {
  dot: string
  badgeBg: string
  badgeText: string
  selectedBg: string
  selectedBorder: string
  selectedCodeBg: string
  hoverBorder: string
  accentBar: string
  pillActiveBg: string
}

const STYLES: Record<string, CategoryStyle> = {
  BA: {
    dot: 'bg-teal-500',
    badgeBg: 'bg-teal-50',
    badgeText: 'text-teal-800',
    selectedBg: 'bg-teal-50/95',
    selectedBorder: 'border-teal-500',
    selectedCodeBg: 'bg-teal-600 text-white',
    hoverBorder: 'hover:border-teal-400',
    accentBar: 'bg-teal-500',
    pillActiveBg: 'bg-teal-600 text-white border-teal-600',
  },
  BB: {
    dot: 'bg-sky-500',
    badgeBg: 'bg-sky-50',
    badgeText: 'text-sky-800',
    selectedBg: 'bg-sky-50/95',
    selectedBorder: 'border-sky-500',
    selectedCodeBg: 'bg-sky-600 text-white',
    hoverBorder: 'hover:border-sky-400',
    accentBar: 'bg-sky-500',
    pillActiveBg: 'bg-sky-600 text-white border-sky-600',
  },
  BC: {
    dot: 'bg-amber-500',
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-800',
    selectedBg: 'bg-amber-50/95',
    selectedBorder: 'border-amber-500',
    selectedCodeBg: 'bg-amber-600 text-white',
    hoverBorder: 'hover:border-amber-400',
    accentBar: 'bg-amber-500',
    pillActiveBg: 'bg-amber-600 text-white border-amber-600',
  },
  CA: {
    dot: 'bg-indigo-500',
    badgeBg: 'bg-indigo-50',
    badgeText: 'text-indigo-800',
    selectedBg: 'bg-indigo-50/95',
    selectedBorder: 'border-indigo-500',
    selectedCodeBg: 'bg-indigo-600 text-white',
    hoverBorder: 'hover:border-indigo-400',
    accentBar: 'bg-indigo-500',
    pillActiveBg: 'bg-indigo-600 text-white border-indigo-600',
  },
}

const CUSTOM_STYLE: CategoryStyle = {
  dot: 'bg-rose-500',
  badgeBg: 'bg-rose-50',
  badgeText: 'text-rose-800',
  selectedBg: 'bg-rose-50/95',
  selectedBorder: 'border-rose-500',
  selectedCodeBg: 'bg-rose-600 text-white',
  hoverBorder: 'hover:border-rose-400',
  accentBar: 'bg-rose-500',
  pillActiveBg: 'bg-rose-600 text-white border-rose-600',
}

export function getCategoryStyle(categoryId: string): CategoryStyle {
  return STYLES[categoryId] || CUSTOM_STYLE
}
