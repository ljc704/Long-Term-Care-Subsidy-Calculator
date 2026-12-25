import type { CaseRecord, Category, PersistedPayload, ServiceItem } from '@/types'
import { normalizeAppState, normalizeCases, normalizeItemLibrary } from './storage'

export const SYNC_FILENAME = 'ltc-subsidy-sync.json'
const SYNC_DESCRIPTION = '長照 3.0 額度試算系統 - 雲端同步資料（自動建立，請勿刪除）'
const GITHUB_API = 'https://api.github.com'

export const GITHUB_TOKEN_CREATE_URL = `https://github.com/settings/tokens/new?scopes=gist&description=${encodeURIComponent(
  '長照額度試算雲端同步'
)}`
export const GITHUB_TOKENS_MANAGE_URL = 'https://github.com/settings/tokens'
export const GITHUB_SIGNUP_URL = 'https://github.com/signup'

interface GitHubGistSummary {
  id: string
  description: string | null
  updated_at: string
  files: Record<string, { filename: string; raw_url?: string; truncated?: boolean; content?: string }>
}

function authHeaders(token: string): HeadersInit {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token.trim()}`,
    'X-GitHub-Api-Version': '2022-11-28',
  }
}

function mapHttpError(status: number, fallback: string): string {
  if (status === 401) {
    return '通行碼無效或已過期，請重新產生一組並貼上。'
  }
  if (status === 403 || status === 429) {
    return 'GitHub 存取次數達上限或權限不足，請確認通行碼有勾選 gist 權限後再試。'
  }
  if (status === 404) {
    return '找不到雲端同步檔案，系統將在下次上傳時自動重新建立。'
  }
  return fallback
}

function ensureOnline(): void {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('目前為離線狀態，恢復網路後再進行雲端同步。')
  }
}

export async function verifyGitHubToken(token: string): Promise<{ login: string; hasGistScope: boolean }> {
  ensureOnline()
  const clean = token.trim()
  if (!clean) {
    throw new Error('請先貼上 GitHub 通行碼。')
  }

  const res = await fetch(`${GITHUB_API}/user`, {
    headers: authHeaders(clean),
  })

  if (!res.ok) {
    throw new Error(mapHttpError(res.status, `連線失敗（HTTP ${res.status}）`))
  }

  const data = (await res.json()) as { login?: string }
  const scopesHeader = res.headers.get('X-OAuth-Scopes')
  // Fine-grained tokens omit X-OAuth-Scopes, so only reject when classic scopes are present without gist
  const hasGistScope =
    scopesHeader === null || scopesHeader === ''
      ? true
      : scopesHeader
          .split(',')
          .map((s) => s.trim())
          .includes('gist')

  return { login: data.login || 'GitHub 使用者', hasGistScope }
}

export async function findSyncGist(token: string): Promise<string | null> {
  ensureOnline()
  const res = await fetch(`${GITHUB_API}/gists?per_page=100`, {
    headers: authHeaders(token),
  })
  if (!res.ok) {
    throw new Error(mapHttpError(res.status, `搜尋雲端備份失敗（HTTP ${res.status}）`))
  }
  const gists = (await res.json()) as GitHubGistSummary[]
  const match = gists
    .filter((g) => g.files && Boolean(g.files[SYNC_FILENAME]))
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())[0]

  return match ? match.id : null
}

export async function pullGistPayload(
  token: string,
  gistId: string
): Promise<{ payload: PersistedPayload; remoteUpdatedAt: string }> {
  ensureOnline()
  const res = await fetch(`${GITHUB_API}/gists/${encodeURIComponent(gistId)}`, {
    headers: authHeaders(token),
  })
  if (!res.ok) {
    throw new Error(mapHttpError(res.status, `下載雲端資料失敗（HTTP ${res.status}）`))
  }

  const gist = (await res.json()) as GitHubGistSummary
  const file = gist.files?.[SYNC_FILENAME]
  if (!file) {
    throw new Error('雲端檔案中找不到試算紀錄內容。')
  }

  let content = file.content || ''
  if (file.truncated && file.raw_url) {
    const rawRes = await fetch(file.raw_url, { headers: authHeaders(token) })
    if (!rawRes.ok) {
      throw new Error('讀取完整雲端檔案失敗。')
    }
    content = await rawRes.text()
  }

  const parsed = JSON.parse(content) as Partial<PersistedPayload>
  const customCategories = Array.isArray(parsed.customCategories)
    ? parsed.customCategories.filter((c) => c && typeof c === 'object' && c.id && c.label && c.id !== 'GA')
    : []
  const payload: PersistedPayload = {
    version: 1,
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : gist.updated_at,
    customCategories,
    itemLibrary: normalizeItemLibrary(parsed.itemLibrary, customCategories),
    appState: normalizeAppState(parsed.appState),
    savedCases: normalizeCases(parsed.savedCases),
    deletedCaseIds: parsed.deletedCaseIds && typeof parsed.deletedCaseIds === 'object' ? parsed.deletedCaseIds : {},
  }

  return { payload, remoteUpdatedAt: payload.updatedAt }
}

export async function pushGistPayload(
  token: string,
  gistId: string | null,
  payload: PersistedPayload
): Promise<{ gistId: string; updatedAt: string }> {
  ensureOnline()
  const body = JSON.stringify({
    description: SYNC_DESCRIPTION,
    ...(gistId ? {} : { public: false }),
    files: {
      [SYNC_FILENAME]: {
        content: JSON.stringify(payload, null, 2),
      },
    },
  })

  const url = gistId ? `${GITHUB_API}/gists/${encodeURIComponent(gistId)}` : `${GITHUB_API}/gists`
  const method = gistId ? 'PATCH' : 'POST'

  const res = await fetch(url, {
    method,
    headers: {
      ...authHeaders(token),
      'Content-Type': 'application/json',
    },
    body,
  })

  if (!res.ok) {
    throw new Error(mapHttpError(res.status, `上傳雲端資料失敗（HTTP ${res.status}）`))
  }

  const data = (await res.json()) as GitHubGistSummary
  return { gistId: data.id, updatedAt: payload.updatedAt }
}

function getTimeMs(value: string | undefined): number {
  if (!value) return 0
  const normalized = value.replace(/\//g, '-')
  const t = Date.parse(normalized)
  return Number.isNaN(t) ? 0 : t
}

export function mergePayloads(local: PersistedPayload, remote: PersistedPayload): PersistedPayload {
  const localTime = getTimeMs(local.updatedAt)
  const remoteTime = getTimeMs(remote.updatedAt)
  const remoteIsNewer = remoteTime > localTime

  // Merge deleted tombstones (keep latest deletion time per caseId)
  const deletedCaseIds: Record<string, string> = { ...(local.deletedCaseIds || {}) }
  for (const [id, ts] of Object.entries(remote.deletedCaseIds || {})) {
    if (!deletedCaseIds[id] || getTimeMs(ts) > getTimeMs(deletedCaseIds[id])) {
      deletedCaseIds[id] = ts
    }
  }

  // Merge cases by id, favoring newer updatedAt/savedAt and honoring newer deletions
  const caseMap = new Map<string, CaseRecord>()
  const addCase = (record: CaseRecord) => {
    const existing = caseMap.get(record.id)
    if (!existing) {
      caseMap.set(record.id, record)
      return
    }
    const existingMs = getTimeMs(existing.updatedAt || existing.savedAt)
    const nextMs = getTimeMs(record.updatedAt || record.savedAt)
    if (nextMs >= existingMs) {
      caseMap.set(record.id, record)
    }
  }

  for (const c of local.savedCases) addCase(c)
  for (const c of remote.savedCases) addCase(c)

  const savedCases = Array.from(caseMap.values())
    .filter((c) => {
      const deletedTs = deletedCaseIds[c.id]
      if (!deletedTs) return true
      const recordMs = getTimeMs(c.updatedAt || c.savedAt)
      return recordMs > getTimeMs(deletedTs)
    })
    .sort((a, b) => getTimeMs(b.updatedAt || b.savedAt) - getTimeMs(a.updatedAt || a.savedAt))

  // Merge custom categories by id
  const catMap = new Map<string, Category>()
  const orderedCats = remoteIsNewer
    ? [...local.customCategories, ...remote.customCategories]
    : [...remote.customCategories, ...local.customCategories]
  for (const cat of orderedCats) {
    if (cat && cat.id && cat.label) {
      catMap.set(cat.id, cat)
    }
  }
  const customCategories = Array.from(catMap.values())

  // Merge items: default prices come from newer payload, custom items union by id
  const baseLibrary = remoteIsNewer ? remote.itemLibrary : local.itemLibrary
  const otherLibrary = remoteIsNewer ? local.itemLibrary : remote.itemLibrary
  const itemMap = new Map<string, ServiceItem>()
  for (const item of otherLibrary) {
    if (item.isCustom) itemMap.set(item.itemId, item)
  }
  for (const item of baseLibrary) {
    itemMap.set(item.itemId, item)
  }
  const itemLibrary = normalizeItemLibrary(Array.from(itemMap.values()), customCategories)

  const appState = remoteIsNewer ? remote.appState : local.appState

  return {
    version: 1,
    updatedAt: new Date(Math.max(Date.now(), localTime, remoteTime)).toISOString(),
    appState: {
      ...appState,
      // Keep this device's preferred reading font size and theme if local is populated
      theme: local.appState.theme,
      fontSize: local.appState.fontSize,
    },
    itemLibrary,
    customCategories,
    savedCases,
    deletedCaseIds,
  }
}
