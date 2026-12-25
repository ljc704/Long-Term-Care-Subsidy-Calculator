import { useState } from 'react'
import { ChevronDown, ChevronRight, FolderPlus, Plus, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DEFAULT_CATEGORIES } from '@/data/defaults'
import { clampInt } from '@/lib/utils'
import type { Category, ServiceItem } from '@/types'

interface SettingsViewProps {
  itemLibrary: ServiceItem[]
  customCategories: Category[]
  collapsedGroups: Record<string, boolean>
  onToggleGroup: (catId: string) => void
  onAddItem: (item: { code: string; name: string; unitPrice: number; category: string }) => boolean
  onUpdateItem: (itemId: string, patch: Partial<Pick<ServiceItem, 'name' | 'unitPrice'>>) => void
  onDeleteItem: (itemId: string) => void
  onAddCategory: (catId: string, label: string) => boolean
  onDeleteCategory: (catId: string) => void
}

export function SettingsView({
  itemLibrary,
  customCategories,
  collapsedGroups,
  onToggleGroup,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onAddCategory,
  onDeleteCategory,
}: SettingsViewProps) {
  const [newCode, setNewCode] = useState('')
  const [newName, setNewName] = useState('')
  const [newPrice, setNewPrice] = useState('')
  const [newCat, setNewCat] = useState('BA')

  const [newCatId, setNewCatId] = useState('')
  const [newCatLabel, setNewCatLabel] = useState('')

  const allCats = [...DEFAULT_CATEGORIES, ...customCategories]
  const safeNewCat = allCats.some((c) => c.id === newCat) ? newCat : 'BA'

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault()
    const ok = onAddItem({
      code: newCode.trim(),
      name: newName.trim(),
      unitPrice: clampInt(newPrice),
      category: safeNewCat,
    })
    if (ok) {
      setNewCode('')
      setNewName('')
      setNewPrice('')
    }
  }

  const handleAddCat = (e: React.FormEvent) => {
    e.preventDefault()
    const ok = onAddCategory(newCatId.trim().toUpperCase(), newCatLabel.trim())
    if (ok) {
      setNewCatId('')
      setNewCatLabel('')
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pb-12 pt-5 sm:px-6">
      <div className="mb-5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-2xs">
        <h1 className="text-xl font-bold tracking-tight text-[var(--ink)]">費率與代碼管理</h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          可自訂項目名稱與單價，或新增專屬服務代碼與分類，修改後會立即套用到試算畫面。
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* Left forms */}
        <div className="flex flex-col gap-4">
          <form
            onSubmit={handleAddItem}
            className="flex flex-col gap-3.5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-2xs"
          >
            <h2 className="flex items-center gap-2 text-base font-bold text-[var(--ink)]">
              <Plus className="h-4.5 w-4.5 text-[var(--primary)]" />
              新增自訂服務項目
            </h2>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="newCode" className="text-xs font-bold text-[var(--ink-secondary)]">
                項目代碼
              </label>
              <Input
                id="newCode"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="例如：EA01、BA25"
                maxLength={12}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="newName" className="text-xs font-bold text-[var(--ink-secondary)]">
                項目名稱
              </label>
              <Input
                id="newName"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="例如：夜間巡視照護"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="newPrice" className="text-xs font-bold text-[var(--ink-secondary)]">
                  單價 (元)
                </label>
                <Input
                  id="newPrice"
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="0"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[var(--ink-secondary)]">所屬分類</label>
                <Select value={safeNewCat} onValueChange={setNewCat}>
                  <SelectTrigger aria-label="所屬分類">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {allCats.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button type="submit" className="mt-1">
              確認新增項目
            </Button>
          </form>

          <form
            onSubmit={handleAddCat}
            className="flex flex-col gap-3.5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-2xs"
          >
            <h2 className="flex items-center gap-2 text-base font-bold text-[var(--ink)]">
              <FolderPlus className="h-4.5 w-4.5 text-[var(--primary)]" />
              新增自訂分類
            </h2>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="newCatId" className="text-xs font-bold text-[var(--ink-secondary)]">
                分類代碼（英數大寫）
              </label>
              <Input
                id="newCatId"
                value={newCatId}
                onChange={(e) => setNewCatId(e.target.value)}
                placeholder="例如：EA、DA"
                maxLength={8}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="newCatLabel" className="text-xs font-bold text-[var(--ink-secondary)]">
                分類名稱
              </label>
              <Input
                id="newCatLabel"
                value={newCatLabel}
                onChange={(e) => setNewCatLabel(e.target.value)}
                placeholder="例如：輔具與環境改善"
              />
            </div>

            <Button type="submit" variant="soft">
              建立新分類
            </Button>

            <div className="border-t border-[var(--line)] pt-3">
              <div className="mb-2 text-xs font-bold text-[var(--ink-secondary)]">現有自訂分類</div>
              {customCategories.length === 0 ? (
                <p className="text-xs text-[var(--ink-muted)]">尚未新增自訂分類</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {customCategories.map((cat) => (
                    <span
                      key={cat.id}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-muted)] px-3 py-1 text-xs font-semibold text-[var(--ink)]"
                    >
                      {cat.label}
                      <button
                        type="button"
                        onClick={() => onDeleteCategory(cat.id)}
                        aria-label={`刪除分類 ${cat.label}`}
                        className="rounded-full p-0.5 text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </form>
        </div>

        {/* Right collapsible list */}
        <div className="flex flex-col gap-3">
          {allCats.map((cat) => {
            const items = itemLibrary.filter((i) => i.category === cat.id)
            const isCollapsed = Boolean(collapsedGroups[cat.id])

            return (
              <section
                key={cat.id}
                className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => onToggleGroup(cat.id)}
                  className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-[var(--surface-subtle)] cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    {isCollapsed ? (
                      <ChevronRight className="h-4 w-4 text-[var(--ink-muted)]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[var(--ink-muted)]" />
                    )}
                    <span className="text-sm font-bold text-[var(--ink)]">{cat.label}</span>
                    <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--ink-secondary)] tabular-nums">
                      {items.length} 項
                    </span>
                  </div>
                  <span className="text-xs text-[var(--ink-muted)]">{isCollapsed ? '點擊展開' : '點擊收合'}</span>
                </button>

                {!isCollapsed && (
                  <div className="border-t border-[var(--line)]">
                    {items.length === 0 ? (
                      <p className="px-5 py-6 text-center text-xs text-[var(--ink-muted)]">
                        此分類目前沒有項目，可從左側新增。
                      </p>
                    ) : (
                      <div className="divide-y divide-[var(--line)]/70">
                        {items.map((item) => (
                          <div
                            key={item.itemId}
                            className="flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:gap-3 sm:px-5"
                          >
                            <div className="flex min-w-0 flex-1 items-center gap-2.5">
                              <span className="inline-flex min-w-[60px] shrink-0 justify-center rounded-md bg-[var(--surface-muted)] px-2 py-1 font-mono text-xs font-bold text-[var(--ink-secondary)]">
                                {item.code}
                              </span>
                              {item.dynamic ? (
                                <span className="truncate text-sm font-semibold text-[var(--ink)]">{item.name}</span>
                              ) : (
                                <Input
                                  defaultValue={item.name}
                                  aria-label={`${item.code} 名稱`}
                                  onBlur={(e) => {
                                    const next = e.target.value.trim()
                                    if (next && next !== item.name) {
                                      onUpdateItem(item.itemId, { name: next })
                                    } else {
                                      e.target.value = item.name
                                    }
                                  }}
                                  className="h-9 text-sm"
                                />
                              )}
                            </div>

                            <div className="flex items-center justify-end gap-2">
                              {item.dynamic ? (
                                <span className="px-2 text-xs font-semibold text-[var(--ink-muted)]">依等級換算</span>
                              ) : (
                                <div className="flex items-center gap-1.5">
                                  <Input
                                    type="number"
                                    min={0}
                                    step={1}
                                    inputMode="numeric"
                                    defaultValue={item.unitPrice}
                                    key={`${item.itemId}-${item.unitPrice}`}
                                    aria-label={`${item.code} 單價`}
                                    onBlur={(e) => {
                                      const next = clampInt(e.target.value)
                                      if (next !== item.unitPrice) {
                                        onUpdateItem(item.itemId, { unitPrice: next })
                                      }
                                    }}
                                    className="h-9 w-24 text-right font-mono text-sm tabular-nums"
                                  />
                                  <span className="text-xs font-medium text-[var(--ink-muted)]">元</span>
                                </div>
                              )}
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => onDeleteItem(item.itemId)}
                                aria-label={`刪除 ${item.name}`}
                                className="h-9 w-9 text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
            )
          })}
        </div>
      </div>
    </div>
  )
}
