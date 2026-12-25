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
  const hasSelfPay = summary.totalDirectSelfPay > 0 || isExceeded
  const fillViewportRows = filteredItems.length >= 24

  return (
    <div className="flex w-full flex-col gap-2.5 px-3 pb-20 pt-2.5 sm:px-4 md:h-[calc(100dvh-90px)] md:overflow-hidden md:pb-16 lg:h-[calc(100dvh-52px)] lg:pb-16 xl:pb-3">
      {/* 1. Full-Width Unified Control + Vibrant KPI Strip */}
      <section
        aria-label="個案條件與額度總覽"
        className="grid shrink-0 grid-cols-1 gap-2 lg:grid-cols-[385px_minmax(0,1fr)] xl:grid-cols-[410px_minmax(0,1fr)]"
      >
        {/* Left: Compact Case Conditions */}
        <div className="flex flex-col justify-between gap-1.5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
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
                    className="h-9 rounded-xl border-[var(--line-strong)] bg-[var(--surface-subtle)] px-2 font-mono text-[13px] xl:text-sm font-extrabold tabular-nums"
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

            <label className="flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] px-2.5 py-1.5">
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
            className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--surface-muted)] p-1"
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
                    'rounded-lg px-2 py-1 text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap',
                    active
                      ? 'bg-[var(--primary)] text-white shadow-xs'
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

        {/* Right: 3 Vivid High-Contrast Big-Number KPI Cards */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {/* Card 1: Remaining / Exceeded Balance (Hero Colored) */}
          <div
            className="flex flex-col justify-center rounded-2xl px-4 py-2.5 text-white shadow-sm"
            style={{ background: isExceeded ? 'var(--hero-exceeded-bg)' : 'var(--hero-bg)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="text-xs font-bold text-white/90">
                {isExceeded ? '已超出補助額度' : '補助剩餘額度'}
              </span>
              {isExceeded && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-extrabold text-white">
                  <AlertTriangle className="h-3 w-3" />
                  超額 100% 自費
                </span>
              )}
            </div>
            <div
              data-testid="remain-amount"
              className="mt-0.5 font-mono text-3xl font-black leading-tight tracking-tight text-white tabular-nums xl:text-[36px]"
            >
              {isExceeded ? `-$${fmt(summary.exceededQuota)}` : `$${fmt(summary.remain)}`}
            </div>
          </div>

          {/* Card 2: Monthly Quota + Billed + Vivid Progress */}
          <div className="flex flex-col justify-center gap-1.5 rounded-2xl border border-sky-200/80 bg-gradient-to-br from-white to-sky-50/70 px-4 py-2.5 shadow-2xs">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-bold text-slate-600">本月給付額度</span>
              <span
                data-testid="quota-amount"
                className="font-mono text-lg font-black text-slate-900 tabular-nums xl:text-xl"
              >
                ${fmt(summary.quota)}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-bold text-slate-600">本月核定總額</span>
              <span
                data-testid="used-amount"
                className="font-mono text-lg font-black text-sky-700 tabular-nums xl:text-xl"
              >
                ${fmt(summary.totalBilled)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200/90">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-300',
                    isExceeded
                      ? 'bg-rose-600'
                      : summary.usagePercent >= 85
                        ? 'bg-amber-500'
                        : 'bg-teal-600'
                  )}
                  style={{ width: `${summary.usagePercent}%` }}
                />
              </div>
              <span className="font-mono text-xs font-extrabold text-slate-700 tabular-nums">
                {summary.usagePercent}%
              </span>
            </div>
          </div>

          {/* Card 3: Estimated User Copay (Warm Amber Accent) */}
          <div className="flex flex-col justify-center rounded-2xl border border-[var(--accent-warm-line)] bg-[var(--accent-warm-bg)] px-4 py-2.5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="text-xs font-bold text-amber-900/80">預估民眾應自付</span>
              <span className="rounded-full bg-amber-200/80 px-2 py-0.5 font-mono text-[11px] font-extrabold text-amber-950 tabular-nums">
                {summary.identityBadge}
                {hasSelfPay ? ' + 自費' : ''}
              </span>
            </div>
            <div
              data-testid="copay-amount"
              className="mt-0.5 font-mono text-3xl font-black leading-tight tracking-tight text-[var(--accent-warm-ink)] tabular-nums xl:text-[36px]"
            >
              ${fmt(summary.totalUserPay)}
            </div>
            {hasSelfPay && (
              <p className="truncate font-mono text-[11px] font-bold text-amber-900/75 tabular-nums">
                負擔 ${fmt(summary.withinCopay)}
                {summary.totalDirectSelfPay > 0 ? `＋共用 $${fmt(summary.totalDirectSelfPay)}` : ''}
                {summary.exceededQuota > 0 ? `＋超額 $${fmt(summary.exceededQuota)}` : ''}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* 2. Main Full-Height Workspace Split */}
      <div className="flex min-h-0 flex-1 gap-3">
        {/* Left: Category Filter + Full-Glance Service Grid */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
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
                      'inline-flex h-8.5 shrink-0 items-center gap-1.5 rounded-xl border px-2.5 text-xs xl:text-sm font-bold transition-all cursor-pointer whitespace-nowrap',
                      active
                        ? catStyle
                          ? cn(catStyle.pillActiveBg, 'shadow-xs')
                          : 'border-[var(--primary)] bg-[var(--primary)] text-white shadow-xs'
                        : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--line-strong)] hover:text-[var(--ink)]'
                    )}
                  >
                    {catStyle && (
                      <span
                        className={cn('h-2 w-2 rounded-full', active ? 'bg-white' : catStyle.dot)}
                      />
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

            <div className="flex shrink-0 items-center gap-1.5">
              <div className="relative w-32 sm:w-36 lg:w-40 xl:w-48">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="快搜代碼／名稱"
                  className="h-8.5 rounded-xl pl-8 pr-6 text-xs font-semibold"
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
                  'inline-flex h-8.5 items-center gap-1 rounded-xl border px-2.5 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap',
                  state.onlyChecked
                    ? 'border-[var(--primary)] bg-[var(--primary)] text-white shadow-xs'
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
          <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
            {filteredItems.length === 0 ? (
              <div className="flex h-full min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--line-strong)] bg-[var(--surface)] px-6 py-12 text-center">
                <p className="text-base font-bold text-[var(--ink)]">沒有符合條件的服務項目</p>
                <p className="mt-1 text-sm text-[var(--ink-muted)]">試著清除搜尋字詞、切換分類或關閉「已選」篩選。</p>
                <Button
                  variant="soft"
                  size="sm"
                  className="mt-4"
                  onClick={() => {
                    setSearchTerm('')
                    onUpdateState({ activeCategory: 'ALL', onlyChecked: false })
                  }}
                >
                  顯示全部項目
                </Button>
              </div>
            ) : (
              <div
                className={cn(
                  'grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7 xl:grid-cols-6 2xl:grid-cols-7',
                  fillViewportRows ? 'md:min-h-full md:auto-rows-fr' : 'auto-rows-min'
                )}
              >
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

        {/* Desktop (>=1280px) Full-Height Selected Summary Sidebar */}
        <aside className="hidden h-full w-[308px] shrink-0 xl:block 2xl:w-[330px]">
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

      {/* Tablet (<1280px) Floating Bottom Summary Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--line)] bg-[var(--surface)]/95 px-4 pt-2 backdrop-blur-md shadow-[0_-4px_18px_rgba(15,23,42,0.08)] xl:hidden pb-safe">
        <div className="flex w-full items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
            <span className="text-sm font-bold text-[var(--ink-secondary)]">
              已選 <b className="font-mono text-base font-black text-[var(--ink)] tabular-nums">{summary.selectedItems.length}</b> 項
            </span>
            <span className="hidden text-[var(--line-strong)] sm:inline">|</span>
            <span
              className={cn(
                'hidden font-mono text-base font-black tabular-nums sm:inline',
                isExceeded ? 'text-[var(--danger)]' : 'text-[var(--primary-ink)]'
              )}
            >
              {isExceeded ? `超額 -$${fmt(summary.exceededQuota)}` : `剩餘 $${fmt(summary.remain)}`}
            </span>
            <span className="text-[var(--line-strong)]">|</span>
            <span className="font-mono text-base font-black text-[var(--accent-warm-ink)] tabular-nums">
              自付 ${fmt(summary.totalUserPay)}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setDrawerOpen(true)} className="h-9.5 rounded-xl px-3.5 text-sm font-bold">
              <ChevronUp className="h-4 w-4" />
              明細
            </Button>
            <Button size="sm" onClick={onSaveCase} className="h-9.5 rounded-xl px-4 text-sm font-extrabold">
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
