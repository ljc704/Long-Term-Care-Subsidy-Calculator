import { useRef, useState } from 'react'
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileDown,
  FileUp,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Unlink,
  Upload,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { GITHUB_SIGNUP_URL, GITHUB_TOKEN_CREATE_URL, GITHUB_TOKENS_MANAGE_URL } from '@/lib/githubSync'
import { formatDateTime } from '@/lib/utils'
import type { SyncConfig } from '@/types'

export type SyncStatus = 'disconnected' | 'idle' | 'syncing' | 'synced' | 'offline' | 'error'

interface GitHubSyncDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  config: SyncConfig
  status: SyncStatus
  errorMessage: string | null
  caseCount: number
  onConnect: (token: string) => Promise<void>
  onSyncNow: () => Promise<void>
  onForcePush: () => Promise<void>
  onForcePull: () => Promise<void>
  onToggleAutoSync: (enabled: boolean) => void
  onDisconnect: () => void
  onExportJson: () => void
  onImportJson: (file: File) => void
}

export function GitHubSyncDialog({
  open,
  onOpenChange,
  config,
  status,
  errorMessage,
  caseCount,
  onConnect,
  onSyncNow,
  onForcePush,
  onForcePull,
  onToggleAutoSync,
  onDisconnect,
  onExportJson,
  onImportJson,
}: GitHubSyncDialogProps) {
  const [tokenInput, setTokenInput] = useState('')
  const [showToken, setShowToken] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const isConnected = Boolean(config.token)
  const isBusy = status === 'syncing'

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!tokenInput.trim()) return
    await onConnect(tokenInput.trim())
    setTokenInput('')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <DialogTitle className="flex items-center gap-2">
              <Cloud className="h-5 w-5 text-[var(--primary)]" />
              GitHub 雲端同步
            </DialogTitle>
            {status === 'synced' && isConnected && (
              <Badge variant="primary">
                <CheckCircle2 className="h-3 w-3" />
                已連線並同步
              </Badge>
            )}
            {status === 'offline' && (
              <Badge variant="warn">
                <CloudOff className="h-3 w-3" />
                目前離線
              </Badge>
            )}
            {status === 'syncing' && (
              <Badge variant="primary">
                <Loader2 className="h-3 w-3 animate-spin" />
                同步中…
              </Badge>
            )}
          </div>
          <DialogDescription>
            把個案紀錄與自訂費率存在您自己的免費 GitHub 私人雲端（Secret Gist），電腦和平板都能互通。
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 flex flex-col gap-5">
          {errorMessage && (
            <div className="rounded-xl border border-[var(--danger-line)] bg-[var(--danger-soft)] px-4 py-3 text-xs font-medium leading-relaxed text-[var(--danger)]">
              {errorMessage}
            </div>
          )}

          {isConnected ? (
            /* Connected state */
            <div className="flex flex-col gap-4">
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-subtle)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs text-[var(--ink-muted)]">已連線帳號</div>
                    <div className="mt-0.5 text-sm font-bold text-[var(--ink)]">
                      {config.githubUser || 'GitHub 使用者'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-[var(--ink-muted)]">上次同步時間</div>
                    <div className="mt-0.5 font-mono text-xs font-semibold text-[var(--ink)] tabular-nums">
                      {config.lastSyncedAt ? formatDateTime(new Date(config.lastSyncedAt)) : '尚未同步'}
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-3 text-xs text-[var(--ink-secondary)]">
                  <span>本機目前共 {caseCount} 筆個案紀錄</span>
                  <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                    私人檔：{config.gistId ? `${config.gistId.slice(0, 8)}…` : '將於首次同步建立'}
                  </span>
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[var(--line)] px-4 py-3">
                <div>
                  <div className="text-sm font-semibold text-[var(--ink)]">自動同步</div>
                  <div className="text-xs text-[var(--ink-muted)]">有修改資料時，數秒後自動上傳到雲端</div>
                </div>
                <Switch checked={config.autoSync} onCheckedChange={onToggleAutoSync} aria-label="自動同步" />
              </label>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <Button onClick={onSyncNow} disabled={isBusy} className="sm:col-span-3" size="lg">
                  {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                  立即智能同步（自動合併兩邊資料）
                </Button>
                <Button variant="outline" size="sm" onClick={onForcePush} disabled={isBusy} className="sm:col-span-1 h-9">
                  <Upload className="h-3.5 w-3.5" />
                  本機覆蓋雲端
                </Button>
                <Button variant="outline" size="sm" onClick={onForcePull} disabled={isBusy} className="sm:col-span-1 h-9">
                  <Download className="h-3.5 w-3.5" />
                  雲端覆蓋本機
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onDisconnect}
                  disabled={isBusy}
                  className="sm:col-span-1 h-9 hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                >
                  <Unlink className="h-3.5 w-3.5" />
                  解除這台連線
                </Button>
              </div>

              <div className="rounded-xl bg-[var(--surface-muted)]/60 px-4 py-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                <b className="text-[var(--ink)]">換平板或另一台電腦使用？</b>
                只要在另一台裝置打開本網頁、點「雲端同步」，貼上同一組通行碼就能自動抓回所有個案。若想撤銷通行碼，可到{' '}
                <a
                  href={GITHUB_TOKENS_MANAGE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-[var(--primary-ink)] underline underline-offset-2"
                >
                  GitHub 通行碼管理頁
                </a>{' '}
                刪除。
              </div>
            </div>
          ) : (
            /* Ultra-simple 3-step guide */
            <div className="flex flex-col gap-3.5">
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-subtle)] p-4">
                <div className="mb-3 text-xs font-bold text-[var(--primary-ink)]">第一次設定只要 3 個步驟（約 1 分鐘）</div>

                <ol className="flex flex-col gap-3.5 text-sm">
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-xs font-bold text-white">
                      1
                    </span>
                    <div className="flex flex-1 flex-col gap-1.5">
                      <div className="font-bold text-[var(--ink)]">打開 GitHub 取得專屬通行碼</div>
                      <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                        我們已經幫您勾好需要的權限（只會存取私人備份檔 <code>gist</code>）。
                        點下方按鈕登入後，把頁面拉到最下面按綠色 <b>Generate token</b> 即可。
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <Button asChild size="sm" variant="soft">
                          <a href={GITHUB_TOKEN_CREATE_URL} target="_blank" rel="noreferrer">
                            前往建立通行碼
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </Button>
                        <a
                          href={GITHUB_SIGNUP_URL}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-medium text-[var(--ink-muted)] underline underline-offset-2 hover:text-[var(--ink)]"
                        >
                          還沒有免費 GitHub 帳號？
                        </a>
                      </div>
                      <p className="text-[11px] text-[var(--ink-muted)]">
                        小提示：<b>Expiration</b> 可選 <b>No expiration</b> 或 <b>1 year</b>，之後不用一直重設。
                      </p>
                    </div>
                  </li>

                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-xs font-bold text-white">
                      2
                    </span>
                    <div>
                      <div className="font-bold text-[var(--ink)]">複製那串英數字密碼</div>
                      <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                        頁面會顯示一串 <code>ghp_</code> 開頭的密碼，點複製圖示（關閉頁面後不會再顯示）。
                      </p>
                    </div>
                  </li>

                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-xs font-bold text-white">
                      3
                    </span>
                    <form onSubmit={handleConnect} className="flex flex-1 flex-col gap-2">
                      <div className="font-bold text-[var(--ink)]">貼到下面，按下「連線並同步」</div>
                      <div className="relative">
                        <Input
                          type={showToken ? 'text' : 'password'}
                          value={tokenInput}
                          onChange={(e) => setTokenInput(e.target.value)}
                          placeholder="貼上 ghp_ 開頭的通行碼"
                          className="pr-10 font-mono text-xs"
                          aria-label="GitHub 通行碼"
                          autoComplete="off"
                        />
                        <button
                          type="button"
                          onClick={() => setShowToken((v) => !v)}
                          aria-label={showToken ? '隱藏通行碼' : '顯示通行碼'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                        >
                          {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      <Button type="submit" disabled={!tokenInput.trim() || isBusy} className="w-full">
                        {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Cloud className="h-4 w-4" />}
                        連線並立即同步
                      </Button>
                    </form>
                  </li>
                </ol>
              </div>

              <div className="flex items-start gap-2 rounded-xl bg-[var(--primary-soft)]/60 px-3.5 py-2.5 text-xs leading-relaxed text-[var(--primary-ink)]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  您的通行碼只會保存在<b>這台裝置的瀏覽器裡</b>，不會傳送到任何第三方伺服器，也不會讀取您的其他 GitHub 專案。
                </span>
              </div>
            </div>
          )}

          {/* Offline JSON backup fallback */}
          <div className="flex flex-col gap-2.5 border-t border-[var(--line)] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-xs font-bold text-[var(--ink)]">不用 GitHub？改用檔案備份</div>
              <div className="text-[11px] text-[var(--ink-muted)]">匯出成 .json 檔，可用 LINE 或 AirDrop 傳到別台裝置匯入</div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={onExportJson}>
                <FileDown className="h-3.5 w-3.5" />
                匯出備份
              </Button>
              <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                <FileUp className="h-3.5 w-3.5" />
                匯入備份
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) onImportJson(file)
                  e.target.value = ''
                }}
              />
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
