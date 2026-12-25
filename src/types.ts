export type CmsLevel = '2' | '3' | '4' | '5' | '6' | '7' | '8'
export type IdentityType = 'NORMAL' | 'MID_LOW' | 'LOW'
export type CCodeMode = 'SPLIT' | 'FULL'
export type ThemeId = 'teal' | 'blue' | 'sage' | 'sand' | 'slate'
export type FontSizeId = 'normal' | 'medium' | 'large' | 'xlarge'
export type ViewId = 'calc' | 'cases' | 'settings' | 'info'

export interface Category {
  id: string
  label: string
  isDefault: boolean
}

export interface ServiceItem {
  itemId: string
  code: string
  name: string
  unitPrice: number
  isCustom: boolean
  category: string
  dynamic?: 'daycare' | 'foster'
  priceKey?: 'full' | 'half'
  quotaRatio?: number
  selfPayRatio?: number
  isCCode?: boolean
  sessionPrice?: number
  totalSessions?: number
}

export interface AppState {
  cmsLevel: CmsLevel
  identityType: IdentityType
  foreignWorker: boolean
  cCodeMode: CCodeMode
  quantities: Record<string, number>
  activeCategory: string
  onlyChecked: boolean
  collapsedGroups: Record<string, boolean>
  theme: ThemeId
  fontSize: FontSizeId
}

export interface CaseSnapshotItem {
  itemId: string
  code: string
  name: string
  qty: number
  price: number
}

export interface CaseRecord {
  id: string
  clientName: string
  note: string
  savedAt: string
  updatedAt?: string
  cmsLevel: CmsLevel
  identityType: IdentityType
  foreignWorker: boolean
  cCodeMode: CCodeMode
  quantities: Record<string, number>
  selectedSnapshot: CaseSnapshotItem[]
  totalBilled: number
  totalUserPay: number
  itemCount: number
}

export interface ActiveCaseRef {
  id: string
  clientName: string
}

export interface PersistedPayload {
  version: number
  updatedAt: string
  appState: AppState
  itemLibrary: ServiceItem[]
  customCategories: Category[]
  savedCases: CaseRecord[]
  deletedCaseIds?: Record<string, string>
}

export interface SyncConfig {
  token: string
  gistId: string | null
  autoSync: boolean
  lastSyncedAt: string | null
  lastRemoteUpdatedAt: string | null
  githubUser: string | null
}

export interface CalculationLineItem {
  item: ServiceItem
  qty: number
  price: number
  subtotal: number
  quotaPart: number
  selfPayPart: number
  isCCode: boolean
}

export interface CalculationSummary {
  baseQuota: number
  quota: number
  identityRate: number
  identityLabel: string
  identityBadge: string
  totalBilled: number
  totalQuotaClaimed: number
  totalDirectSelfPay: number
  withinQuota: number
  exceededQuota: number
  withinCopay: number
  totalSelfPayPortion: number
  totalUserPay: number
  remain: number
  usagePercent: number
  selectedItems: CalculationLineItem[]
}
