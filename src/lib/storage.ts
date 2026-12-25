import { DEFAULT_CATEGORIES, DEFAULT_ITEMS } from '@/data/defaults'
import type { AppState, CaseRecord, Category, PersistedPayload, ServiceItem, SyncConfig, ThemeId } from '@/types'

export const STORAGE_KEYS = {
  itemLibrary: 'ltc_item_library_v7',
  appState: 'ltc_calc_state_v7',
  customCategories: 'ltc_custom_cats_v7',
  cases: 'ltc_cases_v1',
  seenTour: 'ltc3_has_seen_interactive_tour',
  updatedAt: 'ltc_data_updated_at_v1',
  deletedCaseIds: 'ltc_deleted_case_ids_v1',
  syncConfig: 'ltc_github_sync_config_v1',
} as const

export const DEFAULT_APP_STATE: AppState = {
  cmsLevel: '2',
  identityType: 'NORMAL',
  foreignWorker: false,
  cCodeMode: 'SPLIT',
  quantities: {},
  activeCategory: 'ALL',
  onlyChecked: false,
  collapsedGroups: {},
  theme: 'teal',
  fontSize: 'normal',
}

export const DEFAULT_SYNC_CONFIG: SyncConfig = {
  token: '',
  gistId: null,
  autoSync: true,
  lastSyncedAt: null,
  lastRemoteUpdatedAt: null,
  githubUser: null,
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function normalizeTheme(raw: unknown): ThemeId {
  if (raw === 'blue' || raw === 'sage' || raw === 'sand' || raw === 'slate' || raw === 'teal') {
    return raw
  }
  if (raw === 'default') return 'sage'
  return 'teal'
}

export function normalizeItemLibrary(rawItems: unknown, customCategories: Category[]): ServiceItem[] {
  const loadedItems = Array.isArray(rawItems) ? (rawItems as ServiceItem[]) : []
  const savedMap = new Map<string, ServiceItem>()
  const customItems: ServiceItem[] = []

  for (const it of loadedItems) {
    if (!it || typeof it !== 'object' || !it.itemId) continue
    if (it.category === 'GA' || it.itemId.startsWith('GA')) continue
    if (it.isCustom) {
      customItems.push({ ...it, isCustom: true })
    } else {
      savedMap.set(it.itemId, it)
    }
  }

  const mergedDefaults = DEFAULT_ITEMS.map((defItem) => {
    const saved = savedMap.get(defItem.itemId)
    if (!saved) return { ...defItem }
    return {
      ...defItem,
      name: saved.name || defItem.name,
      unitPrice:
        typeof saved.unitPrice === 'number' && !(saved.itemId === 'CC01' && saved.unitPrice === 1000)
          ? saved.unitPrice
          : defItem.unitPrice,
      sessionPrice: defItem.sessionPrice,
      totalSessions: defItem.totalSessions,
      isCCode: defItem.isCCode,
      quotaRatio: defItem.quotaRatio,
      selfPayRatio: defItem.selfPayRatio,
    }
  })

  const validCategoryIds = new Set([...DEFAULT_CATEGORIES, ...customCategories].map((c) => c.id))

  return [...mergedDefaults, ...customItems].map((item) => {
    let category = item.category
    if (category === 'CB' || category === 'CC' || category === 'CD') category = 'CA'
    else if (category === 'BD') category = 'BB'
    if (!validCategoryIds.has(category)) category = 'BA'
    return { ...item, category }
  })
}

export function normalizeAppState(rawState: unknown): AppState {
  if (!rawState || typeof rawState !== 'object') return { ...DEFAULT_APP_STATE }
  const st = rawState as Partial<AppState>
  const quantities: Record<string, number> = { ...(st.quantities || {}) }
  if (quantities.BA16) {
    if (!quantities.BA16_1) quantities.BA16_1 = quantities.BA16
    delete quantities.BA16
  }
  const activeCategory = st.activeCategory === 'GA' || !st.activeCategory ? 'ALL' : st.activeCategory
  return {
    ...DEFAULT_APP_STATE,
    ...st,
    activeCategory,
    quantities,
    theme: normalizeTheme(st.theme),
    fontSize:
      st.fontSize === 'normal' || st.fontSize === 'medium' || st.fontSize === 'large' || st.fontSize === 'xlarge'
        ? st.fontSize
        : 'normal',
    cmsLevel: st.cmsLevel && ['2', '3', '4', '5', '6', '7', '8'].includes(st.cmsLevel) ? st.cmsLevel : '2',
    identityType:
      st.identityType === 'NORMAL' || st.identityType === 'MID_LOW' || st.identityType === 'LOW'
        ? st.identityType
        : 'NORMAL',
    cCodeMode: st.cCodeMode === 'FULL' ? 'FULL' : 'SPLIT',
    foreignWorker: Boolean(st.foreignWorker),
    onlyChecked: Boolean(st.onlyChecked),
    collapsedGroups: st.collapsedGroups && typeof st.collapsedGroups === 'object' ? st.collapsedGroups : {},
  }
}

export function normalizeCases(rawCases: unknown): CaseRecord[] {
  if (!Array.isArray(rawCases)) return []
  return rawCases
    .filter((c): c is CaseRecord => Boolean(c && typeof c === 'object' && (c as CaseRecord).clientName))
    .map((c) => ({
      ...c,
      id: c.id || `case_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      note: c.note || '',
      cmsLevel: c.cmsLevel && ['2', '3', '4', '5', '6', '7', '8'].includes(c.cmsLevel) ? c.cmsLevel : '2',
      identityType:
        c.identityType === 'NORMAL' || c.identityType === 'MID_LOW' || c.identityType === 'LOW'
          ? c.identityType
          : 'NORMAL',
      foreignWorker: Boolean(c.foreignWorker),
      cCodeMode: c.cCodeMode === 'FULL' ? 'FULL' : 'SPLIT',
      quantities: c.quantities && typeof c.quantities === 'object' ? c.quantities : {},
      selectedSnapshot: Array.isArray(c.selectedSnapshot) ? c.selectedSnapshot : [],
      totalBilled: typeof c.totalBilled === 'number' ? c.totalBilled : 0,
      totalUserPay: typeof c.totalUserPay === 'number' ? c.totalUserPay : 0,
      itemCount:
        typeof c.itemCount === 'number'
          ? c.itemCount
          : Array.isArray(c.selectedSnapshot)
            ? c.selectedSnapshot.length
            : 0,
    }))
}

export function loadLocalPayload(): PersistedPayload {
  try {
    const customCategories = safeParse<Category[]>(localStorage.getItem(STORAGE_KEYS.customCategories), []).filter(
      (c) => c && typeof c === 'object' && c.id && c.label && c.id !== 'GA'
    )
    const itemLibrary = normalizeItemLibrary(
      safeParse<unknown>(localStorage.getItem(STORAGE_KEYS.itemLibrary), []),
      customCategories
    )
    const appState = normalizeAppState(safeParse<unknown>(localStorage.getItem(STORAGE_KEYS.appState), null))
    const savedCases = normalizeCases(safeParse<unknown>(localStorage.getItem(STORAGE_KEYS.cases), []))
    const deletedCaseIds = safeParse<Record<string, string>>(localStorage.getItem(STORAGE_KEYS.deletedCaseIds), {})
    const updatedAt = localStorage.getItem(STORAGE_KEYS.updatedAt) || new Date(0).toISOString()

    return {
      version: 1,
      updatedAt,
      appState,
      itemLibrary,
      customCategories,
      savedCases,
      deletedCaseIds,
    }
  } catch {
    return {
      version: 1,
      updatedAt: new Date(0).toISOString(),
      appState: { ...DEFAULT_APP_STATE },
      itemLibrary: DEFAULT_ITEMS.map((i) => ({ ...i })),
      customCategories: [],
      savedCases: [],
      deletedCaseIds: {},
    }
  }
}

export function saveLocalPayload(payload: PersistedPayload): void {
  try {
    localStorage.setItem(STORAGE_KEYS.itemLibrary, JSON.stringify(payload.itemLibrary))
    localStorage.setItem(STORAGE_KEYS.appState, JSON.stringify(payload.appState))
    localStorage.setItem(STORAGE_KEYS.customCategories, JSON.stringify(payload.customCategories))
    localStorage.setItem(STORAGE_KEYS.cases, JSON.stringify(payload.savedCases))
    localStorage.setItem(STORAGE_KEYS.updatedAt, payload.updatedAt)
    localStorage.setItem(STORAGE_KEYS.deletedCaseIds, JSON.stringify(payload.deletedCaseIds || {}))
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadSyncConfig(): SyncConfig {
  try {
    const parsed = safeParse<Partial<SyncConfig>>(localStorage.getItem(STORAGE_KEYS.syncConfig), {})
    return {
      ...DEFAULT_SYNC_CONFIG,
      ...parsed,
      token: typeof parsed.token === 'string' ? parsed.token : '',
      autoSync: typeof parsed.autoSync === 'boolean' ? parsed.autoSync : true,
    }
  } catch {
    return { ...DEFAULT_SYNC_CONFIG }
  }
}

export function saveSyncConfig(config: SyncConfig): void {
  try {
    localStorage.setItem(STORAGE_KEYS.syncConfig, JSON.stringify(config))
  } catch {
    // Ignore
  }
}

export function hasSeenTour(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.seenTour) === 'true'
  } catch {
    return true
  }
}

export function markTourSeen(): void {
  try {
    localStorage.setItem(STORAGE_KEYS.seenTour, 'true')
  } catch {
    // Ignore
  }
}

export function parseImportedBackup(rawText: string): PersistedPayload {
  const parsed = JSON.parse(rawText) as Partial<PersistedPayload>
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('檔案格式不正確，請選擇本系統匯出的 JSON 備份檔。')
  }
  const customCategories = Array.isArray(parsed.customCategories)
    ? parsed.customCategories.filter((c) => c && typeof c === 'object' && c.id && c.label && c.id !== 'GA')
    : []
  return {
    version: 1,
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    customCategories,
    itemLibrary: normalizeItemLibrary(parsed.itemLibrary, customCategories),
    appState: normalizeAppState(parsed.appState),
    savedCases: normalizeCases(parsed.savedCases),
    deletedCaseIds: parsed.deletedCaseIds && typeof parsed.deletedCaseIds === 'object' ? parsed.deletedCaseIds : {},
  }
}
