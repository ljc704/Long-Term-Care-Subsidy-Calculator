import { useMemo, useState } from 'react'
import { AlertTriangle, ChevronUp, Search, SlidersHorizontal, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, SheetContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { CMS_LABELS, CMS_ORDER, IDENTITIES } from '@/data/defaults'
import { getAllCategories } from '@/lib/calculator'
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
import { SelectedSummaryPanel } from './SelectedSummaryPanel'
import { ServiceItemCard } from './ServiceItemCard'

interface CalculatorViewProps {
  state: AppState
  itemLibrary: ServiceItem[]
  customCategories: Category[]
  summary: CalculationSummary
  loadedCase: ActiveCaseRef | null
  highlightedItemId: string | null
  onUpdateState: (patch: Partial<AppState>) => void
  onChangeQty: (itemId: string, nextQty: number) => void
  onJumpToItem: (itemId: string) => void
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
  highlightedItemId,
  onUpdateState,
  onChangeQty,
  onJumpToItem,
  onSaveCase,
  onCopySummary,
  onClearAll,
}: CalculatorViewProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)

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

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pb-28 pt-5 sm:px-6 lg:pb-10">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_350px] xl:grid-cols-[minmax(0,1fr)_376px]">
        {/* Left main workspace */}
        <div className="flex min-w-0 flex-col gap-4">
          {/* 1. Case conditions bar */}
          <section
            aria-label="個案條件設定"
            className="flex flex-col gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 shadow-2xs xl:flex-row xl:items-center xl:justify-between"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5 sm:gap-y-3">
              {/* CMS Level */}
              <div className="flex items-center gap-2.5">
                <label className="shrink-0 text-xs font-bold text-[var(--ink-secondary)]">失能等級</label>
                <div className="w-[184px] sm:w-[192px]">
                  <Select
                    value={state.cmsLevel}
                    onValueChange={(val) => onUpdateState({ cmsLevel: val as CmsLevel })}
                  >
                    <SelectTrigger id="cmsSelectTrigger" aria-label="失能等級">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CMS_ORDER.map((lvl) => (
                        <SelectItem key={lvl} value={lvl} className="font-mono tabular-nums">
                          {CMS_LABELS[lvl]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Welfare identity segmented control */}
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="shrink-0 text-xs font-bold text-[var(--ink-secondary)]">福利身分</span>
                <div
                  role="group"
                  aria-label="福利身分"
                  className="inline-flex rounded-xl bg-[var(--surface-muted)] p-1"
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
                          'rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                          active
                            ? 'bg-[var(--surface)] text-[var(--primary-ink)] shadow-xs'
                            : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                        )}
                      >
                        {info.label} <span className="font-mono tabular-nums opacity-75">({info.badge})</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Foreign caregiver switch */}
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-[var(--surface-subtle)] px-3.5 py-2 sm:w-fit sm:justify-start">
              <div className="flex flex-col">
                <span className="text-xs font-bold text-[var(--ink)]">聘僱外籍看護</span>
                <span className="text-[11px] text-[var(--ink-muted)]">額度調整為 30%</span>
              </div>
              <Switch
                checked={state.foreignWorker}
                onCheckedChange={(checked) => onUpdateState({ foreignWorker: checked })}
                aria-label="聘僱外籍看護"
              />
            </label>
          </section>

          {/* 2. Crisp Quota Summary Strip */}
          <section
            aria-label="額度與自付總覽"
            className={cn(
              'overflow-hidden rounded-2xl border bg-[var(--surface)] shadow-2xs transition-colors',
              isExceeded ? 'border-[var(--danger-line)]' : 'border-[var(--line)]'
            )}
          >
            <div className="grid grid-cols-1 divide-y divide-[var(--line)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {/* Hero remaining / exceeded */}
              <div
                className={cn(
                  'flex flex-col justify-center gap-1 p-5',
                  isExceeded ? 'bg-[var(--danger-soft)]/70' : 'bg-[var(--primary-soft)]/60'
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      'text-xs font-bold',
                      isExceeded ? 'text-[var(--danger)]' : 'text-[var(--primary-ink)]'
                    )}
                  >
                    {isExceeded ? '已超出補助額度' : '補助剩餘額度'}
                  </span>
                  {isExceeded && (
                    <Badge variant="danger">
                      <AlertTriangle className="h-3 w-3" />
                      超額 100% 自費
                    </Badge>
                  )}
                </div>
                <div
                  data-testid="remain-amount"
                  className={cn(
                    'font-mono text-3xl font-bold tracking-tight tabular-nums',
                    isExceeded ? 'text-[var(--danger)]' : 'text-[var(--primary-ink)]'
                  )}
                >
                  {isExceeded ? `-$${fmt(summary.exceededQuota)}` : `$${fmt(summary.remain)}`}
                </div>
              </div>

              {/* Monthly quota & billed */}
              <div className="flex flex-col justify-center gap-2.5 p-5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[var(--ink-secondary)]">本月給付額度</span>
                  <span data-testid="quota-amount" className="font-mono text-sm font-bold text-[var(--ink)] tabular-nums">
                    ${fmt(summary.quota)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[var(--ink-secondary)]">本月核定總額</span>
                  <span data-testid="used-amount" className="font-mono text-sm font-bold text-[var(--ink)] tabular-nums">
                    ${fmt(summary.totalBilled)}
                  </span>
                </div>
                <div className="flex items-center gap-2 pt-0.5">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-muted)]">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all duration-300',
                        isExceeded ? 'bg-[var(--danger)]' : 'bg-[var(--primary)]'
                      )}
                      style={{ width: `${summary.usagePercent}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-[var(--ink-muted)] tabular-nums">
                    {summary.usagePercent}%
                  </span>
                </div>
              </div>

              {/* Estimated copay */}
              <div className="flex flex-col justify-center gap-1 p-5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-[var(--ink-secondary)]">預估民眾應自付</span>
                  <Badge variant={hasSelfPay ? 'warn' : 'neutral'} className="font-mono tabular-nums">
                    {summary.identityBadge}
                    {hasSelfPay ? ' + 自費' : ''}
                  </Badge>
                </div>
                <div
                  data-testid="copay-amount"
                  className="font-mono text-3xl font-bold tracking-tight text-[var(--ink)] tabular-nums"
                >
                  ${fmt(summary.totalUserPay)}
                </div>
                {hasSelfPay && (
                  <p className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                    部分負擔 ${fmt(summary.withinCopay)}
                    {summary.totalDirectSelfPay > 0 ? ` ＋ 共用 $${fmt(summary.totalDirectSelfPay)}` : ''}
                    {summary.exceededQuota > 0 ? ` ＋ 超額 $${fmt(summary.exceededQuota)}` : ''}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* 3. Category pills, search, and checked-only filter */}
          <section className="flex flex-col gap-3">
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {categories.map((cat) => {
                const active = state.activeCategory === cat.id
                const count = countsByCategory[cat.id] || 0
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onUpdateState({ activeCategory: cat.id })}
                    className={cn(
                      'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                      active
                        ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)] shadow-xs'
                        : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--line-strong)] hover:text-[var(--ink)]'
                    )}
                  >
                    <span>{cat.label}</span>
                    {count > 0 && (
                      <span
                        className={cn(
                          'inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 font-mono text-[10px] font-bold tabular-nums',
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

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="搜尋代碼或服務名稱（例如 BA07、沐浴）"
                  className="h-9.5 rounded-xl pl-9 pr-8 text-xs sm:text-sm"
                  aria-label="搜尋服務項目"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    aria-label="清除搜尋"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                <span className="text-xs text-[var(--ink-muted)]">
                  點卡片直接輸入本月次數 · C 碼：{state.cCodeMode === 'SPLIT' ? '單月拆堂' : '整包登錄'}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateState({ onlyChecked: !state.onlyChecked })}
                  className={cn(
                    'inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer',
                    state.onlyChecked
                      ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary-ink)]'
                      : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]'
                  )}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  僅看已選
                  <span className="font-mono font-bold tabular-nums">({countsByCategory.ALL || 0})</span>
                </button>
              </div>
            </div>
          </section>

          {/* 4. Service item grid */}
          {filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--line-strong)] bg-[var(--surface)] px-6 py-14 text-center">
              <p className="text-sm font-bold text-[var(--ink)]">沒有符合條件的服務項目</p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">試著清除搜尋字詞、切換分類或關閉「僅看已選」。</p>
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
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredItems.map((item) => (
                <ServiceItemCard
                  key={item.itemId}
                  item={item}
                  qty={clampInt(state.quantities[item.itemId])}
                  cmsLevel={state.cmsLevel}
                  cCodeMode={state.cCodeMode}
                  highlighted={highlightedItemId === item.itemId}
                  onChangeQty={onChangeQty}
                />
              ))}
            </div>
          )}
        </div>

        {/* Desktop sticky summary panel */}
        <aside className="hidden lg:block">
          <div className="sticky top-20">
            <SelectedSummaryPanel
              state={state}
              summary={summary}
              loadedCase={loadedCase}
              onChangeQty={onChangeQty}
              onJumpToItem={onJumpToItem}
              onSaveCase={onSaveCase}
              onCopySummary={onCopySummary}
              onClearAll={onClearAll}
            />
          </div>
        </aside>
      </div>

      {/* Tablet / Mobile bottom summary bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--line)] bg-[var(--surface)]/95 px-4 pt-2.5 backdrop-blur-md shadow-[0_-4px_20px_rgba(15,23,42,0.06)] lg:hidden pb-safe">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-xs font-semibold text-[var(--ink-secondary)]">
                已選 <b className="font-mono text-[var(--ink)] tabular-nums">{summary.selectedItems.length}</b> 項
              </span>
              <span className="hidden text-xs text-[var(--line-strong)] sm:inline">·</span>
              <span
                className={cn(
                  'hidden font-mono text-xs font-bold tabular-nums sm:inline',
                  isExceeded ? 'text-[var(--danger)]' : 'text-[var(--primary-ink)]'
                )}
              >
                {isExceeded ? `超額 -$${fmt(summary.exceededQuota)}` : `剩餘 $${fmt(summary.remain)}`}
              </span>
              {isExceeded && (
                <span className="rounded bg-[var(--danger-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--danger)] sm:hidden">
                  已超額
                </span>
              )}
            </div>
            <div className="font-mono text-base font-bold text-[var(--primary-ink)] tabular-nums">
              自付 ${fmt(summary.totalUserPay)}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setDrawerOpen(true)} className="h-10 rounded-xl px-3.5">
              <ChevronUp className="h-4 w-4" />
              明細
            </Button>
            <Button size="sm" onClick={onSaveCase} className="h-10 rounded-xl px-4">
              儲存個案
            </Button>
          </div>
        </div>
      </div>

      {/* Tablet / Mobile summary sheet */}
      <Dialog open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent>
          <SelectedSummaryPanel
            state={state}
            summary={summary}
            loadedCase={loadedCase}
            onChangeQty={onChangeQty}
            onJumpToItem={onJumpToItem}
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
    </div>
  )
}
