import { getItemPrice, getItemUnitLabel } from '@/lib/calculator'
import { getCategoryStyle } from '@/lib/categoryColors'
import { cn, fmt } from '@/lib/utils'
import type { CCodeMode, CmsLevel, ServiceItem } from '@/types'

interface ServiceItemCardProps {
  item: ServiceItem
  qty: number
  cmsLevel: CmsLevel
  cCodeMode: CCodeMode
  onOpenKeypad: (item: ServiceItem) => void
}

export function ServiceItemCard({
  item,
  qty,
  cmsLevel,
  cCodeMode,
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
      aria-label={`${item.code} ${item.name} $${fmt(price)}`}
      title={`${item.code} ${item.name} ($${fmt(price)}/${unit})`}
      className={cn(
        'group flex h-full min-h-[48px] xl:min-h-[54px] w-full flex-col justify-center gap-0.5 rounded-lg border px-2 py-1 text-left transition-transform duration-100 cursor-pointer select-none active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
        isSelected
          ? catStyle.selectedTile
          : cn(catStyle.tileBg, catStyle.tileBorder, catStyle.tileHover)
      )}
    >
      <div className="flex w-full items-center justify-between gap-1">
        <span
          className={cn(
            'inline-flex shrink-0 items-center whitespace-nowrap rounded px-1.5 py-0.5 font-mono text-[12px] xl:text-[13px] font-extrabold leading-none tracking-tight tabular-nums',
            isSelected ? catStyle.selectedCodeBg : cn(catStyle.badgeBg, catStyle.badgeText)
          )}
        >
          {item.code}
        </span>

        <span
          className={cn(
            'shrink-0 whitespace-nowrap font-mono leading-none tabular-nums',
            isSelected
              ? 'text-[15.5px] xl:text-[17.5px] font-black text-white'
              : 'text-[15px] xl:text-[17px] font-black text-[var(--ink)]'
          )}
        >
          ${fmt(isSelected ? subtotal : price)}
        </span>
      </div>

      <div className="flex w-full items-center justify-between gap-1">
        <div
          className={cn(
            'min-w-0 flex-1 line-clamp-2 text-[13.5px] xl:text-[15px] font-bold leading-[1.18]',
            isSelected ? 'text-white' : 'text-[var(--ink)]'
          )}
        >
          {item.name}
        </div>
        {isSelected ? (
          <span
            className={cn(
              'shrink-0 whitespace-nowrap rounded px-1.5 py-0.5 font-mono text-[12px] xl:text-[13.5px] font-black leading-none tabular-nums',
              catStyle.selectedQtyBg
            )}
          >
            ×{qty}
          </span>
        ) : Boolean(item.selfPayRatio) ? (
          <span className="shrink-0 whitespace-nowrap rounded bg-[var(--warn-soft)] px-1 py-0.5 text-[10px] font-extrabold leading-none text-[var(--warn)]">
            半自費
          </span>
        ) : null}
      </div>
    </button>
  )
}
