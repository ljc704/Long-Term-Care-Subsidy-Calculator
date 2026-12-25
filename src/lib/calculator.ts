import { CMS_LEVELS, DAYCARE_LEVELS, DEFAULT_CATEGORIES, FOREIGN_WORKER_RATE, FOSTER_LEVELS, IDENTITIES } from '@/data/defaults'
import type { AppState, CalculationLineItem, CalculationSummary, CaseSnapshotItem, Category, ServiceItem } from '@/types'
import { clampInt, fmt } from './utils'

export function isCCodeItem(item: ServiceItem): boolean {
  return Boolean(item.isCCode || (item.category === 'CA' && typeof item.sessionPrice === 'number'))
}

export function getItemPrice(item: ServiceItem, state: Pick<AppState, 'cmsLevel' | 'cCodeMode'>): number {
  if (item.dynamic === 'daycare') {
    const level = DAYCARE_LEVELS[state.cmsLevel]
    return level && item.priceKey ? level[item.priceKey] : 0
  }
  if (item.dynamic === 'foster') {
    const level = FOSTER_LEVELS[state.cmsLevel]
    return level && item.priceKey ? level[item.priceKey] : 0
  }
  if (isCCodeItem(item)) {
    if (state.cCodeMode === 'SPLIT') {
      return typeof item.sessionPrice === 'number' ? item.sessionPrice : 1500
    }
    return item.unitPrice
  }
  return item.unitPrice
}

export function getItemUnitLabel(item: ServiceItem, cCodeMode: AppState['cCodeMode']): string {
  if (isCCodeItem(item)) {
    return cCodeMode === 'SPLIT' ? '次' : '組'
  }
  return '次'
}

export function getAllCategories(customCategories: Category[]): Category[] {
  return [{ id: 'ALL', label: '全部項目', isDefault: true }, ...DEFAULT_CATEGORIES, ...customCategories]
}

export function calculateSummary(itemLibrary: ServiceItem[], state: AppState): CalculationSummary {
  const baseQuota = CMS_LEVELS[state.cmsLevel] || 0
  const quota = state.foreignWorker ? Math.round(baseQuota * FOREIGN_WORKER_RATE) : baseQuota
  const identity = IDENTITIES[state.identityType] || IDENTITIES.NORMAL

  let totalBilled = 0
  const selectedItems: CalculationLineItem[] = []

  for (const item of itemLibrary) {
    const qty = clampInt(state.quantities[item.itemId])
    if (qty <= 0) continue

    const price = getItemPrice(item, state)
    const subtotal = qty * price
    totalBilled += subtotal

    selectedItems.push({
      item,
      qty,
      price,
      subtotal,
      isCCode: isCCodeItem(item),
    })
  }

  const withinQuota = Math.min(totalBilled, quota)
  const exceededQuota = Math.max(0, totalBilled - quota)
  const withinCopay = Math.round(withinQuota * identity.rate)
  const totalUserPay = withinCopay + exceededQuota
  const remain = quota - totalBilled
  const usagePercent = quota > 0 ? Math.min(100, Math.round((totalBilled / quota) * 100)) : 0

  return {
    baseQuota,
    quota,
    identityRate: identity.rate,
    identityLabel: identity.label,
    identityBadge: identity.badge,
    totalBilled,
    withinQuota,
    exceededQuota,
    withinCopay,
    totalUserPay,
    remain,
    usagePercent,
    selectedItems,
  }
}

export function buildSnapshot(selectedItems: CalculationLineItem[]): CaseSnapshotItem[] {
  return selectedItems.map((line) => ({
    itemId: line.item.itemId,
    code: line.item.code,
    name: line.item.name,
    qty: line.qty,
    price: line.price,
  }))
}

export function buildPlainTextSummary(state: AppState, summary: CalculationSummary, caseName?: string): string {
  const lines: string[] = []
  lines.push(`【長照 3.0 額度試算摘要】${caseName ? ` - ${caseName}` : ''}`)
  lines.push(
    `條件：CMS 第 ${state.cmsLevel} 級｜${summary.identityLabel} (${summary.identityBadge})｜外籍看護：${state.foreignWorker ? '有 (30%額度)' : '無'}｜C碼：${state.cCodeMode === 'SPLIT' ? '單月拆堂' : '整包登錄'}`
  )
  lines.push(`本月給付額度：$${fmt(summary.quota)}`)
  lines.push(`本月服務總額：$${fmt(summary.totalBilled)}`)
  if (summary.exceededQuota > 0) {
    lines.push(`超出補助額度：-$${fmt(summary.exceededQuota)} (100% 自費)`)
  } else {
    lines.push(`補助剩餘額度：$${fmt(summary.remain)}`)
  }
  lines.push(`預估民眾應自付：$${fmt(summary.totalUserPay)}`)
  if (summary.exceededQuota > 0) {
    lines.push(`  (部分負擔 $${fmt(summary.withinCopay)} + 超額自費 $${fmt(summary.exceededQuota)})`)
  }
  if (summary.selectedItems.length > 0) {
    lines.push('')
    lines.push('已選項目：')
    for (const line of summary.selectedItems) {
      const unit = getItemUnitLabel(line.item, state.cCodeMode)
      lines.push(`- ${line.item.code} ${line.item.name} ×${line.qty}${unit} = $${fmt(line.subtotal)}`)
    }
  }
  lines.push('')
  lines.push('※ 僅供規劃預估參考，實際額度與自付金額以主管機關及特約單位核定為準。')
  return lines.join('\n')
}
