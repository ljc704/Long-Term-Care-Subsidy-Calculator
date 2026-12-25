import { Cloud, Download, MousePointerClick, SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface OnboardingDialogProps {
  open: boolean
  onClose: () => void
  onOpenSync: () => void
}

const STEPS = [
  { icon: SlidersHorizontal, step: '1', title: '選條件', body: '設定失能等級、身分與外籍看護。' },
  { icon: MousePointerClick, step: '2', title: '點項目輸次數', body: '點擊任一項目，用數字鍵盤輸入本月次數。' },
  { icon: Cloud, step: '3', title: '存個案與同步', body: '可存紀錄；右上角可連 GitHub 跨裝置同步。' },
  { icon: Download, step: '4', title: '安裝離線用', body: '瀏覽器「安裝」或 Safari「加入主畫面」。' },
]

export function OnboardingDialog({ open, onClose, onOpenSync }: OnboardingDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => (!next ? onClose() : undefined)}>
      <DialogContent aria-describedby={undefined} className="max-w-md p-5">
        <DialogHeader>
          <DialogTitle className="text-lg font-extrabold">快速上手</DialogTitle>
        </DialogHeader>

        <div className="mt-3 flex flex-col gap-2">
          {STEPS.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.step}
                className="flex items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] px-3 py-2.5"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary-ink)]">
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-extrabold text-[var(--ink)]">
                    {item.step}. {item.title}
                  </div>
                  <div className="text-xs text-[var(--ink-secondary)]">{item.body}</div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onClose()
              onOpenSync()
            }}
          >
            <Cloud className="h-4 w-4" />
            雲端同步
          </Button>
          <Button onClick={onClose} size="sm" className="px-5">
            開始使用
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
