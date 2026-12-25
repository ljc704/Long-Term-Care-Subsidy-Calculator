import { useCallback, useEffect, useState } from 'react'
import { Check, Delete, Minus, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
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

  const handleDigit = useCallback((digit: string) => {
    setValue((prev) => {
      const base = replaceNextDigit || prev === 0 ? '' : String(prev)
      const nextStr = `${base}${digit}`.slice(0, 3)
      const parsed = parseInt(nextStr, 10)
      return Number.isNaN(parsed) ? 0 : Math.min(999, parsed)
    })
    setReplaceNextDigit(false)
  }, [replaceNextDigit])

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

  // Support physical keyboard typing in addition to the on-screen custom keypad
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
        <DialogContent className="max-w-md" />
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
      <DialogContent className="max-w-[440px] gap-0 p-5 sm:p-6" data-testid="quantity-keypad-dialog">
        <DialogHeader className="gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                'inline-flex items-center rounded-lg px-2.5 py-0.5 font-mono text-sm font-extrabold tracking-tight',
                catStyle.selectedCodeBg
              )}
            >
              {item.code}
            </span>
            <span className="font-mono text-base font-extrabold text-[var(--ink)] tabular-nums">
              ${fmt(price)} / {unit}
            </span>
            {selfPayRatio > 0 && <Badge variant="warn">50%額度 + 50%自費</Badge>}
            {item.dynamic && <Badge variant="neutral">CMS 第 {state.cmsLevel} 級</Badge>}
          </div>
          <DialogTitle className="pt-1 text-xl font-extrabold leading-snug text-[var(--ink)]">
            {item.name}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {isC && state.cCodeMode === 'SPLIT' && item.totalSessions
              ? `C 碼單月拆堂：單堂 $${fmt(price)}（全套 ${item.totalSessions} 次共 $${fmt(item.unitPrice)}）`
              : isC && state.cCodeMode === 'FULL' && item.totalSessions
                ? `C 碼整包登錄：整組 $${fmt(item.unitPrice)}（含 ${item.totalSessions} 次）`
                : '點擊下方鍵盤或直接用鍵盤輸入本月次數'}
          </DialogDescription>
        </DialogHeader>

        {/* Big Numeric Display */}
        <div className="mt-4 rounded-2xl border-2 border-[var(--line)] bg-[var(--surface-subtle)] p-4">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => handleDelta(-1)}
              aria-label="減少一次"
              className="flex h-13 w-13 shrink-0 items-center justify-center rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-[var(--ink)] shadow-2xs transition-all hover:bg-[var(--surface-muted)] active:scale-95 cursor-pointer"
            >
              <Minus className="h-6 w-6" />
            </button>

            <div className="flex flex-1 flex-col items-center justify-center">
              <div className="flex items-baseline gap-1.5">
                <span
                  data-testid="keypad-value"
                  className={cn(
                    'font-mono text-5xl font-black tracking-tight tabular-nums',
                    value > 0 ? 'text-[var(--primary-ink)]' : 'text-[var(--ink-muted)]'
                  )}
                >
                  {value}
                </span>
                <span className="text-lg font-bold text-[var(--ink-secondary)]">{unit}</span>
              </div>
              <div
                data-testid="keypad-subtotal"
                className="mt-1 font-mono text-xl font-extrabold text-[var(--ink)] tabular-nums"
              >
                小計 ${fmt(subtotal)}
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleDelta(1)}
              aria-label="增加一次"
              className="flex h-13 w-13 shrink-0 items-center justify-center rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-[var(--ink)] shadow-2xs transition-all hover:bg-[var(--surface-muted)] active:scale-95 cursor-pointer"
            >
              <Plus className="h-6 w-6" />
            </button>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-[var(--line)] pt-2.5 text-xs font-bold">
            <span className="text-[var(--ink-secondary)]">套用後剩餘補助額度</span>
            <span
              className={cn(
                'font-mono text-base font-extrabold tabular-nums',
                willExceed ? 'text-[var(--danger)]' : 'text-[var(--primary-ink)]'
              )}
            >
              {willExceed ? `超額 -$${fmt(Math.abs(projectedRemain))}` : `$${fmt(projectedRemain)}`}
            </span>
          </div>
        </div>

        {/* Quick-add helpers (Monthly / Session increments — no weekly chips) */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {[1, 5, 10].map((inc) => (
            <button
              key={inc}
              type="button"
              onClick={() => handleDelta(inc)}
              className="h-9 flex-1 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-2 font-mono text-sm font-extrabold text-[var(--primary-ink)] transition-colors hover:border-[var(--primary)] hover:bg-[var(--primary-soft)] active:scale-95 cursor-pointer"
            >
              +{inc}
            </button>
          ))}
          {isC && state.cCodeMode === 'SPLIT' && item.totalSessions && item.totalSessions > 1 && (
            <button
              type="button"
              onClick={() => {
                setReplaceNextDigit(false)
                setValue(item.totalSessions || 1)
              }}
              className="h-9 rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-extrabold text-indigo-700 transition-colors hover:bg-indigo-100 active:scale-95 cursor-pointer"
            >
              全套 {item.totalSessions} 次
            </button>
          )}
        </div>

        {/* Custom 3x4 Touch Keypad */}
        <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="自製數字鍵盤">
          {KEYPAD_ROWS.flat().map((key) => {
            if (key === 'CLEAR') {
              return (
                <button
                  key={key}
                  type="button"
                  onClick={handleClear}
                  aria-label="清除歸零"
                  className="flex h-14 items-center justify-center gap-1 rounded-xl border border-amber-200 bg-amber-50 text-base font-extrabold text-amber-800 transition-all hover:bg-amber-100 active:scale-95 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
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
                  className="flex h-14 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--surface-muted)] text-[var(--ink)] transition-all hover:bg-[var(--line)] active:scale-95 cursor-pointer"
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
                className="flex h-14 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--surface)] font-mono text-2xl font-extrabold text-[var(--ink)] shadow-2xs transition-all hover:border-[var(--primary)]/50 hover:bg-[var(--primary-soft)]/50 active:scale-95 cursor-pointer tabular-nums"
              >
                {key}
              </button>
            )
          })}
        </div>

        {/* Footer confirm actions */}
        <div className="mt-4 flex items-center gap-2">
          {currentQty > 0 ? (
            <Button
              type="button"
              variant="dangerSoft"
              size="lg"
              onClick={() => {
                onConfirm(item.itemId, 0)
                onClose()
              }}
              className="h-12 px-4 text-sm font-bold"
            >
              <Trash2 className="h-4 w-4" />
              移除
            </Button>
          ) : (
            <Button type="button" variant="outline" size="lg" onClick={onClose} className="h-12 px-4 text-sm font-bold">
              取消
            </Button>
          )}

          <Button
            type="button"
            size="lg"
            onClick={handleApply}
            className="h-12 flex-1 rounded-xl text-base font-extrabold shadow-sm"
          >
            <Check className="h-5 w-5" />
            確認套用
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
