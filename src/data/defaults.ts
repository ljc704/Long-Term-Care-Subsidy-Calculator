import type { Category, CmsLevel, FontSizeId, IdentityType, ServiceItem, ThemeId } from '@/types'

export const CMS_LEVELS: Record<CmsLevel, number> = {
  '2': 10020,
  '3': 15480,
  '4': 18580,
  '5': 24100,
  '6': 28070,
  '7': 32090,
  '8': 36180,
}

export const CMS_ORDER: CmsLevel[] = ['2', '3', '4', '5', '6', '7', '8']

export const CMS_LABELS: Record<CmsLevel, string> = {
  '2': '第 2 級 ($10,020)',
  '3': '第 3 級 ($15,480)',
  '4': '第 4 級 ($18,580)',
  '5': '第 5 級 ($24,100)',
  '6': '第 6 級 ($28,070)',
  '7': '第 7 級 ($32,090)',
  '8': '第 8 級 ($36,180)',
}

export const IDENTITIES: Record<IdentityType, { label: string; rate: number; badge: string }> = {
  NORMAL: { label: '一般戶', rate: 0.16, badge: '16%' },
  MID_LOW: { label: '中低收入', rate: 0.05, badge: '5%' },
  LOW: { label: '低收入戶', rate: 0.0, badge: '0%' },
}

export const FOREIGN_WORKER_RATE = 0.3

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'BA', label: 'BA 居家服務', isDefault: true },
  { id: 'BB', label: 'BB 日間照顧', isDefault: true },
  { id: 'BC', label: 'BC 家庭托顧', isDefault: true },
  { id: 'CA', label: 'CA~CD 專業服務', isDefault: true },
]

export const DAYCARE_LEVELS: Record<CmsLevel, { full: number; half: number }> = {
  '2': { full: 675, half: 340 },
  '3': { full: 840, half: 420 },
  '4': { full: 920, half: 460 },
  '5': { full: 1045, half: 525 },
  '6': { full: 1130, half: 565 },
  '7': { full: 1210, half: 605 },
  '8': { full: 1285, half: 645 },
}

export const FOSTER_LEVELS: Record<CmsLevel, { full: number; half: number }> = {
  '2': { full: 625, half: 315 },
  '3': { full: 760, half: 380 },
  '4': { full: 785, half: 395 },
  '5': { full: 880, half: 440 },
  '6': { full: 960, half: 480 },
  '7': { full: 980, half: 490 },
  '8': { full: 1040, half: 520 },
}

