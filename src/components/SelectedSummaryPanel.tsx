import { BookmarkCheck, Copy, RotateCcw, Trash2, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { getItemUnitLabel } from '@/lib/calculator'
import { getCategoryStyle } from '@/lib/categoryColors'
import { cn, fmt } from '@/lib/utils'
import type { ActiveCaseRef, AppState, CalculationSummary, ServiceItem } from '@/types'

interface SelectedSummaryPanelProps {
  state: AppState
  summary: CalculationSummary
  loadedCase: ActiveCaseRef | null
  onChangeQty: (itemId: string, nextQty: number) => void
  onOpenKeypad: (item: ServiceItem) => void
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
  onOpenKeypad,
  onSaveCase,
  onCopySummary,
  onClearAll,
  onCloseDrawer,
}: SelectedSummaryPanelProps) {
  return (
    <div className="flex h-full flex-col bg-[var(--surface)] xl:rounded-2xl xl:border xl:border-[var(--line)] xl:shadow-xs">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-[var(--line)] px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-extrabold text-[var(--ink)]">已選項目清單</h2>
            <Badge
              variant={summary.selectedItems.length > 0 ? 'primary' : 'neutral'}
              className="font-mono text-xs font-extrabold tabular-nums"
            >
              {summary.selectedItems.length} 項
            </Badge>
          </div>
          {loadedCase && (
            <div className="mt-1 inline-flex max-w-full items-center gap-1.5 rounded-full bg-[var(--primary-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--primary-ink)]">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--primary)]" />
              <span className="truncate">編輯中：{loadedCase.clientName}</span>
            </div>
          )}
        </div>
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

      {/* Selected list */}
      <div className="flex-1 overflow-y-auto px-2.5 py-2.5">
        {summary.selectedItems.length === 0 ? (
          <div className="flex h-full min-h-[160px] flex-col items-center justify-center px-4 text-center">
            <div className="mb-2.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--primary-soft)] text-[var(--primary)]">
              <BookmarkCheck className="h-6 w-6" />
            </div>
            <p className="text-base font-bold text-[var(--ink)]">尚未選擇服務項目</p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
              點擊左側任一服務卡片，用數字鍵盤輸入本月次數即可。
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {summary.selectedItems.map((line) => {
              const unit = getItemUnitLabel(line.item, state.cCodeMode)
              const catStyle = getCategoryStyle(line.item.category)

              return (
                <div
                  key={line.item.itemId}
                  onClick={() => {
                    onCloseDrawer?.()
                    onOpenKeypad(line.item)
                  }}
                  title="點擊以鍵盤修改次數"
                  className="group flex items-center justify-between gap-2 rounded-xl border border-[var(--line)]/70 bg-[var(--surface-subtle)]/70 px-2.5 py-2 transition-colors hover:border-[var(--primary)]/50 hover:bg-[var(--primary-soft)]/45 cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          'shrink-0 whitespace-nowrap rounded px-1.5 py-0.5 font-mono text-[11px] font-extrabold leading-none',
                          catStyle.selectedCodeBg
                        )}
                      >
                        {line.item.code}
                      </span>
                      {line.selfPayPart > 0 && (
                        <span className="shrink-0 whitespace-nowrap rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                          自費 ${fmt(line.selfPayPart)}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 truncate text-[13.5px] font-bold text-[var(--ink)]">{line.item.name}</div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="rounded-lg bg-[var(--surface)] px-2 py-1 font-mono text-[13px] font-extrabold text-[var(--primary-ink)] ring-1 ring-[var(--line)] tabular-nums">
                      ×{line.qty}
                      {unit}
                    </span>

                    <span className="min-w-[64px] text-right font-mono text-[15px] font-black text-[var(--ink)] tabular-nums">
                      ${fmt(line.subtotal)}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onChangeQty(line.item.itemId, 0)
                      }}
                      aria-label={`移除 ${line.item.name}`}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Totals & Actions */}
      <div className="border-t border-[var(--line)] bg-[var(--surface-subtle)] p-3.5 xl:rounded-b-2xl pb-safe">
        <div className="mb-3 flex flex-col gap-1.5 text-sm">
          <div className="flex items-center justify-between text-[var(--ink-secondary)]">
            <span className="font-semibold">{summary.exceededQuota > 0 ? '已超出額度' : '剩餘額度'}</span>
            <span
              className="font-mono text-base font-black tabular-nums"
              style={{ color: summary.exceededQuota > 0 ? 'var(--danger)' : 'var(--primary-ink)' }}
            >
              {summary.exceededQuota > 0 ? `-$${fmt(summary.exceededQuota)}` : `$${fmt(summary.remain)}`}
            </span>
          </div>
          <div className="flex items-center justify-between text-[var(--ink-secondary)]">
            <span className="font-semibold">
              預估自付 <span className="text-xs text-[var(--ink-muted)]">({summary.identityBadge})</span>
            </span>
            <span className="font-mono text-lg font-black text-[var(--accent-warm-ink)] tabular-nums">
              ${fmt(summary.totalUserPay)}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Button onClick={onSaveCase} className="h-11 w-full rounded-xl text-sm font-extrabold" size="lg">
            <BookmarkCheck className="h-4.5 w-4.5" />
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
