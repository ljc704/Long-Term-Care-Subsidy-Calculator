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
    <div className="w-full px-2.5 pb-8 pt-2.5 sm:px-4">
      <div className="mb-3 flex flex-col gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2">
          <h1 className="text-base font-extrabold tracking-tight text-[var(--ink)]">個案紀錄</h1>
          <Badge variant="primary" className="font-mono text-xs font-extrabold tabular-nums">
            {cases.length} 筆
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="relative flex-1 sm:w-52 sm:flex-none">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="搜尋姓名、備註或代碼"
              className="h-8.5 pl-8 pr-7 text-xs"
              aria-label="搜尋個案紀錄"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="清除搜尋"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <Button variant="outline" size="sm" onClick={onOpenSync} className="h-8.5">
            <UploadCloud className="h-3.5 w-3.5" />
            雲端同步
          </Button>
          <Button size="sm" onClick={onNewBlankCalc} className="h-8.5">
            <Plus className="h-3.5 w-3.5" />
            新增試算
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--line-strong)] bg-[var(--surface)] px-6 py-12 text-center">
          <FolderOpen className="mb-2 h-8 w-8 text-[var(--ink-muted)]" />
          <h2 className="text-sm font-bold text-[var(--ink)]">
            {cases.length === 0 ? '尚無個案紀錄' : '查無符合紀錄'}
          </h2>
          <Button variant="soft" size="sm" className="mt-3" onClick={cases.length === 0 ? onNewBlankCalc : () => setSearchTerm('')}>
            {cases.length === 0 ? '開始試算' : '清除搜尋'}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {filtered.map((record) => {
            const identity = IDENTITIES[record.identityType] || IDENTITIES.NORMAL
            const count = record.itemCount || record.selectedSnapshot?.length || 0

            return (
              <article
                key={record.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 shadow-2xs transition-colors hover:border-[var(--line-strong)]"
              >
                <div className="flex flex-col gap-2">
                  {/* Compact title + CMS level */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate text-[15px] font-extrabold leading-tight text-[var(--ink)]">
                        {record.clientName}
                      </h2>
                      <p className="mt-0.5 font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                        {record.savedAt}
                      </p>
                    </div>
                    <Badge variant="primary" className="shrink-0 text-[11px]">
                      CMS {record.cmsLevel} 級
                    </Badge>
                  </div>

                  {/* Inline tags */}
                  <div className="flex flex-wrap gap-1">
                    <Badge variant="neutral" className="px-1.5 py-0 text-[11px]">
                      {identity.label}
                    </Badge>
                    {record.foreignWorker && (
                      <Badge variant="warn" className="px-1.5 py-0 text-[11px]">
                        外籍看護
                      </Badge>
                    )}
                    <Badge variant="outline" className="px-1.5 py-0 text-[11px]">
                      {record.cCodeMode === 'FULL' ? '整包' : '拆堂'}
                    </Badge>
                  </div>

                  {/* Compact numbers strip */}
                  <div className="grid grid-cols-3 divide-x divide-[var(--line)] rounded-lg bg-[var(--surface-subtle)] py-1.5 text-center">
                    <div className="px-1">
                      <div className="text-[10px] font-semibold text-[var(--ink-muted)]">核定</div>
                      <div className="font-mono text-sm font-black text-[var(--ink)] tabular-nums">
                        ${fmt(record.totalBilled)}
                      </div>
                    </div>
                    <div className="px-1">
                      <div className="text-[10px] font-semibold text-[var(--ink-muted)]">自付</div>
                      <div className="font-mono text-sm font-black text-[var(--accent-warm-ink)] tabular-nums">
                        ${fmt(record.totalUserPay)}
                      </div>
                    </div>
                    <div className="px-1">
                      <div className="text-[10px] font-semibold text-[var(--ink-muted)]">項目</div>
                      <div className="font-mono text-sm font-black text-[var(--ink)] tabular-nums">{count}項</div>
                    </div>
                  </div>

                  {record.note && (
                    <p className="truncate rounded-md bg-[var(--surface-muted)]/60 px-2 py-1 text-xs text-[var(--ink-secondary)]">
                      {record.note}
                    </p>
                  )}

                  {record.selectedSnapshot?.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {record.selectedSnapshot.slice(0, 6).map((s) => (
                        <span
                          key={`${record.id}-${s.itemId}`}
                          className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[var(--ink-secondary)] tabular-nums"
                        >
                          {s.code}×{s.qty}
                        </span>
                      ))}
                      {record.selectedSnapshot.length > 6 && (
                        <span className="px-1 text-[11px] font-semibold text-[var(--ink-muted)]">
                          +{record.selectedSnapshot.length - 6}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 border-t border-[var(--line)] pt-2">
                  <Button size="sm" className="h-8 flex-1 rounded-lg text-xs font-extrabold" onClick={() => onRestoreCase(record.id)}>
                    載入
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 rounded-lg px-2.5 text-xs"
                    onClick={() => onRenameCase(record.id)}
                    aria-label={`重新命名 ${record.clientName}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    改名
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 rounded-lg px-0 hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                    onClick={() => onDeleteCase(record.id)}
                    aria-label={`刪除 ${record.clientName}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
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
