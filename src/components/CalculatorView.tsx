import { useMemo, useState } from 'react'
import { AlertTriangle, ChevronUp, Search, SlidersHorizontal, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, SheetContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { CMS_LABELS, CMS_ORDER, IDENTITIES } from '@/data/defaults'
import { getAllCategories } from '@/lib/calculator'
import { getCategoryStyle } from '@/lib/categoryColors'
import { clampInt, cn, fmt } from '@/lib/utils'
import type {
  ActiveCaseRef,
  AppState,
  CalculationSummary,
  Category,
  CmsLevel,
  IdentityType,
  ServiceItem,
} from '@/types'
import { QuantityKeypadDialog } from './QuantityKeypadDialog'
import { SelectedSummaryPanel } from './SelectedSummaryPanel'
import { ServiceItemCard } from './ServiceItemCard'

interface CalculatorViewProps {
  state: AppState
  itemLibrary: ServiceItem[]
  customCategories: Category[]
  summary: CalculationSummary
  loadedCase: ActiveCaseRef | null
  onUpdateState: (patch: Partial<AppState>) => void
  onChangeQty: (itemId: string, nextQty: number) => void
  onSaveCase: () => void
  onCopySummary: () => void
  onClearAll: () => void
}

const IDENTITY_OPTIONS: IdentityType[] = ['NORMAL', 'MID_LOW', 'LOW']

export function CalculatorView({
  state,
  itemLibrary,
  customCategories,
  summary,
  loadedCase,
  onUpdateState,
  onChangeQty,
  onSaveCase,
  onCopySummary,
  onClearAll,
}: CalculatorViewProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [keypadItem, setKeypadItem] = useState<ServiceItem | null>(null)

  const categories = useMemo(() => getAllCategories(customCategories), [customCategories])

  const countsByCategory = useMemo(() => {
    const map: Record<string, number> = { ALL: 0 }
    for (const item of itemLibrary) {
      if (clampInt(state.quantities[item.itemId]) > 0) {
        map.ALL = (map.ALL || 0) + 1
        map[item.category] = (map[item.category] || 0) + 1
      }
    }
    return map
  }, [itemLibrary, state.quantities])

  const filteredItems = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    return itemLibrary.filter((item) => {
      if (state.activeCategory !== 'ALL' && item.category !== state.activeCategory) return false
      const qty = clampInt(state.quantities[item.itemId])
      if (state.onlyChecked && qty <= 0) return false
      if (query) {
        const hitCode = item.code.toLowerCase().includes(query)
        const hitName = item.name.toLowerCase().includes(query)
        if (!hitCode && !hitName) return false
      }
      return true
    })
  }, [itemLibrary, state.activeCategory, state.onlyChecked, state.quantities, searchTerm])

  const isExceeded = summary.exceededQuota > 0

  return (
    <div className="flex w-full flex-col gap-1.5 px-2 pb-14 pt-1.5 sm:px-2.5 md:h-[calc(100dvh-80px)] md:overflow-hidden md:pb-13 lg:h-[calc(100dvh-46px)] lg:pb-13 xl:pb-1.5">
      {/* 1. Compact Unified Control + Morandi KPI Strip (KPI sticks under header on mobile scroll) */}
      <div
        aria-label="個案條件與額度"
        className="contents lg:grid lg:shrink-0 lg:grid-cols-[410px_minmax(0,1fr)] lg:gap-1.5 xl:grid-cols-[435px_minmax(0,1fr)]"
      >
        {/* Left: Compact Conditions */}
        <div className="flex flex-col justify-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex min-w-0 flex-1 items-center gap-1.5">
              <span className="shrink-0 text-xs font-extrabold text-[var(--ink-secondary)]">等級</span>
              <div className="min-w-0 flex-1">
                <Select
                  value={state.cmsLevel}
                  onValueChange={(val) => onUpdateState({ cmsLevel: val as CmsLevel })}
                >
                  <SelectTrigger
                    id="cmsSelectTrigger"
                    aria-label="失能等級"
                    className="h-8 rounded-lg border-[var(--line-strong)] bg-[var(--surface-subtle)] px-2 font-mono text-[13px] xl:text-sm font-extrabold tabular-nums"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CMS_ORDER.map((lvl) => (
                      <SelectItem key={lvl} value={lvl} className="font-mono text-sm font-bold tabular-nums">
                        {CMS_LABELS[lvl]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <label className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface-subtle)] px-2 py-1">
              <span className="text-xs font-extrabold text-[var(--ink)] whitespace-nowrap">外籍看護</span>
              <Switch
                checked={state.foreignWorker}
                onCheckedChange={(checked) => onUpdateState({ foreignWorker: checked })}
                aria-label="聘僱外籍看護"
              />
            </label>
          </div>

          <div
            role="group"
            aria-label="福利身分"
            className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-muted)] p-0.5"
          >
            {IDENTITY_OPTIONS.map((idKey) => {
              const info = IDENTITIES[idKey]
              const active = state.identityType === idKey
              return (
                <button
                  key={idKey}
                  type="button"
                  onClick={() => onUpdateState({ identityType: idKey })}
                  className={cn(
                    'rounded-md px-1.5 py-1 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap',
                    active
                      ? 'bg-[var(--primary)] text-white'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--surface)]/70 hover:text-[var(--ink)]'
                  )}
                >
                  {info.label}{' '}
                  <span className={cn('font-mono tabular-nums', active ? 'text-white/90' : 'opacity-75')}>
                    {info.badge}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Right: 3 Compact Morandi KPI Cards (sticky below header on mobile <768px) */}
        <div
          data-testid="kpi-strip"
          className="sticky top-[var(--header-h,80px)] z-30 -mx-2 grid grid-cols-3 gap-1 bg-[var(--canvas)]/95 px-2 py-1.5 backdrop-blur-sm shadow-[0_2px_8px_rgba(42,51,47,0.08)] sm:gap-1.5 md:static md:mx-0 md:bg-transparent md:p-0 md:shadow-none"
        >
          {/* Card 1: Remaining / Exceeded */}
          <div
            className="flex flex-col justify-center gap-0.5 rounded-lg px-2 py-1.5 text-white sm:rounded-xl sm:px-3.5 xl:flex-row xl:items-center xl:justify-between"
            style={{ backgroundColor: isExceeded ? 'var(--hero-exceeded-bg)' : 'var(--hero-bg)' }}
          >
            <div className="flex items-center justify-between gap-1 xl:flex-col xl:items-start xl:gap-0.5">
              <span className="whitespace-nowrap text-[11px] font-extrabold text-white/90 sm:text-xs xl:text-sm">
                {isExceeded ? '超出額度' : '剩餘額度'}
              </span>
              {isExceeded && (
                <span className="hidden w-fit shrink-0 items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-extrabold text-white whitespace-nowrap sm:inline-flex">
                  <AlertTriangle className="h-3 w-3" />
                  超額 100% 自費
                </span>
              )}
            </div>
            <div
              data-testid="remain-amount"
              className="font-mono text-[17px] font-black leading-none tracking-tight text-white tabular-nums sm:text-3xl xl:text-[36px]"
            >
              {isExceeded ? `-$${fmt(summary.exceededQuota)}` : `$${fmt(summary.remain)}`}
            </div>
          </div>

          {/* Card 2: Quota + Billed + Progress */}
          <div
            className="flex flex-col justify-center gap-0.5 rounded-lg border px-2 py-1.5 sm:gap-1 sm:rounded-xl sm:px-3"
            style={{ backgroundColor: 'var(--kpi-mid-bg)', borderColor: 'var(--kpi-mid-line)' }}
          >
            <div className="flex items-baseline justify-between gap-1">
              <span className="whitespace-nowrap text-[10px] font-extrabold text-[var(--ink-secondary)] sm:text-xs">
                <span className="sm:hidden">額度</span>
                <span className="hidden sm:inline">給付額度</span>
              </span>
              <span
                data-testid="quota-amount"
                className="font-mono text-[11px] font-black text-[var(--ink)] tabular-nums sm:text-lg xl:text-[21px]"
              >
                ${fmt(summary.quota)}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <span className="whitespace-nowrap text-[10px] font-extrabold text-[var(--ink-secondary)] sm:text-xs">
                <span className="sm:hidden">核定</span>
                <span className="hidden sm:inline">核定總額</span>
              </span>
              <span
                data-testid="used-amount"
                className="font-mono text-[14px] font-black leading-none tabular-nums sm:text-lg xl:text-[21px]"
                style={{ color: 'var(--kpi-mid-accent)' }}
              >
                ${fmt(summary.totalBilled)}
              </span>
            </div>
            <div className="flex items-center gap-1 sm:gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--line)]">
                <div
                  className="h-full rounded-full transition-all duration-200"
                  style={{
                    width: `${summary.usagePercent}%`,
                    backgroundColor: isExceeded
                      ? 'var(--danger)'
                      : summary.usagePercent >= 85
                        ? 'var(--warn)'
                        : 'var(--primary)',
                  }}
                />
              </div>
              <span className="font-mono text-[10px] font-black text-[var(--ink-secondary)] tabular-nums sm:text-xs">
                {summary.usagePercent}%
              </span>
            </div>
          </div>

          {/* Card 3: Estimated User Copay (Morandi Warm Oat) */}
          <div
            className="flex flex-col justify-center gap-0.5 rounded-lg border px-2 py-1.5 sm:rounded-xl sm:px-3.5 xl:flex-row xl:items-center xl:justify-between"
            style={{ backgroundColor: 'var(--accent-warm-bg)', borderColor: 'var(--accent-warm-line)' }}
          >
            <div className="flex min-w-0 flex-col gap-0.5">
              <div className="flex items-center justify-between gap-1 xl:justify-start">
                <span className="whitespace-nowrap text-[11px] font-extrabold text-[var(--accent-warm-ink)] sm:text-xs xl:text-sm">
                  預估自付
                </span>
                <span
                  className="shrink-0 whitespace-nowrap rounded-full px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-[var(--accent-warm-ink)] tabular-nums sm:px-2 sm:text-[11px]"
                  style={{ backgroundColor: 'var(--accent-warm-badge)' }}
                >
                  {summary.identityBadge}
                  {isExceeded ? '+超額' : ''}
                </span>
              </div>
              {isExceeded && (
                <p className="hidden truncate font-mono text-[11px] font-bold text-[var(--accent-warm-ink)]/80 tabular-nums sm:block">
                  負擔${fmt(summary.withinCopay)}＋超額${fmt(summary.exceededQuota)}
                </p>
              )}
            </div>
            <div
              data-testid="copay-amount"
              className="shrink-0 font-mono text-[17px] font-black leading-none tracking-tight text-[var(--accent-warm-ink)] tabular-nums sm:text-3xl xl:text-[36px]"
            >
              ${fmt(summary.totalUserPay)}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main Full-Height Workspace Split */}
      <div className="flex min-h-0 flex-1 gap-2">
        {/* Left: Category Filter + Service Grid */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-1.5">
          {/* Compact Single-Row Category + Search Toolbar */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-1.5 md:flex-nowrap">
            <div className="no-scrollbar flex min-w-0 items-center gap-1 overflow-x-auto">
              {categories.map((cat) => {
                const active = state.activeCategory === cat.id
                const count = countsByCategory[cat.id] || 0
                const catStyle = cat.id === 'ALL' ? null : getCategoryStyle(cat.id)

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onUpdateState({ activeCategory: cat.id })}
                    className={cn(
                      'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs xl:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap',
                      active
                        ? catStyle
                          ? catStyle.pillActiveBg
                          : 'border-[var(--primary)] bg-[var(--primary)] text-white'
                        : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--line-strong)] hover:text-[var(--ink)]'
                    )}
                  >
                    {catStyle && (
                      <span className={cn('h-2 w-2 rounded-full', active ? 'bg-white' : catStyle.dot)} />
                    )}
                    <span>{cat.label}</span>
                    {count > 0 && (
                      <span
                        className={cn(
                          'inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 font-mono text-[11px] font-extrabold tabular-nums',
                          active ? 'bg-white/25 text-white' : 'bg-[var(--primary-soft)] text-[var(--primary-ink)]'
                        )}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <div className="relative w-32 sm:w-36 lg:w-40 xl:w-44">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="搜尋代碼／名稱"
                  className="h-8 rounded-lg pl-8 pr-6 text-xs font-semibold"
                  aria-label="搜尋服務項目"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    aria-label="清除搜尋"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => onUpdateState({ onlyChecked: !state.onlyChecked })}
                className={cn(
                  'inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap',
                  state.onlyChecked
                    ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                    : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]'
                )}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                已選
                <span className="font-mono font-black tabular-nums">({countsByCategory.ALL || 0})</span>
              </button>
            </div>
          </div>

          {/* All-In-One-Glance Service Grid */}
          <div className="min-h-0 flex-1 overflow-y-auto">
            {filteredItems.length === 0 ? (
              <div className="flex h-full min-h-[180px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--line-strong)] bg-[var(--surface)] px-4 py-8 text-center">
                <p className="text-sm font-bold text-[var(--ink)]">無符合項目</p>
                <Button
                  variant="soft"
                  size="sm"
                  className="mt-3"
                  onClick={() => {
                    setSearchTerm('')
                    onUpdateState({ activeCategory: 'ALL', onlyChecked: false })
                  }}
                >
                  顯示全部
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-[4px] sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7 xl:grid-cols-6 2xl:grid-cols-7 auto-rows-min">
                {filteredItems.map((item) => (
                  <ServiceItemCard
                    key={item.itemId}
                    item={item}
                    qty={clampInt(state.quantities[item.itemId])}
                    cmsLevel={state.cmsLevel}
                    cCodeMode={state.cCodeMode}
                    onOpenKeypad={(target) => setKeypadItem(target)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Desktop (>=1280px) Compact Selected Summary Sidebar */}
        <aside className="hidden h-full w-[280px] shrink-0 xl:block 2xl:w-[300px]">
          <SelectedSummaryPanel
            state={state}
            summary={summary}
            loadedCase={loadedCase}
            onChangeQty={onChangeQty}
            onOpenKeypad={(target) => setKeypadItem(target)}
            onSaveCase={onSaveCase}
            onCopySummary={onCopySummary}
            onClearAll={onClearAll}
          />
        </aside>
      </div>

      {/* Tablet (<1280px) Compact Bottom Summary Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--line)] bg-[var(--surface)]/95 px-3 pt-1.5 backdrop-blur-md xl:hidden pb-safe">
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <span className="text-xs font-bold text-[var(--ink-secondary)]">
              已選 <b className="font-mono text-sm font-black text-[var(--ink)] tabular-nums">{summary.selectedItems.length}</b> 項
            </span>
            <span className="hidden text-[var(--line-strong)] sm:inline">|</span>
            <span
              className="hidden font-mono text-sm font-black tabular-nums sm:inline"
              style={{ color: isExceeded ? 'var(--danger)' : 'var(--primary-ink)' }}
            >
              {isExceeded ? `超額 -$${fmt(summary.exceededQuota)}` : `剩餘 $${fmt(summary.remain)}`}
            </span>
            <span className="text-[var(--line-strong)]">|</span>
            <span className="font-mono text-sm font-black text-[var(--accent-warm-ink)] tabular-nums">
              自付 ${fmt(summary.totalUserPay)}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Button variant="outline" size="sm" onClick={() => setDrawerOpen(true)} className="h-8.5 rounded-lg px-3 text-xs font-bold">
              <ChevronUp className="h-3.5 w-3.5" />
              明細
            </Button>
            <Button size="sm" onClick={onSaveCase} className="h-8.5 rounded-lg px-3.5 text-xs font-extrabold">
              儲存個案
            </Button>
          </div>
        </div>
      </div>

      {/* Tablet Summary Sheet */}
      <Dialog open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent>
          <SelectedSummaryPanel
            state={state}
            summary={summary}
            loadedCase={loadedCase}
            onChangeQty={onChangeQty}
            onOpenKeypad={(target) => {
              setDrawerOpen(false)
              setKeypadItem(target)
            }}
            onSaveCase={() => {
              setDrawerOpen(false)
              onSaveCase()
            }}
            onCopySummary={onCopySummary}
            onClearAll={onClearAll}
            onCloseDrawer={() => setDrawerOpen(false)}
          />
        </SheetContent>
      </Dialog>

      {/* Custom Keypad Modal */}
      <QuantityKeypadDialog
        item={keypadItem}
        currentQty={keypadItem ? clampInt(state.quantities[keypadItem.itemId]) : 0}
        state={state}
        summary={summary}
        onClose={() => setKeypadItem(null)}
        onConfirm={onChangeQty}
      />
    </div>
  )
}
