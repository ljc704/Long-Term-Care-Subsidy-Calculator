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
    <div className="flex h-full flex-col bg-[var(--surface)] xl:rounded-xl xl:border xl:border-[var(--line)]">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--line)] px-3 py-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <h2 className="text-sm font-extrabold text-[var(--ink)]">已選項目</h2>
          <Badge
            variant={summary.selectedItems.length > 0 ? 'primary' : 'neutral'}
            className="font-mono text-xs font-extrabold tabular-nums"
          >
            {summary.selectedItems.length}
          </Badge>
          {loadedCase && (
            <span className="truncate rounded-full bg-[var(--primary-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--primary-ink)]">
              {loadedCase.clientName}
            </span>
          )}
        </div>
        {onCloseDrawer && (
          <button
            type="button"
            onClick={onCloseDrawer}
            aria-label="關閉清單"
            className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        )}
      </div>

      {/* Selected list */}
      <div className="flex-1 overflow-y-auto px-2 py-2">
        {summary.selectedItems.length === 0 ? (
          <div className="flex h-full min-h-[120px] items-center justify-center text-xs font-semibold text-[var(--ink-muted)]">
            點擊項目輸入次數
          </div>
        ) : (
          <div className="flex flex-col gap-1">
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
                  className="flex items-center justify-between gap-1.5 rounded-lg border border-[var(--line)]/70 bg-[var(--surface-subtle)] px-2 py-1.5 hover:border-[var(--primary)]/50 hover:bg-[var(--primary-soft)]/50 cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <span
                        className={cn(
                          'shrink-0 whitespace-nowrap rounded px-1.5 py-0.5 font-mono text-[11px] font-extrabold leading-none',
                          catStyle.pillActiveBg
                        )}
                      >
                        {line.item.code}
                      </span>
                      {line.selfPayPart > 0 && (
                        <span className="shrink-0 whitespace-nowrap rounded bg-[var(--warn-soft)] px-1 py-0.5 text-[10px] font-bold text-[var(--warn)]">
                          自費${fmt(line.selfPayPart)}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 truncate text-[13px] font-bold text-[var(--ink)]">{line.item.name}</div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <span className="rounded bg-[var(--surface)] px-1.5 py-0.5 font-mono text-xs font-extrabold text-[var(--primary-ink)] ring-1 ring-[var(--line)] tabular-nums">
                      ×{line.qty}
                      {unit}
                    </span>

                    <span className="min-w-[56px] text-right font-mono text-sm font-black text-[var(--ink)] tabular-nums">
                      ${fmt(line.subtotal)}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onChangeQty(line.item.itemId, 0)
                      }}
                      aria-label={`移除 ${line.item.name}`}
                      className="flex h-6 w-6 items-center justify-center rounded text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer"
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

      {/* Compact Footer */}
      <div className="border-t border-[var(--line)] bg-[var(--surface-subtle)] p-2.5 xl:rounded-b-xl pb-safe">
        <div className="mb-2 flex items-center justify-between text-xs font-bold">
          <span className="text-[var(--ink-secondary)]">
            {summary.exceededQuota > 0 ? '超出額度' : '剩餘'}{' '}
            <b
              className="font-mono text-sm font-black tabular-nums"
              style={{ color: summary.exceededQuota > 0 ? 'var(--danger)' : 'var(--primary-ink)' }}
            >
              {summary.exceededQuota > 0 ? `-$${fmt(summary.exceededQuota)}` : `$${fmt(summary.remain)}`}
            </b>
          </span>
          <span className="text-[var(--ink-secondary)]">
            自付{' '}
            <b className="font-mono text-base font-black text-[var(--accent-warm-ink)] tabular-nums">
              ${fmt(summary.totalUserPay)}
            </b>
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <Button onClick={onSaveCase} className="h-9.5 w-full rounded-lg text-sm font-extrabold">
            <BookmarkCheck className="h-4 w-4" />
            儲存個案
          </Button>
          <div className="grid grid-cols-2 gap-1.5">
            <Button variant="outline" size="sm" onClick={onCopySummary} disabled={summary.selectedItems.length === 0} className="h-8">
              <Copy className="h-3.5 w-3.5" />
              複製摘要
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearAll}
              disabled={summary.selectedItems.length === 0 && !loadedCase}
              className="h-8 hover:text-[var(--danger)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              清空
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
