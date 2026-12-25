import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Calculator, Cloud, CloudOff, Download, FolderHeart, HelpCircle, Loader2, Sliders, BookOpen } from 'lucide-react'
import { toast } from 'sonner'
import { CalculatorView } from '@/components/CalculatorView'
import { ConfirmDialog, RenameCaseDialog, SaveCaseDialog } from '@/components/CaseDialogs'
import { CasesView } from '@/components/CasesView'
import { GitHubSyncDialog, type SyncStatus } from '@/components/GitHubSyncDialog'
import { InfoView } from '@/components/InfoView'
import { OnboardingDialog } from '@/components/OnboardingDialog'
import { SettingsView } from '@/components/SettingsView'
import { Button } from '@/components/ui/button'
import { DEFAULT_ITEMS } from '@/data/defaults'
import {
  buildPlainTextSummary,
  buildSnapshot,
  calculateSummary,
  getAllCategories,
} from '@/lib/calculator'
import {
  findSyncGist,
  mergePayloads,
  pullGistPayload,
  pushGistPayload,
  verifyGitHubToken,
} from '@/lib/githubSync'
import {
  hasSeenTour,
  loadLocalPayload,
  loadSyncConfig,
  markTourSeen,
  parseImportedBackup,
  saveLocalPayload,
  saveSyncConfig,
} from '@/lib/storage'
import { clampInt, cn, formatDateTime } from '@/lib/utils'
import type {
  ActiveCaseRef,
  AppState,
  CaseRecord,
  Category,
  PersistedPayload,
  ServiceItem,
  SyncConfig,
  ViewId,
} from '@/types'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const NAV_ITEMS: { id: ViewId; label: string; icon: typeof Calculator }[] = [
  { id: 'calc', label: '額度試算', icon: Calculator },
  { id: 'cases', label: '個案紀錄', icon: FolderHeart },
  { id: 'settings', label: '費率管理', icon: Sliders },
  { id: 'info', label: '設定與教學', icon: BookOpen },
]