export const DEFAULT_ITEMS: ServiceItem[] = [
  /* BA 居家服務 (29項) */
  { itemId: 'BA01', code: 'BA01', name: '基本身體清潔', unitPrice: 260, isCustom: false, category: 'BA' },
  { itemId: 'BA02', code: 'BA02', name: '基本日常照顧', unitPrice: 195, isCustom: false, category: 'BA' },
  { itemId: 'BA03', code: 'BA03', name: '測量生命徵象', unitPrice: 35, isCustom: false, category: 'BA' },
  { itemId: 'BA04', code: 'BA04', name: '協助進食或管灌餵食', unitPrice: 130, isCustom: false, category: 'BA' },
  { itemId: 'BA05', code: 'BA05', name: '餐食照顧', unitPrice: 310, isCustom: false, category: 'BA' },
  { itemId: 'BA07', code: 'BA07', name: '協助沐浴及洗頭', unitPrice: 325, isCustom: false, category: 'BA' },
  { itemId: 'BA08', code: 'BA08', name: '足部照護', unitPrice: 500, isCustom: false, category: 'BA' },
  { itemId: 'BA09', code: 'BA09', name: '到宅沐浴車服務－第一型', unitPrice: 2200, isCustom: false, category: 'BA' },
  { itemId: 'BA09a', code: 'BA09a', name: '到宅沐浴車服務－第二型', unitPrice: 2500, isCustom: false, category: 'BA' },
  { itemId: 'BA10', code: 'BA10', name: '翻身拍背', unitPrice: 155, isCustom: false, category: 'BA' },
  { itemId: 'BA11', code: 'BA11', name: '肢體關節活動', unitPrice: 195, isCustom: false, category: 'BA' },
  { itemId: 'BA12', code: 'BA12', name: '協助上(下)樓梯', unitPrice: 130, isCustom: false, category: 'BA' },
  { itemId: 'BA13', code: 'BA13', name: '陪同外出', unitPrice: 195, isCustom: false, category: 'BA' },
  { itemId: 'BA14', code: 'BA14', name: '陪同就醫', unitPrice: 685, isCustom: false, category: 'BA' },
  { itemId: 'BA15_1', code: 'BA15-1', name: '家務協助－獨居或專用區域', unitPrice: 195, isCustom: false, category: 'BA', quotaRatio: 1.0, selfPayRatio: 0.0 },
  { itemId: 'BA15_2', code: 'BA15-2', name: '家務協助－非獨居共用區域', unitPrice: 195, isCustom: false, category: 'BA', quotaRatio: 0.5, selfPayRatio: 0.5 },
  { itemId: 'BA16_1', code: 'BA16-1', name: '代購或代領或代送服務－獨居或專用', unitPrice: 130, isCustom: false, category: 'BA', quotaRatio: 1.0, selfPayRatio: 0.0 },
  { itemId: 'BA16_2', code: 'BA16-2', name: '代購或代領或代送服務－非獨居共用', unitPrice: 130, isCustom: false, category: 'BA', quotaRatio: 0.5, selfPayRatio: 0.5 },
  { itemId: 'BA17a', code: 'BA17a', name: '人工氣道管內分泌物抽吸', unitPrice: 75, isCustom: false, category: 'BA' },
  { itemId: 'BA17b', code: 'BA17b', name: '口腔內分泌物抽吸', unitPrice: 65, isCustom: false, category: 'BA' },
  { itemId: 'BA17c', code: 'BA17c', name: '尿管及鼻胃管之清潔與固定', unitPrice: 50, isCustom: false, category: 'BA' },
  { itemId: 'BA17d1', code: 'BA17d1', name: '血糖機驗血糖', unitPrice: 50, isCustom: false, category: 'BA' },
  { itemId: 'BA17d2', code: 'BA17d2', name: '甘油球通便', unitPrice: 50, isCustom: false, category: 'BA' },
  { itemId: 'BA17e', code: 'BA17e', name: '依指示置入藥盒', unitPrice: 50, isCustom: false, category: 'BA' },
  { itemId: 'BA18', code: 'BA18', name: '安全看視', unitPrice: 200, isCustom: false, category: 'BA' },
  { itemId: 'BA20', code: 'BA20', name: '陪伴服務', unitPrice: 175, isCustom: false, category: 'BA' },
  { itemId: 'BA22', code: 'BA22', name: '巡視服務', unitPrice: 130, isCustom: false, category: 'BA' },
  { itemId: 'BA23', code: 'BA23', name: '協助洗頭', unitPrice: 200, isCustom: false, category: 'BA' },
  { itemId: 'BA24', code: 'BA24', name: '協助排泄', unitPrice: 220, isCustom: false, category: 'BA' },

  /* BB 日間照顧 (5項) */
  { itemId: 'BB_FULL', code: 'BB', name: '日間照顧－全天 (依等級)', unitPrice: 0, isCustom: false, category: 'BB', dynamic: 'daycare', priceKey: 'full' },
  { itemId: 'BB_HALF', code: 'BB', name: '日間照顧－半天 (依等級)', unitPrice: 0, isCustom: false, category: 'BB', dynamic: 'daycare', priceKey: 'half' },
  { itemId: 'BB_BD01', code: 'BD01', name: '社區式協助沐浴', unitPrice: 200, isCustom: false, category: 'BB' },
  { itemId: 'BB_BD02', code: 'BD02', name: '社區式晚餐', unitPrice: 150, isCustom: false, category: 'BB' },
  { itemId: 'BB_BD03', code: 'BD03', name: '社區式服務交通接送', unitPrice: 115, isCustom: false, category: 'BB' },

  /* BC 家庭托顧 (5項) */
  { itemId: 'BC_FULL', code: 'BC', name: '家庭托顧－全天 (依等級)', unitPrice: 0, isCustom: false, category: 'BC', dynamic: 'foster', priceKey: 'full' },
  { itemId: 'BC_HALF', code: 'BC', name: '家庭托顧－半天 (依等級)', unitPrice: 0, isCustom: false, category: 'BC', dynamic: 'foster', priceKey: 'half' },
  { itemId: 'BC_BD01', code: 'BD01', name: '社區式協助沐浴', unitPrice: 200, isCustom: false, category: 'BC' },
  { itemId: 'BC_BD02', code: 'BD02', name: '社區式晚餐', unitPrice: 150, isCustom: false, category: 'BC' },
  { itemId: 'BC_BD03', code: 'BD03', name: '社區式服務交通接送', unitPrice: 115, isCustom: false, category: 'BC' },

  /* CA~CD 專業服務 (8項) */
  { itemId: 'CA07', code: 'CA07', name: 'IADLs 復能、ADLs 復能照護', unitPrice: 4500, sessionPrice: 1500, totalSessions: 3, isCustom: false, category: 'CA', isCCode: true },
  { itemId: 'CA08', code: 'CA08', name: '個別化服務計畫 (ISP) 擬定與執行', unitPrice: 6000, sessionPrice: 1500, totalSessions: 4, isCustom: false, category: 'CA', isCCode: true },
  { itemId: 'CB01a', code: 'CB01a', name: '營養照護', unitPrice: 4500, sessionPrice: 1500, totalSessions: 3, isCustom: false, category: 'CA', isCCode: true },
  { itemId: 'CB02', code: 'CB02', name: '進食與吞嚥照護', unitPrice: 9000, sessionPrice: 1500, totalSessions: 6, isCustom: false, category: 'CA', isCCode: true },
  { itemId: 'CB03', code: 'CB03', name: '困擾行為照護', unitPrice: 4500, sessionPrice: 1500, totalSessions: 3, isCustom: false, category: 'CA', isCCode: true },
  { itemId: 'CB04', code: 'CB04', name: '臥床或長期活動受限照護', unitPrice: 9000, sessionPrice: 1500, totalSessions: 6, isCustom: false, category: 'CA', isCCode: true },
  { itemId: 'CC01', code: 'CC01', name: '居家環境安全或無障礙空間規劃', unitPrice: 2000, sessionPrice: 1000, totalSessions: 2, isCustom: false, category: 'CA', isCCode: true },
  { itemId: 'CC02', code: 'CC02', name: '居家護理指導與諮詢', unitPrice: 6000, sessionPrice: 1500, totalSessions: 4, isCustom: false, category: 'CA', isCCode: true },
]

export const THEME_OPTIONS: { id: ThemeId; label: string; dot: string }[] = [
  { id: 'teal', label: '莫蘭迪灰綠', dot: '#52685E' },
  { id: 'blue', label: '莫蘭迪霧藍', dot: '#556B7F' },
  { id: 'sage', label: '莫蘭迪藕紫', dot: '#6A5A73' },
  { id: 'sand', label: '莫蘭迪奶茶', dot: '#7E7264' },
  { id: 'slate', label: '莫蘭迪枯玫', dot: '#846561' },
]

export const FONT_SIZE_OPTIONS: { id: FontSizeId; label: string; ratio: string }[] = [
  { id: 'normal', label: '標準', ratio: '100%' },
  { id: 'medium', label: '放大', ratio: '110%' },
  { id: 'large', label: '特大', ratio: '120%' },
  { id: 'xlarge', label: '超大', ratio: '130%' },
]
