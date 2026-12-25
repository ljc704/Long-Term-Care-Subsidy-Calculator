import { getItemPrice, getItemUnitLabel } from '@/lib/calculator'
import { getCategoryStyle } from '@/lib/categoryColors'
import { cn, fmt } from '@/lib/utils'
import type { CCodeMode, CmsLevel, ServiceItem } from '@/types'

interface ServiceItemCardProps {
  item: ServiceItem
  qty: number
  cmsLevel: CmsLevel
  cCodeMode: CCodeMode
  highlighted?: boolean
  onOpenKeypad: (item: ServiceItem) => void
}

export function ServiceItemCard({
  item,
  qty,
  cmsLevel,
  cCodeMode,
  highlighted,
  onOpenKeypad,
}: ServiceItemCardProps) {
  const price = getItemPrice(item, { cmsLevel, cCodeMode })
  const unit = getItemUnitLabel(item, cCodeMode)
  const isSelected = qty > 0
  const subtotal = qty * price
  const catStyle = getCategoryStyle(item.category)

  return (
    <button
      type="button"
      data-item-id={item.itemId}
      data-selected={isSelected ? 'true' : 'false'}
      onClick={() => onOpenKeypad(item)}
      aria-label={`${item.code} ${item.name}，單價 $${fmt(price)}，目前 ${qty} ${unit}，點擊開啟數字鍵盤`}
      title={`${item.code} ${item.name}（$${fmt(price)}/${unit}）`}
      className={cn(
        'group relative flex h-full min-h-[54px] xl:min-h-[64px] w-full flex-col justify-between overflow-hidden rounded-xl border px-2 py-1.5 xl:px-2.5 xl:py-1.5 text-left transition-all cursor-pointer select-none active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
        isSelected
          ? cn(catStyle.selectedBg, catStyle.selectedBorder, 'border-2 shadow-sm')
          : cn('border-[var(--line)] bg-[var(--surface)] shadow-2xs hover:shadow-sm', catStyle.hoverBorder),
        highlighted && 'highlight-flash'
      )}
    >
      {/* Category color accent strip on left */}
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-y-0 left-0 w-1 transition-opacity',
          catStyle.accentBar,
          isSelected ? 'opacity-100' : 'opacity-70 group-hover:opacity-100'
        )}
      />

      {/* Row 1: Strictly [Code] on left and [Price or Subtotal] on right — never collides */}
      <div className="flex w-full items-center justify-between gap-1 pl-1">
        <span
          className={cn(
            'inline-flex shrink-0 items-center whitespace-nowrap rounded-md px-1.5 py-0.5 font-mono text-[12px] xl:text-[13px] font-extrabold leading-none tracking-tight tabular-nums',
            isSelected ? catStyle.selectedCodeBg : cn(catStyle.badgeBg, catStyle.badgeText)
          )}
        >
          {item.code}
        </span>

        <span
          className={cn(
            'shrink-0 whitespace-nowrap font-mono leading-none tabular-nums',
            isSelected
              ? 'text-[14.5px] xl:text-[16px] font-black text-[var(--ink)]'
              : 'text-[14px] xl:text-[15.5px] font-extrabold text-[var(--ink-secondary)] group-hover:text-[var(--ink)]'
          )}
        >
          ${fmt(isSelected ? subtotal : price)}
        </span>
      </div>

      {/* Row 2: Crisp large service name + bottom-right count or half-self-pay badge */}
      <div className="mt-1 flex w-full items-end justify-between gap-1 pl-1">
        <div className="min-w-0 flex-1 line-clamp-2 text-[13.5px] xl:text-[15px] font-bold leading-[1.18] text-[var(--ink)]">
          {item.name}
        </div>
        {isSelected ? (
          <span
            className={cn(
              'shrink-0 whitespace-nowrap rounded-md px-1.5 py-0.5 font-mono text-[12px] xl:text-[13px] font-black leading-none tabular-nums shadow-2xs',
              catStyle.selectedCodeBg
            )}
          >
            ×{qty}
          </span>
        ) : Boolean(item.selfPayRatio) ? (
          <span className="shrink-0 whitespace-nowrap rounded bg-amber-100 px-1 py-0.5 text-[10px] font-extrabold leading-none text-amber-800">
            半自費
          </span>
        ) : null}
      </div>
    </button>
  )
}
