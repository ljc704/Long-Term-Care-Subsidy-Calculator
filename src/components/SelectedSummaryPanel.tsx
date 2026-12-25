import { useState } from 'react'
import { BookmarkCheck, Copy, RotateCcw, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { getItemUnitLabel } from '@/lib/calculator'
import { fmt } from '@/lib/utils'
import type { ActiveCaseRef, AppState, CalculationSummary } from '@/types'

interface SelectedSummaryPanelProps {
  state: AppState
  summary: CalculationSummary
  loadedCase: ActiveCaseRef | null
  onChangeQty: (itemId: string, nextQty: number) => void
  onJumpToItem: (itemId: string) => void
  onSaveCase: () => void
  onCopySummary: () => void
  onClearAll: () => void
  onCloseDrawer?: () => void
}

export function SelectedSummaryPanel({
  state,
  summary,
  loadedCase,
  onChangeQty,
  onJumpToItem,
  onSaveCase,
  onCopySummary,
  onClearAll,
  onCloseDrawer,
}: SelectedSummaryPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')

  const startEdit = (itemId: string, qty: number) => {
    setEditingId(itemId)
    setDraft(String(qty))
  }

  const commitEdit = (itemId: string) => {
    const parsed = parseInt(draft.trim(), 10)
    onChangeQty(itemId, Number.isNaN(parsed) || parsed < 0 ? 0 : Math.min(999, parsed))
    setEditingId(null)
  }

  return (
    <div className="flex h-full flex-col bg-[var(--surface)] lg:rounded-2xl lg:border lg:border-[var(--line)] lg:shadow-xs">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[var(--line)] px-5 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-[var(--ink)]">已選項目</h2>
            <Badge variant={summary.selectedItems.length > 0 ? 'primary' : 'neutral'} className="font-mono tabular-nums">
              {summary.selectedItems.length} 項
            </Badge>
          </div>
          {loadedCase && (
            <div className="mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded-full bg-[var(--primary-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--primary-ink)]">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--primary)]" />
              <span className="truncate">編輯中：{loadedCase.clientName}</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-1">
          {onCloseDrawer && (
            <button
              type="button"
              onClick={onCloseDrawer}
              aria-label="關閉清單"
              className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      {/* Selected list */}
      <div className="flex-1 overflow-y-auto px-3 py-3 lg:max-h-[calc(100dvh-290px)]">
        {summary.selectedItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--surface-muted)] text-[var(--ink-muted)]">
              <BookmarkCheck className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-[var(--ink)]">尚未選擇服務項目</p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
              點擊任一張服務卡片，直接輸入本月次數就會出現在這裡。
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {summary.selectedItems.map((line) => {
              const unit = getItemUnitLabel(line.item, state.cCodeMode)
              const isEditing = editingId === line.item.itemId

              return (
                <div
                  key={line.item.itemId}
                  onClick={() => {
                    onJumpToItem(line.item.itemId)
                    onCloseDrawer?.()
                  }}
                  className="group flex items-center justify-between gap-2 rounded-xl border border-transparent px-3 py-2.5 transition-colors hover:border-[var(--line)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] font-bold text-[var(--primary-ink)]">{line.item.code}</span>
                      {line.selfPayPart > 0 && (
                        <span className="rounded bg-[var(--warn-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--warn)]">
                          自費 ${fmt(line.selfPayPart)}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 truncate text-xs font-medium text-[var(--ink)]">{line.item.name}</div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {isEditing ? (
                      <input
                        type="number"
                        min={0}
                        max={999}
                        inputMode="numeric"
                        autoFocus
                        value={draft}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setDraft(e.target.value)}
                        onBlur={() => commitEdit(line.item.itemId)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            commitEdit(line.item.itemId)
                          } else if (e.key === 'Escape') {
                            e.preventDefault()
                            setEditingId(null)
                          }
                        }}
                        className="h-7 w-14 rounded-md border border-[var(--primary)] bg-[var(--surface)] px-1.5 text-center font-mono text-xs font-bold tabular-nums focus:outline-none"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          startEdit(line.item.itemId, line.qty)
                        }}
                        title="點擊修改次數"
                        className="rounded-md bg-[var(--surface-muted)] px-2 py-1 font-mono text-xs font-bold text-[var(--ink)] transition-colors hover:bg-[var(--primary-soft)] hover:text-[var(--primary-ink)] tabular-nums cursor-pointer"
                      >
                        ×{line.qty}
                        {unit}
                      </button>
                    )}

                    <span className="w-[62px] text-right font-mono text-xs font-bold text-[var(--ink)] tabular-nums">
                      ${fmt(line.subtotal)}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onChangeQty(line.item.itemId, 0)
                      }}
                      aria-label={`移除 ${line.item.name}`}
                      className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] transition-colors hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Totals & Actions */}
      <div className="border-t border-[var(--line)] bg-[var(--surface-subtle)]/70 p-4 lg:rounded-b-2xl pb-safe">
        <div className="mb-3 flex flex-col gap-1.5 text-xs">
          <div className="flex items-center justify-between text-[var(--ink-secondary)]">
            <span>{summary.exceededQuota > 0 ? '已超出補助額度' : '補助剩餘額度'}</span>
            <span
              className="font-mono font-bold tabular-nums"
              style={{ color: summary.exceededQuota > 0 ? 'var(--danger)' : 'var(--primary-ink)' }}
            >
              {summary.exceededQuota > 0 ? `-$${fmt(summary.exceededQuota)}` : `$${fmt(summary.remain)}`}
            </span>
          </div>
          <div className="flex items-center justify-between text-[var(--ink-secondary)]">
            <span>本月服務總額</span>
            <span className="font-mono font-bold text-[var(--ink)] tabular-nums">${fmt(summary.totalBilled)}</span>
          </div>
          <div className="flex items-center justify-between text-[var(--ink-secondary)]">
            <span>
              預估民眾自付 <span className="text-[var(--ink-muted)]">({summary.identityBadge})</span>
            </span>
            <span className="font-mono text-sm font-bold text-[var(--ink)] tabular-nums">
              ${fmt(summary.totalUserPay)}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Button onClick={onSaveCase} className="w-full" size="lg">
            <BookmarkCheck className="h-4 w-4" />
            儲存個案紀錄
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" onClick={onCopySummary} disabled={summary.selectedItems.length === 0}>
              <Copy className="h-3.5 w-3.5" />
              複製摘要
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearAll}
              disabled={summary.selectedItems.length === 0 && !loadedCase}
              className="hover:text-[var(--danger)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              清空重算
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
