export interface CategoryStyle {
  dot: string
  tileBg: string
  tileBorder: string
  tileHover: string
  badgeBg: string
  badgeText: string
  selectedTile: string
  selectedCodeBg: string
  selectedQtyBg: string
  pillActiveBg: string
}

const STYLES: Record<string, CategoryStyle> = {
  BA: {
    /* 莫蘭迪灰綠 */
    dot: 'bg-[#637B70]',
    tileBg: 'bg-[#EEF3F0]',
    tileBorder: 'border-[#D5E0D9]',
    tileHover: 'hover:bg-[#E4ECE7] hover:border-[#9EB3A7]',
    badgeBg: 'bg-[#DCE6E0]',
    badgeText: 'text-[#394E45]',
    selectedTile: 'bg-[#52685E] text-white border-[#44574E] shadow-xs',
    selectedCodeBg: 'bg-white/20 text-white',
    selectedQtyBg: 'bg-white text-[#394E45]',
    pillActiveBg: 'bg-[#52685E] text-white border-[#52685E]',
  },
  BB: {
    /* 莫蘭迪霧藍 */
    dot: 'bg-[#647B90]',
    tileBg: 'bg-[#EEF2F6]',
    tileBorder: 'border-[#D3DDE6]',
    tileHover: 'hover:bg-[#E4EBF2] hover:border-[#9AB0C4]',
    badgeBg: 'bg-[#DCE5EE]',
    badgeText: 'text-[#3A4D5F]',
    selectedTile: 'bg-[#556B7F] text-white border-[#475A6B] shadow-xs',
    selectedCodeBg: 'bg-white/20 text-white',
    selectedQtyBg: 'bg-white text-[#3A4D5F]',
    pillActiveBg: 'bg-[#556B7F] text-white border-[#556B7F]',
  },
  BC: {
    /* 莫蘭迪奶茶杏 */
    dot: 'bg-[#99846B]',
    tileBg: 'bg-[#F5F1E9]',
    tileBorder: 'border-[#E2D9C9]',
    tileHover: 'hover:bg-[#EDE6DA] hover:border-[#C2B39B]',
    badgeBg: 'bg-[#E9E0D1]',
    badgeText: 'text-[#5C4E3D]',
    selectedTile: 'bg-[#86725B] text-white border-[#72604C] shadow-xs',
    selectedCodeBg: 'bg-white/20 text-white',
    selectedQtyBg: 'bg-white text-[#5C4E3D]',
    pillActiveBg: 'bg-[#86725B] text-white border-[#86725B]',
  },
  CA: {
    /* 莫蘭迪藕紫 */
    dot: 'bg-[#7A6A85]',
    tileBg: 'bg-[#F2EFF5]',
    tileBorder: 'border-[#DDD5E4]',
    tileHover: 'hover:bg-[#E9E3EE] hover:border-[#B2A4BF]',
    badgeBg: 'bg-[#E4DCEB]',
    badgeText: 'text-[#4D3F59]',
    selectedTile: 'bg-[#6B5B75] text-white border-[#5A4C63] shadow-xs',
    selectedCodeBg: 'bg-white/20 text-white',
    selectedQtyBg: 'bg-white text-[#4D3F59]',
    pillActiveBg: 'bg-[#6B5B75] text-white border-[#6B5B75]',
  },
}

const CUSTOM_STYLE: CategoryStyle = {
  /* 莫蘭迪枯玫 */
  dot: 'bg-[#966E6B]',
  tileBg: 'bg-[#F5EFEF]',
  tileBorder: 'border-[#E2D3D2]',
  tileHover: 'hover:bg-[#EDE3E2] hover:border-[#C2A4A2]',
  badgeBg: 'bg-[#E9DAD9]',
  badgeText: 'text-[#614543]',
  selectedTile: 'bg-[#85625E] text-white border-[#70524F] shadow-xs',
  selectedCodeBg: 'bg-white/20 text-white',
  selectedQtyBg: 'bg-white text-[#614543]',
  pillActiveBg: 'bg-[#85625E] text-white border-[#85625E]',
}

export function getCategoryStyle(categoryId: string): CategoryStyle {
  return STYLES[categoryId] || CUSTOM_STYLE
}
