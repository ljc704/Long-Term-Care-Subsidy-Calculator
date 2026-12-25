import { useMemo, useState } from 'react'
import { FolderOpen, Pencil, Plus, Search, Trash2, UploadCloud, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { IDENTITIES } from '@/data/defaults'
import { fmt } from '@/lib/utils'
import type { CaseRecord } from '@/types'

interface CasesViewProps {
  cases: CaseRecord[]
  isSyncConnected: boolean
  onRestoreCase: (caseId: string) => void
  onRenameCase: (caseId: string) => void
  onDeleteCase: (caseId: string) => void
  onNewBlankCalc: () => void
  onOpenSync: () => void
}

export function CasesView({
  cases,
  isSyncConnected,
  onRestoreCase,
  onRenameCase,
  onDeleteCase,
  onNewBlankCalc,
  onOpenSync,
}: CasesViewProps) {
  const [searchTerm, setSearchTerm] = useState('')

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    if (!q) return cases
    return cases.filter((c) => {
      if (c.clientName.toLowerCase().includes(q)) return true
      if ((c.note || '').toLowerCase().includes(q)) return true
      return (c.selectedSnapshot || []).some(
        (s) => (s.code || '').toLowerCase().includes(q) || (s.name || '').toLowerCase().includes(q)
      )
    })
  }, [cases, searchTerm])

  return (
    <div className="w-full px-3 pb-10 pt-4 sm:px-5">
      <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 shadow-2xs md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--ink)]">個案紀錄庫</h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            已儲存 <span className="font-mono text-base font-black text-[var(--primary-ink)] tabular-nums">{cases.length}</span> 筆紀錄，點「載入此試算」即可完整還原等級、身分與所有項目。
          </p>
        </div>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="搜尋姓名、備註或代碼..."
              className="pl-9 pr-8"
              aria-label="搜尋個案紀錄"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="清除搜尋"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <Button variant="outline" onClick={onOpenSync}>
            <UploadCloud className="h-4 w-4" />
            {isSyncConnected ? '雲端同步' : '開啟雲端同步'}
          </Button>
          <Button onClick={onNewBlankCalc}>
            <Plus className="h-4 w-4" />
            新空白試算
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--line-strong)] bg-[var(--surface)] px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-muted)] text-[var(--ink-muted)]">
            <FolderOpen className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-[var(--ink)]">
            {cases.length === 0 ? '尚無儲存的個案紀錄' : '找不到符合搜尋條件的個案'}
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-[var(--ink-muted)]">
            {cases.length === 0
              ? '到「額度試算」選擇服務與次數後，按下「儲存個案紀錄」，就能隨時在這裡快速叫出。'
              : '試著更換關鍵字或清除搜尋條件。'}
          </p>
          <Button variant="soft" className="mt-5" onClick={cases.length === 0 ? onNewBlankCalc : () => setSearchTerm('')}>
            {cases.length === 0 ? '前往額度試算' : '清除搜尋'}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((record) => {
            const identity = IDENTITIES[record.identityType] || IDENTITIES.NORMAL
            const count = record.itemCount || record.selectedSnapshot?.length || 0

            return (
              <article
                key={record.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-2xs transition-shadow hover:shadow-sm"
              >
                <div className="flex flex-col gap-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-bold text-[var(--ink)]">{record.clientName}</h2>
                      <p className="mt-0.5 font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                        {record.savedAt}
                      </p>
                    </div>
                    <Badge variant="primary">CMS 第 {record.cmsLevel} 級</Badge>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="neutral">{identity.label}</Badge>
                    {record.foreignWorker && <Badge variant="warn">外籍看護 30%</Badge>}
                    <Badge variant="outline">{record.cCodeMode === 'FULL' ? 'C碼整包' : 'C碼拆堂'}</Badge>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-[var(--surface-subtle)] p-3 text-center">
                    <div>
                      <div className="text-[11px] text-[var(--ink-muted)]">核定總額</div>
                      <div className="mt-0.5 font-mono text-sm font-bold text-[var(--ink)] tabular-nums">
                        ${fmt(record.totalBilled)}
                      </div>
                    </div>
                    <div className="border-x border-[var(--line)]">
                      <div className="text-[11px] text-[var(--ink-muted)]">預估自付</div>
                      <div className="mt-0.5 font-mono text-sm font-bold text-[var(--primary-ink)] tabular-nums">
                        ${fmt(record.totalUserPay)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[var(--ink-muted)]">已選項目</div>
                      <div className="mt-0.5 font-mono text-sm font-bold text-[var(--ink)] tabular-nums">{count} 項</div>
                    </div>
                  </div>

                  {record.note && (
                    <p className="rounded-lg bg-[var(--surface-muted)]/60 px-3 py-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {record.note}
                    </p>
                  )}

                  {record.selectedSnapshot?.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {record.selectedSnapshot.slice(0, 8).map((s) => (
                        <span
                          key={`${record.id}-${s.itemId}`}
                          className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--ink-secondary)] tabular-nums"
                        >
                          {s.code} ×{s.qty}
                        </span>
                      ))}
                      {record.selectedSnapshot.length > 8 && (
                        <span className="rounded-md px-1.5 py-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                          +{record.selectedSnapshot.length - 8} 項
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--ink-muted)]">未選取任何項目</p>
                  )}
                </div>

                <div className="flex items-center gap-2 border-t border-[var(--line)] pt-3.5">
                  <Button size="sm" className="flex-1 h-9 rounded-xl" onClick={() => onRestoreCase(record.id)}>
                    載入此試算
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9 rounded-xl"
                    onClick={() => onRenameCase(record.id)}
                    aria-label={`重新命名 ${record.clientName}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    改名
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-9 w-9 rounded-xl px-0 hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                    onClick={() => onDeleteCase(record.id)}
                    aria-label={`刪除 ${record.clientName}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
