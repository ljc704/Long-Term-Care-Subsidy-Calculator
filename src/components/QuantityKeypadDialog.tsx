import { useCallback, useEffect, useState } from 'react'
import { Check, Delete, Minus, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { getItemPrice, getItemUnitLabel, isCCodeItem } from '@/lib/calculator'
import { getCategoryStyle } from '@/lib/categoryColors'
import { cn, fmt } from '@/lib/utils'
import type { AppState, CalculationSummary, ServiceItem } from '@/types'

interface QuantityKeypadDialogProps {
  item: ServiceItem | null
  currentQty: number
  state: AppState
  summary: CalculationSummary
  onClose: () => void
  onConfirm: (itemId: string, nextQty: number) => void
}

const KEYPAD_ROWS = [
  ['7', '8', '9'],
  ['4', '5', '6'],
  ['1', '2', '3'],
  ['CLEAR', '0', 'BACK'],
] as const

export function QuantityKeypadDialog({
  item,
  currentQty,
  state,
  summary,
  onClose,
  onConfirm,
}: QuantityKeypadDialogProps) {
  const [value, setValue] = useState(0)
  const [replaceNextDigit, setReplaceNextDigit] = useState(false)

  useEffect(() => {
    if (item) {
      setValue(currentQty)
      setReplaceNextDigit(currentQty > 0)
    }
  }, [item, currentQty])

  const handleDigit = useCallback(
    (digit: string) => {
      setValue((prev) => {
        const base = replaceNextDigit || prev === 0 ? '' : String(prev)
        const nextStr = `${base}${digit}`.slice(0, 3)
        const parsed = parseInt(nextStr, 10)
        return Number.isNaN(parsed) ? 0 : Math.min(999, parsed)
      })
      setReplaceNextDigit(false)
    },
    [replaceNextDigit]
  )

  const handleBackspace = useCallback(() => {
    setReplaceNextDigit(false)
    setValue((prev) => Math.floor(prev / 10))
  }, [])

  const handleClear = useCallback(() => {
    setReplaceNextDigit(false)
    setValue(0)
  }, [])

  const handleDelta = useCallback((delta: number) => {
    setReplaceNextDigit(false)
    setValue((prev) => Math.max(0, Math.min(999, prev + delta)))
  }, [])

  const handleApply = useCallback(() => {
    if (!item) return
    onConfirm(item.itemId, value)
    onClose()
  }, [item, value, onConfirm, onClose])

  useEffect(() => {
    if (!item) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault()
        handleDigit(e.key)
      } else if (e.key === 'Backspace') {
        e.preventDefault()
        handleBackspace()
      } else if (e.key === 'Delete' || e.key === 'c' || e.key === 'C') {
        e.preventDefault()
        handleClear()
      } else if (e.key === 'ArrowUp' || e.key === '+') {
        e.preventDefault()
        handleDelta(1)
      } else if (e.key === 'ArrowDown' || e.key === '-') {
        e.preventDefault()
        handleDelta(-1)
      } else if (e.key === 'Enter') {
        e.preventDefault()
        handleApply()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [item, handleDigit, handleBackspace, handleClear, handleDelta, handleApply])

  if (!item) {
    return (
      <Dialog open={false} onOpenChange={() => onClose()}>
        <DialogContent className="max-w-sm" />
      </Dialog>
    )
  }

  const price = getItemPrice(item, state)
  const unit = getItemUnitLabel(item, state.cCodeMode)
  const isC = isCCodeItem(item)
  const catStyle = getCategoryStyle(item.category)
  const quotaRatio = typeof item.quotaRatio === 'number' ? item.quotaRatio : 1.0
  const selfPayRatio = typeof item.selfPayRatio === 'number' ? item.selfPayRatio : 0.0

  const subtotal = value * price
  const currentQuotaContribution = currentQty * price * quotaRatio
  const nextQuotaContribution = subtotal * quotaRatio
  const projectedRemain = summary.remain + currentQuotaContribution - nextQuotaContribution
  const willExceed = projectedRemain < 0

  return (
    <Dialog open={Boolean(item)} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent
        aria-describedby={undefined}
        className="max-w-[368px] gap-0 p-4"
        data-testid="quantity-keypad-dialog"
      >
        <DialogHeader className="gap-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                'inline-flex items-center rounded-md px-2 py-0.5 font-mono text-xs font-extrabold',
                catStyle.pillActiveBg
              )}
            >
              {item.code}
            </span>
            <span className="font-mono text-sm font-black text-[var(--ink)] tabular-nums">
              ${fmt(price)}/{unit}
            </span>
            {selfPayRatio > 0 && <Badge variant="warn">50%自費</Badge>}
            {isC && item.totalSessions && (
              <Badge variant="neutral">全套 {item.totalSessions} 次</Badge>
            )}
          </div>
          <DialogTitle className="pt-0.5 text-lg font-extrabold leading-snug text-[var(--ink)]">
            {item.name}
          </DialogTitle>
        </DialogHeader>

        {/* Numeric Display */}
        <div className="mt-3 rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] p-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => handleDelta(-1)}
              aria-label="減少一次"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-muted)] active:scale-95 cursor-pointer"
            >
              <Minus className="h-5 w-5" />
            </button>

            <div className="flex flex-1 flex-col items-center">
              <div className="flex items-baseline gap-1">
                <span
                  data-testid="keypad-value"
                  className={cn(
                    'font-mono text-5xl font-black leading-none tracking-tight tabular-nums',
                    value > 0 ? 'text-[var(--primary-ink)]' : 'text-[var(--ink-muted)]'
                  )}
                >
                  {value}
                </span>
                <span className="text-base font-bold text-[var(--ink-secondary)]">{unit}</span>
              </div>
              <div
                data-testid="keypad-subtotal"
                className="mt-1 font-mono text-lg font-black text-[var(--ink)] tabular-nums"
              >
                ${fmt(subtotal)}
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleDelta(1)}
              aria-label="增加一次"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-muted)] active:scale-95 cursor-pointer"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-2.5 flex items-center justify-between border-t border-[var(--line)] pt-2 text-xs font-bold">
            <span className="text-[var(--ink-secondary)]">剩餘額度</span>
            <span
              className={cn(
                'font-mono text-base font-black tabular-nums',
                willExceed ? 'text-[var(--danger)]' : 'text-[var(--primary-ink)]'
              )}
            >
              {willExceed ? `-$${fmt(Math.abs(projectedRemain))}` : `$${fmt(projectedRemain)}`}
            </span>
          </div>
        </div>

        {/* Custom 3x4 Touch Keypad (no +1/+5/+10 clutter) */}
        <div className="mt-2.5 grid grid-cols-3 gap-1.5" role="group" aria-label="自製數字鍵盤">
          {KEYPAD_ROWS.flat().map((key) => {
            if (key === 'CLEAR') {
              return (
                <button
                  key={key}
                  type="button"
                  onClick={handleClear}
                  aria-label="歸零"
                  className="flex h-12 items-center justify-center gap-1 rounded-xl border border-[var(--warn-line)] bg-[var(--warn-soft)] text-sm font-extrabold text-[var(--warn)] hover:opacity-90 active:scale-95 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  歸零
                </button>
              )
            }
            if (key === 'BACK') {
              return (
                <button
                  key={key}
                  type="button"
                  onClick={handleBackspace}
                  aria-label="退格"
                  className="flex h-12 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--surface-muted)] text-[var(--ink)] hover:bg-[var(--line)] active:scale-95 cursor-pointer"
                >
                  <Delete className="h-5 w-5" />
                </button>
              )
            }
            return (
              <button
                key={key}
                type="button"
                data-key={key}
                onClick={() => handleDigit(key)}
                className="flex h-12 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--surface)] font-mono text-2xl font-extrabold text-[var(--ink)] hover:bg-[var(--primary-soft)] active:scale-95 cursor-pointer tabular-nums"
              >
                {key}
              </button>
            )
          })}
        </div>

        {/* Footer confirm actions */}
        <div className="mt-3 flex items-center gap-2">
          {currentQty > 0 ? (
            <Button
              type="button"
              variant="dangerSoft"
              onClick={() => {
                onConfirm(item.itemId, 0)
                onClose()
              }}
              className="h-11 px-3.5 text-sm font-bold"
            >
              <Trash2 className="h-4 w-4" />
              移除
            </Button>
          ) : (
            <Button type="button" variant="outline" onClick={onClose} className="h-11 px-3.5 text-sm font-bold">
              取消
            </Button>
          )}

          <Button
            type="button"
            onClick={handleApply}
            className="h-11 flex-1 rounded-xl text-base font-extrabold"
          >
            <Check className="h-4.5 w-4.5" />
            確認
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
