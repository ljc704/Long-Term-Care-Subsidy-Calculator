import { useRef } from 'react'
import {
  BookOpen,
  Cloud,
  Download,
  FileDown,
  FileUp,
  HelpCircle,
  Palette,
  RotateCcw,
  ShieldAlert,
  Smartphone,
  Type,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CMS_LEVELS, CMS_ORDER, FONT_SIZE_OPTIONS, THEME_OPTIONS } from '@/data/defaults'
import { cn, fmt } from '@/lib/utils'
import type { AppState, CCodeMode, FontSizeId, SyncConfig, ThemeId } from '@/types'

interface InfoViewProps {
  state: AppState
  syncConfig: SyncConfig
  canInstallPwa: boolean
  isStandalone: boolean
  onUpdateState: (patch: Partial<AppState>) => void
  onOpenSync: () => void
  onOpenGuide: () => void
  onInstallPwa: () => void
  onResetDefaults: () => void
  onExportJson: () => void
  onImportJson: (file: File) => void
}

export function InfoView({
  state,
  syncConfig,
  canInstallPwa,
  isStandalone,
  onUpdateState,
  onOpenSync,
  onOpenGuide,
  onInstallPwa,
  onResetDefaults,
  onExportJson,
  onImportJson,
}: InfoViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const setCMode = (cCodeMode: CCodeMode) => onUpdateState({ cCodeMode })
  const setTheme = (theme: ThemeId) => onUpdateState({ theme })
  const setFontSize = (fontSize: FontSizeId) => onUpdateState({ fontSize })

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 pb-14 pt-5 sm:px-6">
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-2xs">
        <h1 className="text-xl font-bold tracking-tight text-[var(--ink)]">設定與使用教學</h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          調整 C 碼計價模式、雲端同步、離線安裝、字體大小與查看官方給付規則。
        </p>
      </div>

      {/* Quick Start + PWA Install */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-2xs">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-[var(--ink)]">
              <HelpCircle className="h-4.5 w-4.5 text-[var(--primary)]" />
              超簡單操作教學
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
              用 4 張圖卡快速了解怎麼選條件、點卡片輸入次數、儲存個案和同步資料。
            </p>
          </div>
          <Button variant="soft" onClick={onOpenGuide} className="w-full sm:w-fit">
            查看快速上手教學
          </Button>
        </section>

        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-2xs">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-bold text-[var(--ink)]">
                <Smartphone className="h-4.5 w-4.5 text-[var(--primary)]" />
                下載成 App（離線使用）
              </h2>
              {isStandalone && <Badge variant="primary">已安裝</Badge>}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
              <b>電腦 Chrome／Edge：</b>點網址列右側的「安裝」圖示。
              <br />
              <b>iPad／iPhone Safari：</b>點右上角「分享」→「加入主畫面」。
              <br />
              安裝後會出現在桌面，<b>沒有網路也能開啟試算</b>。
            </p>
          </div>
          {canInstallPwa && (
            <Button onClick={onInstallPwa} className="w-full sm:w-fit">
              <Download className="h-4 w-4" />
              立即安裝到這台裝置
            </Button>
          )}
        </section>
      </div>

      {/* GitHub Cloud Sync & Backup */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-[var(--ink)]">
            <Cloud className="h-4.5 w-4.5 text-[var(--primary)]" />
            GitHub 雲端同步與檔案備份
          </h2>
          <Badge variant={syncConfig.token ? 'primary' : 'neutral'}>
            {syncConfig.token ? `已連線：${syncConfig.githubUser || 'GitHub'}` : '尚未連線'}
          </Badge>
        </div>
        <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
          只要跟著 3 步驟貼上自己的 GitHub 通行碼，就能在電腦與平板之間自動同步所有個案紀錄與自訂費率；也可以隨時匯出／匯入 JSON 備份檔。
        </p>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button onClick={onOpenSync}>
            <Cloud className="h-4 w-4" />
            {syncConfig.token ? '管理同步與立即同步' : '開啟 3 步驟雲端同步教學'}
          </Button>
          <Button variant="outline" onClick={onExportJson}>
            <FileDown className="h-4 w-4" />
            匯出備份檔
          </Button>
          <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
            <FileUp className="h-4 w-4" />
            匯入備份檔
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) onImportJson(file)
              e.target.value = ''
            }}
          />
        </div>
      </section>

      {/* C-Code pricing mode */}
      <section className="flex flex-col gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-2xs">
        <h2 className="text-base font-bold text-[var(--ink)]">專業服務（C 碼）計價模式</h2>
        <div className="inline-flex w-full rounded-xl bg-[var(--surface-muted)] p-1 sm:w-fit">
          <button
            type="button"
            onClick={() => setCMode('SPLIT')}
            className={cn(
              'flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-all cursor-pointer sm:flex-none',
              state.cCodeMode === 'SPLIT'
                ? 'bg-[var(--surface)] text-[var(--primary-ink)] shadow-xs'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
            )}
          >
            實務單月拆堂（推薦）
          </button>
          <button
            type="button"
            onClick={() => setCMode('FULL')}
            className={cn(
              'flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-all cursor-pointer sm:flex-none',
              state.cCodeMode === 'FULL'
                ? 'bg-[var(--surface)] text-[var(--primary-ink)] shadow-xs'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
            )}
          >
            衛福部整包登錄
          </button>
        </div>
        <div className="rounded-xl bg-[var(--surface-subtle)] p-4 text-xs leading-relaxed text-[var(--ink-secondary)]">
          <p>
            • <b className="text-[var(--ink)]">實務單月拆堂：</b>按單堂計價（每堂 $1,500，CC01 為 $1,000／次），符合跨月份排課情境。
          </p>
          <p className="mt-1.5">
            • <b className="text-[var(--ink)]">衛福部整包登錄：</b>依官方整組金額（如 CA07 $4,500、CA08 $6,000、CB02 $9,000、CC01 $2,000）一次性扣抵。
          </p>
        </div>
      </section>

      {/* Theme & Font size */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="flex flex-col gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-2xs">
          <h2 className="flex items-center gap-2 text-base font-bold text-[var(--ink)]">
            <Palette className="h-4.5 w-4.5 text-[var(--primary)]" />
            配色主題
          </h2>
          <div className="flex flex-wrap gap-2">
            {THEME_OPTIONS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer',
                  state.theme === t.id
                    ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary-ink)]'
                    : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]'
                )}
              >
                <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: t.dot }} />
                {t.label}
              </button>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-2xs">
          <h2 className="flex items-center gap-2 text-base font-bold text-[var(--ink)]">
            <Type className="h-4.5 w-4.5 text-[var(--primary)]" />
            介面字級
          </h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {FONT_SIZE_OPTIONS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFontSize(f.id)}
                className={cn(
                  'flex flex-col items-center rounded-xl border px-2 py-2.5 transition-all cursor-pointer',
                  state.fontSize === f.id
                    ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary-ink)]'
                    : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]'
                )}
              >
                <span className="text-sm font-bold">{f.label}</span>
                <span className="font-mono text-[10px] opacity-75">{f.ratio}</span>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Rules reference table */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-2xs">
        <h2 className="flex items-center gap-2 text-base font-bold text-[var(--ink)]">
          <BookOpen className="h-4.5 w-4.5 text-[var(--primary)]" />
          長照給付額度與計算規則
        </h2>
        <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
          <table className="w-full min-w-[540px] border-collapse text-sm">
            <thead>
              <tr className="bg-[var(--surface-subtle)] text-xs text-[var(--ink-secondary)]">
                <th className="border-b border-[var(--line)] px-3 py-2.5 text-left font-bold">失能等級</th>
                {CMS_ORDER.map((lvl) => (
                  <th key={lvl} className="border-b border-[var(--line)] px-2.5 py-2.5 text-right font-bold">
                    第 {lvl} 級
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="px-3 py-3 text-xs font-bold text-[var(--ink)]">每月給付上限</td>
                {CMS_ORDER.map((lvl) => (
                  <td
                    key={lvl}
                    className="px-2.5 py-3 text-right font-mono text-xs font-semibold text-[var(--ink)] tabular-nums"
                  >
                    ${fmt(CMS_LEVELS[lvl])}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        <ul className="flex flex-col gap-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
          <li>• <b>一般戶：</b>自付 16%（政府補助 84%）</li>
          <li>• <b>中低收入戶：</b>自付 5%（政府補助 95%）</li>
          <li>• <b>低收入戶：</b>自付 0%（政府全額補助）</li>
          <li>• <b>聘僱外籍看護：</b>照顧及專業服務給付額度為原等級之 30%。</li>
          <li>• <b>非獨居共用家務／代購（BA15-2／BA16-2）：</b>50% 納入額度（算部分負擔）＋ 50% 民眾全額自費。</li>
          <li>• <b>超額部分：</b>超出每月核定給付上限之金額以 100% 全額自費列入民眾應自付額。</li>
        </ul>
      </section>

      {/* Reset & Disclaimer */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-2xs">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-[var(--danger)]">
              <RotateCcw className="h-4.5 w-4.5" />
              重置官方標準費率
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              將所有預設項目的名稱與單價還原成官方標準（會保留您自行新增的自訂項目與分類）。
            </p>
          </div>
          <Button variant="dangerSoft" onClick={onResetDefaults} className="w-full sm:w-fit">
            重置官方費率
          </Button>
        </section>

        <section className="flex flex-col gap-2 rounded-2xl border border-[var(--warn-line)] bg-[var(--warn-soft)]/70 p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--warn)]">
            <ShieldAlert className="h-4.5 w-4.5" />
            免責聲明
          </h2>
          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
            本工具試算結果僅供照顧規劃與費用預估參考，不具備法律效力或正式核銷依據。實際給付額度與應自付金額，仍以衛生福利部、地方長照管理中心及特約單位最終審核為準。
          </p>
        </section>
      </div>
    </div>
  )
}