export function App() {
  const initialRef = useRef<PersistedPayload | null>(null)
  if (!initialRef.current) {
    initialRef.current = loadLocalPayload()
  }

  const [activeView, setActiveView] = useState<ViewId>('calc')
  const [appState, setAppState] = useState<AppState>(initialRef.current.appState)
  const [itemLibrary, setItemLibrary] = useState<ServiceItem[]>(initialRef.current.itemLibrary)
  const [customCategories, setCustomCategories] = useState<Category[]>(initialRef.current.customCategories)
  const [savedCases, setSavedCases] = useState<CaseRecord[]>(initialRef.current.savedCases)
  const [deletedCaseIds, setDeletedCaseIds] = useState<Record<string, string>>(
    initialRef.current.deletedCaseIds || {}
  )
  const [dataUpdatedAt, setDataUpdatedAt] = useState<string>(initialRef.current.updatedAt)
  const [loadedCase, setLoadedCase] = useState<ActiveCaseRef | null>(null)
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null)

  // Dialogs
  const [saveDialogOpen, setSaveDialogOpen] = useState(false)
  const [renameTargetId, setRenameTargetId] = useState<string | null>(null)
  const [guideOpen, setGuideOpen] = useState(() => !hasSeenTour())
  const [syncDialogOpen, setSyncDialogOpen] = useState(false)
  const [confirmState, setConfirmState] = useState<{
    open: boolean
    title: string
    description: string
    tone?: 'primary' | 'danger'
    confirmLabel?: string
    onConfirm: () => void
  }>({ open: false, title: '', description: '', onConfirm: () => {} })

  // Cloud sync state
  const [syncConfig, setSyncConfig] = useState<SyncConfig>(() => loadSyncConfig())
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() => {
    const cfg = loadSyncConfig()
    if (!cfg.token) return 'disconnected'
    if (typeof navigator !== 'undefined' && !navigator.onLine) return 'offline'
    return cfg.lastSyncedAt ? 'synced' : 'idle'
  })
  const [syncError, setSyncError] = useState<string | null>(null)

  // PWA install prompt
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isStandalone, setIsStandalone] = useState(false)

  const autoSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hasHydratedRef = useRef(false)
  const skipNextAutoSyncRef = useRef(false)

  const currentPayload = useMemo<PersistedPayload>(
    () => ({
      version: 1,
      updatedAt: dataUpdatedAt,
      appState,
      itemLibrary,
      customCategories,
      savedCases,
      deletedCaseIds,
    }),
    [dataUpdatedAt, appState, itemLibrary, customCategories, savedCases, deletedCaseIds]
  )

  const summary = useMemo(() => calculateSummary(itemLibrary, appState), [itemLibrary, appState])

  // Apply theme and font-size attributes to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', appState.theme)
    document.documentElement.setAttribute('data-font-size', appState.fontSize)
  }, [appState.theme, appState.fontSize])

  // Persist local data whenever state changes
  useEffect(() => {
    saveLocalPayload(currentPayload)
  }, [currentPayload])

  // Persist sync config
  useEffect(() => {
    saveSyncConfig(syncConfig)
  }, [syncConfig])

  // Monitor online / offline status
  useEffect(() => {
    const handleOnline = () => {
      setSyncStatus((prev) => {
        if (!syncConfig.token) return 'disconnected'
        return prev === 'offline' ? 'idle' : prev
      })
    }
    const handleOffline = () => {
      setSyncStatus('offline')
    }
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [syncConfig.token])

  // Capture PWA beforeinstallprompt and standalone detection
  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as { standalone?: boolean }).standalone)
    setIsStandalone(standalone)

    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setInstallPrompt(null)
      setIsStandalone(true)
      toast.success('已安裝「長照試算」，離線也能開啟使用')
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const touchUpdated = useCallback(() => {
    setDataUpdatedAt(new Date().toISOString())
  }, [])

  const applyPayload = useCallback((payload: PersistedPayload, skipAutoSync = true) => {
    if (skipAutoSync) skipNextAutoSyncRef.current = true
    setAppState(payload.appState)
    setItemLibrary(payload.itemLibrary)
    setCustomCategories(payload.customCategories)
    setSavedCases(payload.savedCases)
    setDeletedCaseIds(payload.deletedCaseIds || {})
    setDataUpdatedAt(payload.updatedAt)
  }, [])

  const updateAppState = useCallback(
    (patch: Partial<AppState>) => {
      setAppState((prev) => ({ ...prev, ...patch }))
      touchUpdated()
    },
    [touchUpdated]
  )

  const handleChangeQty = useCallback(
    (itemId: string, nextQty: number) => {
      const safe = clampInt(nextQty)
      setAppState((prev) => {
        const nextQuantities = { ...prev.quantities }
        if (safe <= 0) {
          delete nextQuantities[itemId]
        } else {
          nextQuantities[itemId] = Math.min(999, safe)
        }
        return { ...prev, quantities: nextQuantities }
      })
      touchUpdated()
    },
    [touchUpdated]
  )

  const handleJumpToItem = useCallback(
    (itemId: string) => {
      const target = itemLibrary.find((i) => i.itemId === itemId)
      if (!target) return
      if (appState.activeCategory !== 'ALL' && appState.activeCategory !== target.category) {
        updateAppState({ activeCategory: target.category })
      }
      setActiveView('calc')
      setTimeout(() => {
        const card = document.querySelector(`[data-item-id="${itemId}"]`)
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' })
          setHighlightedItemId(itemId)
          setTimeout(() => setHighlightedItemId((cur) => (cur === itemId ? null : cur)), 1800)
        }
      }, 60)
    },
    [itemLibrary, appState.activeCategory, updateAppState]
  )

  const handleCopySummary = useCallback(async () => {
    const text = buildPlainTextSummary(appState, summary, loadedCase?.clientName)
    try {
      await navigator.clipboard.writeText(text)
      toast.success('已複製試算摘要，可直接貼到 LINE 或紀錄表')
    } catch {
      toast.error('瀏覽器無法自動複製，請確認網站權限後再試')
    }
  }, [appState, summary, loadedCase])

  const handleClearAll = useCallback(() => {
    if (Object.keys(appState.quantities).length === 0 && !loadedCase) return
    const prevQuantities = { ...appState.quantities }
    const prevLoaded = loadedCase ? { ...loadedCase } : null

    setConfirmState({
      open: true,
      title: '清空目前選項？',
      description: '會將這次試算已輸入的服務次數全部歸零。',
      tone: 'danger',
      confirmLabel: '清空重算',
      onConfirm: () => {
        updateAppState({ quantities: {} })
        setLoadedCase(null)
        toast('已清空所有選項', {
          action: {
            label: '復原',
            onClick: () => {
              updateAppState({ quantities: prevQuantities })
              setLoadedCase(prevLoaded)
              toast.success('已復原剛剛的選項')
            },
          },
          duration: 5000,
        })
      },
    })
  }, [appState.quantities, loadedCase, updateAppState])

  const handleConfirmSaveCase = useCallback(
    (clientName: string, note: string) => {
      const nowIso = new Date().toISOString()
      const timeStr = formatDateTime(new Date(nowIso))
      const snapshot = buildSnapshot(summary.selectedItems)

      setSavedCases((prev) => {
        const idx = prev.findIndex((c) => c.clientName.trim().toLowerCase() === clientName.toLowerCase())
        if (idx > -1) {
          const existing = prev[idx]
          const updated: CaseRecord = {
            ...existing,
            clientName,
            note: note || existing.note || '',
            savedAt: timeStr,
            updatedAt: nowIso,
            cmsLevel: appState.cmsLevel,
            identityType: appState.identityType,
            foreignWorker: appState.foreignWorker,
            cCodeMode: appState.cCodeMode,
            quantities: { ...appState.quantities },
            selectedSnapshot: snapshot,
            totalBilled: summary.totalBilled,
            totalUserPay: summary.totalUserPay,
            itemCount: snapshot.length,
          }
          const copy = [...prev]
          copy[idx] = updated
          return copy
        }

        const newRecord: CaseRecord = {
          id: `case_${Date.now()}`,
          clientName,
          note,
          savedAt: timeStr,
          updatedAt: nowIso,
          cmsLevel: appState.cmsLevel,
          identityType: appState.identityType,
          foreignWorker: appState.foreignWorker,
          cCodeMode: appState.cCodeMode,
          quantities: { ...appState.quantities },
          selectedSnapshot: snapshot,
          totalBilled: summary.totalBilled,
          totalUserPay: summary.totalUserPay,
          itemCount: snapshot.length,
        }
        return [newRecord, ...prev]
      })

      setAppState((prev) => ({ ...prev, quantities: {} }))
      setLoadedCase(null)
      setSaveDialogOpen(false)
      setDataUpdatedAt(nowIso)
      toast.success(`已儲存「${clientName}」的試算紀錄`)
    },
    [appState, summary]
  )

  const handleRestoreCase = useCallback(
    (caseId: string) => {
      const record = savedCases.find((c) => c.id === caseId)
      if (!record) return
      updateAppState({
        cmsLevel: record.cmsLevel,
        identityType: record.identityType,
        foreignWorker: record.foreignWorker,
        cCodeMode: record.cCodeMode,
        quantities: { ...record.quantities },
      })
      setLoadedCase({ id: record.id, clientName: record.clientName })
      setActiveView('calc')
      toast.success(`已載入「${record.clientName}」`)
    },
    [savedCases, updateAppState]
  )

  const handleRenameCaseConfirm = useCallback(
    (nextName: string) => {
      if (!renameTargetId) return
      const nowIso = new Date().toISOString()
      setSavedCases((prev) =>
        prev.map((c) => (c.id === renameTargetId ? { ...c, clientName: nextName, updatedAt: nowIso } : c))
      )
      setLoadedCase((prev) => (prev && prev.id === renameTargetId ? { ...prev, clientName: nextName } : prev))
      setRenameTargetId(null)
      setDataUpdatedAt(nowIso)
      toast.success(`已改名為「${nextName}」`)
    },
    [renameTargetId]
  )

  const handleDeleteCase = useCallback(
    (caseId: string) => {
      const record = savedCases.find((c) => c.id === caseId)
      if (!record) return
      setConfirmState({
        open: true,
        title: '刪除個案紀錄',
        description: `確定要刪除「${record.clientName}」的紀錄嗎？刪除後無法復原。`,
        tone: 'danger',
        confirmLabel: '刪除',
        onConfirm: () => {
          const nowIso = new Date().toISOString()
          setSavedCases((prev) => prev.filter((c) => c.id !== caseId))
          setDeletedCaseIds((prev) => ({ ...prev, [caseId]: nowIso }))
          if (loadedCase?.id === caseId) setLoadedCase(null)
          setDataUpdatedAt(nowIso)
          toast.success('已刪除個案紀錄')
        },
      })
    },
    [savedCases, loadedCase]
  )

  const handleNewBlankCalc = useCallback(() => {
    updateAppState({ quantities: {} })
    setLoadedCase(null)
    setActiveView('calc')
    toast('已開啟全新空白試算')
  }, [updateAppState])

  // Rate & Category Management
  const handleAddItem = useCallback(
    (input: { code: string; name: string; unitPrice: number; category: string }) => {
      if (!input.code || !input.name) {
        toast.error('請輸入項目代碼與名稱')
        return false
      }
      const next: ServiceItem = {
        itemId: `custom_${Date.now()}`,
        code: input.code,
        name: input.name,
        unitPrice: input.unitPrice,
        isCustom: true,
        category: input.category,
      }
      setItemLibrary((prev) => [...prev, next])
      touchUpdated()
      toast.success(`已新增「${input.name}」`)
      return true
    },
    [touchUpdated]
  )

  const handleUpdateItem = useCallback(
    (itemId: string, patch: Partial<Pick<ServiceItem, 'name' | 'unitPrice'>>) => {
      setItemLibrary((prev) => prev.map((item) => (item.itemId === itemId ? { ...item, ...patch } : item)))
      touchUpdated()
      toast.success('項目已更新')
    },
    [touchUpdated]
  )

  const handleDeleteItem = useCallback(
    (itemId: string) => {
      const target = itemLibrary.find((i) => i.itemId === itemId)
      if (!target) return
      setConfirmState({
        open: true,
        title: '刪除服務項目',
        description: `確定要刪除「${target.name}」嗎？目前的試算數量也會一併移除。`,
        tone: 'danger',
        confirmLabel: '刪除',
        onConfirm: () => {
          setItemLibrary((prev) => prev.filter((i) => i.itemId !== itemId))
          setAppState((prev) => {
            const nextQuantities = { ...prev.quantities }
            delete nextQuantities[itemId]
            return { ...prev, quantities: nextQuantities }
          })
          touchUpdated()
          toast.success('已刪除項目')
        },
      })
    },
    [itemLibrary, touchUpdated]
  )

  const handleAddCategory = useCallback(
    (catId: string, label: string) => {
      if (!catId || !label) {
        toast.error('請輸入分類代碼與名稱')
        return false
      }
      if (getAllCategories(customCategories).some((c) => c.id === catId)) {
        toast.error('這個分類代碼已經存在')
        return false
      }
      setCustomCategories((prev) => [...prev, { id: catId, label: `${catId} ${label}`, isDefault: false }])
      touchUpdated()
      toast.success(`已建立分類「${label}」`)
      return true
    },
    [customCategories, touchUpdated]
  )

  const handleDeleteCategory = useCallback(
    (catId: string) => {
      const target = customCategories.find((c) => c.id === catId)
      if (!target) return
      setConfirmState({
        open: true,
        title: '刪除自訂分類',
        description: `確定要刪除「${target.label}」嗎？此分類下的項目會移回 BA 居家服務。`,
        tone: 'danger',
        confirmLabel: '刪除',
        onConfirm: () => {
          setCustomCategories((prev) => prev.filter((c) => c.id !== catId))
          setItemLibrary((prev) => prev.map((i) => (i.category === catId ? { ...i, category: 'BA' } : i)))
          setAppState((prev) => (prev.activeCategory === catId ? { ...prev, activeCategory: 'ALL' } : prev))
          touchUpdated()
          toast.success('已刪除分類')
        },
      })
    },
    [customCategories, touchUpdated]
  )

  const handleResetDefaults = useCallback(() => {
    setConfirmState({
      open: true,
      title: '重置官方標準費率',
      description: '確定要將所有預設項目還原至官方標準嗎？自訂項目與自訂分類會保留。',
      tone: 'primary',
      confirmLabel: '重置費率',
      onConfirm: () => {
        setItemLibrary((prev) => {
          const customOnes = prev.filter((i) => i.isCustom)
          return [...DEFAULT_ITEMS.map((i) => ({ ...i })), ...customOnes]
        })
        touchUpdated()
        toast.success('已還原官方標準費率')
      },
    })
  }, [touchUpdated])

  // GitHub Gist Cloud Sync Operations
  const runSmartSync = useCallback(
    async (overrideToken?: string, overrideGistId?: string | null, overrideUser?: string | null, silent = false) => {
      const token = (overrideToken ?? syncConfig.token).trim()
      if (!token) return

      setSyncStatus('syncing')
      setSyncError(null)
      try {
        let gistId = overrideGistId !== undefined ? overrideGistId : syncConfig.gistId
        if (!gistId) {
          gistId = await findSyncGist(token)
        }

        let payloadToPush = currentPayload
        let remoteCasesMerged = false

        if (gistId) {
          try {
            const { payload: remote } = await pullGistPayload(token, gistId)
            payloadToPush = mergePayloads(currentPayload, remote)
            applyPayload(payloadToPush, true)
            remoteCasesMerged = true
          } catch (err) {
            // If gist was deleted externally (404), recreate cleanly
            if (err instanceof Error && err.message.includes('找不到雲端同步檔案')) {
              gistId = null
            } else {
              throw err
            }
          }
        }

        const pushed = await pushGistPayload(token, gistId, payloadToPush)
        const now = new Date().toISOString()
        setSyncConfig((prev) => ({
          ...prev,
          token,
          gistId: pushed.gistId,
          lastSyncedAt: now,
          lastRemoteUpdatedAt: pushed.updatedAt,
          githubUser: overrideUser !== undefined ? overrideUser : prev.githubUser,
        }))
        setSyncStatus('synced')
        if (!silent) {
          toast.success(remoteCasesMerged ? '已完成雙向智能同步' : '已建立雲端備份並完成同步')
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : '雲端同步發生未知錯誤，請稍後再試。'
        setSyncError(msg)
        setSyncStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error')
        if (!silent) toast.error(msg)
      }
    },
    [syncConfig, currentPayload, applyPayload]
  )

  const handleConnectGitHub = useCallback(
    async (token: string) => {
      setSyncStatus('syncing')
      setSyncError(null)
      try {
        const info = await verifyGitHubToken(token)
        if (!info.hasGistScope) {
          throw new Error('這組通行碼缺少 gist 權限，請改用上方「前往建立通行碼」按鈕重新產生。')
        }
        const existingGistId = await findSyncGist(token)
        await runSmartSync(token, existingGistId, info.login, false)
        toast.success(`已連線到 GitHub（${info.login}）`)
      } catch (err) {
        const msg = err instanceof Error ? err.message : '連線失敗，請確認通行碼是否正確。'
        setSyncError(msg)
        setSyncStatus('error')
        toast.error(msg)
      }
    },
    [runSmartSync]
  )

  const handleForcePush = useCallback(async () => {
    if (!syncConfig.token) return
    setSyncStatus('syncing')
    setSyncError(null)
    try {
      const payloadToPush: PersistedPayload = { ...currentPayload, updatedAt: new Date().toISOString() }
      const pushed = await pushGistPayload(syncConfig.token, syncConfig.gistId, payloadToPush)
      const now = new Date().toISOString()
      setDataUpdatedAt(payloadToPush.updatedAt)
      setSyncConfig((prev) => ({
        ...prev,
        gistId: pushed.gistId,
        lastSyncedAt: now,
        lastRemoteUpdatedAt: pushed.updatedAt,
      }))
      setSyncStatus('synced')
      toast.success('已將本機資料上傳並覆蓋雲端')
    } catch (err) {
      const msg = err instanceof Error ? err.message : '上傳失敗，請稍後再試。'
      setSyncError(msg)
      setSyncStatus('error')
      toast.error(msg)
    }
  }, [syncConfig.token, syncConfig.gistId, currentPayload])

  const handleForcePull = useCallback(async () => {
    if (!syncConfig.token) return
    setSyncStatus('syncing')
    setSyncError(null)
    try {
      const gistId = syncConfig.gistId || (await findSyncGist(syncConfig.token))
      if (!gistId) {
        throw new Error('雲端目前還沒有同步檔案，請先執行一次上傳。')
      }
      const { payload: remote, remoteUpdatedAt } = await pullGistPayload(syncConfig.token, gistId)
      applyPayload(remote, true)
      setLoadedCase(null)
      const now = new Date().toISOString()
      setSyncConfig((prev) => ({
        ...prev,
        gistId,
        lastSyncedAt: now,
        lastRemoteUpdatedAt: remoteUpdatedAt,
      }))
      setSyncStatus('synced')
      toast.success('已從雲端下載並覆蓋本機資料')
    } catch (err) {
      const msg = err instanceof Error ? err.message : '下載失敗，請稍後再試。'
      setSyncError(msg)
      setSyncStatus('error')
      toast.error(msg)
    }
  }, [syncConfig.token, syncConfig.gistId, applyPayload])

  const handleDisconnect = useCallback(() => {
    setSyncConfig({
      token: '',
      gistId: null,
      autoSync: true,
      lastSyncedAt: null,
      lastRemoteUpdatedAt: null,
      githubUser: null,
    })
    setSyncStatus('disconnected')
    setSyncError(null)
    toast('已解除這台裝置的 GitHub 連線（雲端檔案仍保留）')
  }, [])

  // Debounced auto-sync when local data changes
  useEffect(() => {
    if (!hasHydratedRef.current) {
      hasHydratedRef.current = true
      return
    }
    if (skipNextAutoSyncRef.current) {
      skipNextAutoSyncRef.current = false
      return
    }
    if (!syncConfig.token || !syncConfig.autoSync || !syncConfig.gistId) return
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncStatus('offline')
      return
    }

    if (autoSyncTimerRef.current) clearTimeout(autoSyncTimerRef.current)
    autoSyncTimerRef.current = setTimeout(() => {
      void pushGistPayload(syncConfig.token, syncConfig.gistId, currentPayload)
        .then((pushed) => {
          setSyncConfig((prev) => ({
            ...prev,
            gistId: pushed.gistId,
            lastSyncedAt: new Date().toISOString(),
            lastRemoteUpdatedAt: pushed.updatedAt,
          }))
          setSyncStatus('synced')
        })
        .catch(() => {
          setSyncStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error')
        })
    }, 3000)

    return () => {
      if (autoSyncTimerRef.current) clearTimeout(autoSyncTimerRef.current)
    }
  }, [currentPayload, syncConfig.token, syncConfig.autoSync, syncConfig.gistId])

  // JSON Backup export / import
  const handleExportJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(currentPayload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    const datePart = new Date().toISOString().slice(0, 10)
    a.href = url
    a.download = `ltc-backup-${datePart}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('已下載 JSON 備份檔')
  }, [currentPayload])

  const handleImportJson = useCallback(
    (file: File) => {
      const reader = new FileReader()
      reader.onload = () => {
        try {
          const imported = parseImportedBackup(String(reader.result || ''))
          const merged = mergePayloads(currentPayload, imported)
          applyPayload(merged, false)
          toast.success(`已匯入並合併備份（共 ${merged.savedCases.length} 筆個案）`)
        } catch (err) {
          toast.error(err instanceof Error ? err.message : '匯入失敗，請確認檔案是否正確。')
        }
      }
      reader.readAsText(file)
    },
    [currentPayload, applyPayload]
  )

  const handleInstallPwa = useCallback(async () => {
    if (!installPrompt) return
    await installPrompt.prompt()
    const choice = await installPrompt.userChoice
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null)
    }
  }, [installPrompt])

  const closeOnboarding = useCallback(() => {
    markTourSeen()
    setGuideOpen(false)
  }, [])

  const renameTarget = renameTargetId ? savedCases.find((c) => c.id === renameTargetId) : null
  const existingNoteForSave = loadedCase ? savedCases.find((c) => c.id === loadedCase.id)?.note || '' : ''

  const syncDotClass =
    syncStatus === 'synced'
      ? 'bg-emerald-500'
      : syncStatus === 'syncing'
        ? 'bg-[var(--primary)] animate-pulse'
        : syncStatus === 'offline'
          ? 'bg-amber-500'
          : syncStatus === 'error'
            ? 'bg-[var(--danger)]'
            : 'bg-slate-400'

  const syncLabel =
    syncStatus === 'synced'
      ? '已同步'
      : syncStatus === 'syncing'
        ? '同步中'
        : syncStatus === 'offline'
          ? '離線中'
          : syncStatus === 'error'
            ? '同步失敗'
            : syncConfig.token
              ? '待同步'
              : '雲端同步'

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--canvas)] text-[var(--ink)]">
      {/* Crisp Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-col px-4 sm:px-6">
          <div className="flex h-15 items-center justify-between gap-3">
            {/* Brand */}
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)] text-white shadow-xs">
                <Calculator className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <div className="truncate text-[15px] font-bold tracking-tight text-[var(--ink)] sm:text-base">
                  長照 3.0 額度試算
                </div>
              </div>
            </div>

            {/* Desktop/Landscape Tablet Nav */}
            <nav aria-label="主導覽" className="hidden items-center gap-1 rounded-xl bg-[var(--surface-muted)] p-1 lg:flex">
              {NAV_ITEMS.map((nav) => {
                const Icon = nav.icon
                const active = activeView === nav.id
                return (
                  <button
                    key={nav.id}
                    type="button"
                    data-view={nav.id}
                    onClick={() => setActiveView(nav.id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-all cursor-pointer whitespace-nowrap',
                      active
                        ? 'bg-[var(--surface)] text-[var(--primary-ink)] shadow-xs'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{nav.label}</span>
                    {nav.id === 'cases' && (
                      <span
                        className={cn(
                          'ml-0.5 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 font-mono text-[10px] font-bold tabular-nums',
                          active ? 'bg-[var(--primary-soft)] text-[var(--primary-ink)]' : 'bg-[var(--surface)] text-[var(--ink-muted)]'
                        )}
                      >
                        {savedCases.length}
                      </span>
                    )}
                  </button>
                )
              })}
            </nav>

            {/* Right utility actions */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {installPrompt && !isStandalone && (
                <Button
                  variant="soft"
                  size="sm"
                  onClick={() => void handleInstallPwa()}
                  className="hidden h-9 rounded-xl sm:inline-flex"
                >
                  <Download className="h-3.5 w-3.5" />
                  安裝
                </Button>
              )}

              <button
                type="button"
                onClick={() => setSyncDialogOpen(true)}
                aria-label="GitHub 雲端同步"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                {syncStatus === 'syncing' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--primary)]" />
                ) : syncStatus === 'offline' ? (
                  <CloudOff className="h-3.5 w-3.5 text-amber-600" />
                ) : (
                  <Cloud className="h-3.5 w-3.5 text-[var(--primary)]" />
                )}
                <span className={cn('h-1.5 w-1.5 rounded-full', syncDotClass)} />
                <span>{syncLabel}</span>
              </button>

              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                aria-label="使用教學"
                title="快速上手教學"
                className="inline-flex h-9 items-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-2.5 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] cursor-pointer"
              >
                <HelpCircle className="h-4 w-4" />
                <span className="hidden sm:inline">教學</span>
              </button>
            </div>
          </div>

          {/* Portrait Tablet / Narrow Screen Nav row */}
          <nav aria-label="行動導覽" className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-2.5 lg:hidden">
            {NAV_ITEMS.map((nav) => {
              const Icon = nav.icon
              const active = activeView === nav.id
              return (
                <button
                  key={nav.id}
                  type="button"
                  data-view={`mobile-${nav.id}`}
                  onClick={() => setActiveView(nav.id)}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                    active
                      ? 'bg-[var(--primary-soft)] text-[var(--primary-ink)]'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-muted)]'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{nav.label}</span>
                  {nav.id === 'cases' && (
                    <span className="font-mono text-[10px] font-bold opacity-80 tabular-nums">({savedCases.length})</span>
                  )}
                </button>
              )
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {activeView === 'calc' && (
          <CalculatorView
            state={appState}
            itemLibrary={itemLibrary}
            customCategories={customCategories}
            summary={summary}
            loadedCase={loadedCase}
            highlightedItemId={highlightedItemId}
            onUpdateState={updateAppState}
            onChangeQty={handleChangeQty}
            onJumpToItem={handleJumpToItem}
            onSaveCase={() => setSaveDialogOpen(true)}
            onCopySummary={() => void handleCopySummary()}
            onClearAll={handleClearAll}
          />
        )}

        {activeView === 'cases' && (
          <CasesView
            cases={savedCases}
            isSyncConnected={Boolean(syncConfig.token)}
            onRestoreCase={handleRestoreCase}
            onRenameCase={(id) => setRenameTargetId(id)}
            onDeleteCase={handleDeleteCase}
            onNewBlankCalc={handleNewBlankCalc}
            onOpenSync={() => setSyncDialogOpen(true)}
          />
        )}

        {activeView === 'settings' && (
          <SettingsView
            itemLibrary={itemLibrary}
            customCategories={customCategories}
            collapsedGroups={appState.collapsedGroups}
            onToggleGroup={(catId) =>
              updateAppState({
                collapsedGroups: {
                  ...appState.collapsedGroups,
                  [catId]: !appState.collapsedGroups[catId],
                },
              })
            }
            onAddItem={handleAddItem}
            onUpdateItem={handleUpdateItem}
            onDeleteItem={handleDeleteItem}
            onAddCategory={handleAddCategory}
            onDeleteCategory={handleDeleteCategory}
          />
        )}

        {activeView === 'info' && (
          <InfoView
            state={appState}
            syncConfig={syncConfig}
            canInstallPwa={Boolean(installPrompt) && !isStandalone}
            isStandalone={isStandalone}
            onUpdateState={updateAppState}
            onOpenSync={() => setSyncDialogOpen(true)}
            onOpenGuide={() => setGuideOpen(true)}
            onInstallPwa={() => void handleInstallPwa()}
            onResetDefaults={handleResetDefaults}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
          />
        )}
      </main>

      {/* Modals */}
      <SaveCaseDialog
        open={saveDialogOpen}
        onOpenChange={setSaveDialogOpen}
        state={appState}
        summary={summary}
        loadedCase={loadedCase}
        existingNote={existingNoteForSave}
        onConfirm={handleConfirmSaveCase}
      />

      <RenameCaseDialog
        open={Boolean(renameTarget)}
        initialName={renameTarget?.clientName || ''}
        onOpenChange={(open) => {
          if (!open) setRenameTargetId(null)
        }}
        onConfirm={handleRenameCaseConfirm}
      />

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        tone={confirmState.tone}
        confirmLabel={confirmState.confirmLabel}
        onOpenChange={(open) => setConfirmState((prev) => ({ ...prev, open }))}
        onConfirm={confirmState.onConfirm}
      />

      <GitHubSyncDialog
        open={syncDialogOpen}
        onOpenChange={setSyncDialogOpen}
        config={syncConfig}
        status={syncStatus}
        errorMessage={syncError}
        caseCount={savedCases.length}
        onConnect={handleConnectGitHub}
        onSyncNow={() => runSmartSync()}
        onForcePush={handleForcePush}
        onForcePull={handleForcePull}
        onToggleAutoSync={(autoSync) => setSyncConfig((prev) => ({ ...prev, autoSync }))}
        onDisconnect={handleDisconnect}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
      />

      <OnboardingDialog
        open={guideOpen}
        onClose={closeOnboarding}
        onOpenSync={() => setSyncDialogOpen(true)}
      />
    </div>
  )
}
