import { Cloud, Download, MousePointerClick, SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface OnboardingDialogProps {
  open: boolean
  onClose: () => void
  onOpenSync: () => void
}

const STEPS = [
  {
    icon: SlidersHorizontal,
    step: '1',
    title: '選好個案條件',
    body: '先在上方挑失能等級（CMS 2～8 級）、福利身分，若有外籍看護就把開關打開。',
  },
  {
    icon: MousePointerClick,
    step: '2',
    title: '點項目，用鍵盤輸次數',
    body: '所有項目一眼看完，點任一服務項目就會跳出專屬數字鍵盤，直接按出本月次數，額度與自付馬上算好。',
  },
  {
    icon: Cloud,
    step: '3',
    title: '存個案、跨裝置同步',
    body: '按「儲存個案紀錄」就能隨時叫出來；想在電腦和平板共用，點右上角「雲端同步」照 3 步驟設定即可。',
  },
  {
    icon: Download,
    step: '4',
    title: '加到主畫面，離線也能用',
    body: '電腦點瀏覽器網址列的「安裝」圖示；iPad Safari 點「分享 → 加入主畫面」，沒網路也能正常試算。',
  },
]

export function OnboardingDialog({ open, onClose, onOpenSync }: OnboardingDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => (!next ? onClose() : undefined)}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl">快速上手：只要 4 件事</DialogTitle>
          <DialogDescription>這個長照試算工具不需要複雜設定，照下面的方式就能馬上開始用。</DialogDescription>
        </DialogHeader>

        <div className="mt-4 flex flex-col gap-3">
          {STEPS.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.step}
                className="flex items-start gap-3.5 rounded-2xl border border-[var(--line)] bg-[var(--surface-subtle)] p-3.5"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-ink)]">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--primary)] font-mono text-[11px] font-bold text-white">
                      {item.step}
                    </span>
                    <h3 className="text-sm font-bold text-[var(--ink)]">{item.title}</h3>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">{item.body}</p>
                </div>
              </div>
            )
          })}
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="outline"
            onClick={() => {
              onClose()
              onOpenSync()
            }}
          >
            <Cloud className="h-4 w-4" />
            設定 GitHub 雲端同步
          </Button>
          <Button onClick={onClose} size="lg">
            知道了，開始試算
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
