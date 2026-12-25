import { useEffect, useRef, useState } from 'react'
import { Check, Minus, Plus, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { getItemPrice, getItemUnitLabel, isCCodeItem } from '@/lib/calculator'
import { cn, fmt } from '@/lib/utils'
import type { CCodeMode, CmsLevel, ServiceItem } from '@/types'

interface ServiceItemCardProps {
  item: ServiceItem
  qty: number
  cmsLevel: CmsLevel
  cCodeMode: CCodeMode
  highlighted?: boolean
  onChangeQty: (itemId: string, nextQty: number) => void
}

export function ServiceItemCard({
  item,
  qty,
  cmsLevel,
  cCodeMode,
  highlighted,
  onChangeQty,
}: ServiceItemCardProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(String(qty))
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const price = getItemPrice(item, { cmsLevel, cCodeMode })
  const unit = getItemUnitLabel(item, cCodeMode)
  const isC = isCCodeItem(item)
  const isSelected = qty > 0
  const subtotal = qty * price

  useEffect(() => {
    if (!editing) {
      setDraft(qty > 0 ? String(qty) : '')
    }
  }, [qty, editing])

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [editing])

  const startEditing = () => {
    setDraft(qty > 0 ? String(qty) : '')
    setEditing(true)
  }

  const commitValue = (raw: string) => {
    const trimmed = raw.trim()
    if (trimmed === '') {
      onChangeQty(item.itemId, 0)
    } else {
      const parsed = parseInt(trimmed, 10)
      onChangeQty(item.itemId, Number.isNaN(parsed) || parsed < 0 ? 0 : Math.min(999, parsed))
    }
    setEditing(false)
  }

  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (containerRef.current && e.relatedTarget instanceof Node && containerRef.current.contains(e.relatedTarget)) {
      return
    }
    commitValue(draft)
  }

  const stepQty = (delta: number) => {
    const current = editing ? (draft === '' ? 0 : parseInt(draft, 10) || 0) : qty
    const next = Math.max(0, Math.min(999, current + delta))
    setDraft(next > 0 ? String(next) : '')
    onChangeQty(item.itemId, next)
    if (editing) {
      inputRef.current?.focus()
    }
  }

  const priceMeta = () => {
    if (item.dynamic) {
      return (
        <span className="font-mono text-xs font-semibold text-[var(--ink-secondary)] tabular-nums">
          ${fmt(price)} <span className="font-sans font-normal text-[var(--ink-muted)]">(CMS {cmsLevel} 級)</span>
        </span>
      )
    }
    if (isC) {
      if (cCodeMode === 'SPLIT') {
        const sPrice = typeof item.sessionPrice === 'number' ? item.sessionPrice : 1500
        return (
          <span className="font-mono text-xs font-semibold text-[var(--ink-secondary)] tabular-nums">
            單堂 ${fmt(sPrice)}{' '}
            <span className="font-sans font-normal text-[var(--ink-muted)]">/ 全套 {item.totalSessions || 1} 次</span>
          </span>
        )
      }
      return (
        <span className="font-mono text-xs font-semibold text-[var(--ink-secondary)] tabular-nums">
          整組 ${fmt(item.unitPrice)}{' '}
          <span className="font-sans font-normal text-[var(--ink-muted)]">/ {item.totalSessions || 1} 次</span>
        </span>
      )
    }
    return <span className="font-mono text-xs font-semibold text-[var(--ink-secondary)] tabular-nums">${fmt(price)}</span>
  }

  return (
    <div
      data-item-id={item.itemId}
      data-selected={isSelected ? 'true' : 'false'}
      onClick={() => {
        if (!editing) startEditing()
      }}
      onKeyDown={(e) => {
        if (!editing && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          startEditing()
        }
      }}
      role="button"
      tabIndex={editing ? -1 : 0}
      aria-label={`${item.code} ${item.name}，目前 ${qty} ${unit}，點擊輸入次數`}
      className={cn(
        'group relative flex min-h-[126px] flex-col justify-between gap-3 rounded-2xl border p-4 text-left transition-all cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]/40',
        isSelected
          ? 'border-[var(--primary)]/45 bg-[var(--primary-soft)]/70 shadow-xs'
          : 'border-[var(--line)] bg-[var(--surface)] hover:border-[var(--line-strong)] hover:bg-[var(--surface-subtle)]/80 hover:shadow-xs',
        editing && 'ring-2 ring-[var(--primary)]/35 border-[var(--primary)] bg-[var(--surface)] shadow-sm',
        highlighted && 'highlight-flash'
      )}
    >
      {/* Top section */}
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                'inline-flex items-center rounded-md px-2 py-0.5 font-mono text-xs font-bold tracking-tight tabular-nums',
                isSelected
                  ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                  : 'bg-[var(--surface-muted)] text-[var(--ink-secondary)]'
              )}
            >
              {item.code}
            </span>
            {Boolean(item.selfPayRatio) && <Badge variant="warn">50%額度+50%自費</Badge>}
            {isC && cCodeMode === 'SPLIT' && item.totalSessions && item.totalSessions > 1 && (
              <span className="text-[11px] font-medium text-[var(--ink-muted)]">全套{item.totalSessions}次</span>
            )}
          </div>

          {isSelected && !editing ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onChangeQty(item.itemId, 0)
              }}
              aria-label={`取消選取 ${item.name}`}
              title="歸零取消"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface)] hover:text-[var(--danger)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <div className="shrink-0 text-right">{priceMeta()}</div>
          )}
        </div>

        <div className="text-[15px] font-semibold leading-snug text-[var(--ink)]">{item.name}</div>
      </div>

      {/* Bottom click-to-input quantity area */}
      <div className="pt-1">
        {editing ? (
          <div
            ref={containerRef}
            onClick={(e) => e.stopPropagation()}
            onBlur={handleBlur}
            className="flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => stepQty(-1)}
                aria-label="減少一次"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] text-[var(--ink)] transition-colors hover:bg-[var(--surface-muted)] cursor-pointer active:scale-95"
              >
                <Minus className="h-4 w-4" />
              </button>
              <div className="relative flex items-center">
                <input
                  ref={inputRef}
                  type="number"
                  min={0}
                  max={999}
                  step={1}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={draft}
                  placeholder="0"
                  aria-label={`輸入 ${item.name} 的${unit}數`}
                  onChange={(e) => {
                    const nextVal = e.target.value
                    setDraft(nextVal)
                    if (nextVal === '') {
                      onChangeQty(item.itemId, 0)
                    } else {
                      const num = parseInt(nextVal, 10)
                      if (!Number.isNaN(num) && num >= 0) {
                        onChangeQty(item.itemId, Math.min(999, num))
                      }
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      commitValue(draft)
                    } else if (e.key === 'Escape') {
                      e.preventDefault()
                      setEditing(false)
                    }
                  }}
                  className="h-10 w-20 rounded-xl border border-[var(--primary)] bg-[var(--surface)] px-2.5 pr-7 text-center font-mono text-base font-bold text-[var(--ink)] tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25"
                />
                <span className="pointer-events-none absolute right-2.5 text-xs font-semibold text-[var(--ink-muted)]">
                  {unit}
                </span>
              </div>
              <button
                type="button"
                onClick={() => stepQty(1)}
                aria-label="增加一次"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] text-[var(--ink)] transition-colors hover:bg-[var(--surface-muted)] cursor-pointer active:scale-95"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => commitValue(draft)}
              aria-label="完成輸入"
              className="flex h-10 items-center justify-center gap-1 rounded-xl bg-[var(--primary)] px-3 text-xs font-bold text-[var(--primary-foreground)] transition-colors hover:bg-[var(--primary-hover)] cursor-pointer active:scale-95"
            >
              <Check className="h-3.5 w-3.5" />
              確定
            </button>
          </div>
        ) : isSelected ? (
          <div className="flex items-center justify-between gap-2 border-t border-[var(--primary)]/15 pt-2.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 items-center gap-1 rounded-lg bg-[var(--surface)] px-3 font-mono text-sm font-bold text-[var(--primary-ink)] shadow-2xs ring-1 ring-[var(--primary)]/20 tabular-nums">
                {qty} {unit}
              </span>
              <span className="text-[11px] font-medium text-[var(--ink-muted)] group-hover:text-[var(--primary-ink)]">
                點擊修改
              </span>
            </div>
            <div className="text-right font-mono text-base font-bold text-[var(--ink)] tabular-nums">${fmt(subtotal)}</div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 border-t border-[var(--line)]/70 pt-2.5">
            <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-secondary)] transition-colors group-hover:bg-[var(--primary-soft)] group-hover:text-[var(--primary-ink)]">
              <Plus className="h-3.5 w-3.5" />
              點擊輸入{unit}數
            </span>
            <span className="font-mono text-xs font-medium text-[var(--ink-muted)] tabular-nums">$0</span>
          </div>
        )}
      </div>
    </div>
  )
}
