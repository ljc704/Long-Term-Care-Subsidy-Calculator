import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { fmt } from '@/lib/utils'
import type { ActiveCaseRef, AppState, CalculationSummary } from '@/types'

interface SaveCaseDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  state: AppState
  summary: CalculationSummary
  loadedCase: ActiveCaseRef | null
  existingNote: string
  onConfirm: (clientName: string, note: string) => void
}

export function SaveCaseDialog({
  open,
  onOpenChange,
  state,
  summary,
  loadedCase,
  existingNote,
  onConfirm,
}: SaveCaseDialogProps) {
  const [name, setName] = useState('')
  const [note, setNote] = useState('')

  useEffect(() => {
    if (open) {
      setName(loadedCase?.clientName || '')
      setNote(existingNote || '')
    }
  }, [open, loadedCase, existingNote])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onConfirm(name.trim(), note.trim())
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>儲存個案試算紀錄</DialogTitle>
          <DialogDescription>將目前條件與全部服務項目存到個案紀錄庫，日後可隨時載入或同步到其他裝置。</DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="mt-4 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="saveCaseName" className="text-xs font-bold text-[var(--ink-secondary)]">
              個案姓名／代號 <span className="text-[var(--danger)]">*</span>
            </label>
            <Input
              id="saveCaseName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：林阿嬤、個案 A"
              maxLength={30}
              autoFocus
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="saveCaseNote" className="text-xs font-bold text-[var(--ink-secondary)]">
              備註（選填）
            </label>
            <Input
              id="saveCaseNote"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="例如：日照 12 天＋家務協助"
              maxLength={60}
            />
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl bg-[var(--surface-subtle)] p-3.5 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-[var(--ink-muted)]">失能等級</span>
              <span className="font-bold text-[var(--ink)]">第 {state.cmsLevel} 級</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[var(--ink-muted)]">福利身分</span>
              <span className="font-bold text-[var(--ink)]">{summary.identityLabel}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[var(--ink-muted)]">外籍看護</span>
              <span className="font-bold text-[var(--ink)]">{state.foreignWorker ? '有 (30%)' : '無'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[var(--ink-muted)]">已選項目</span>
              <span className="font-mono font-bold text-[var(--ink)] tabular-nums">{summary.selectedItems.length} 項</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[var(--ink-muted)]">核定總額</span>
              <span className="font-mono font-bold text-[var(--ink)] tabular-nums">${fmt(summary.totalBilled)}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[var(--ink-muted)]">預估自付</span>
              <span className="font-mono font-bold text-[var(--primary-ink)] tabular-nums">
                ${fmt(summary.totalUserPay)}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button type="submit" disabled={!name.trim()}>
              確認儲存
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface RenameCaseDialogProps {
  open: boolean
  initialName: string
  onOpenChange: (open: boolean) => void
  onConfirm: (nextName: string) => void
}

export function RenameCaseDialog({ open, initialName, onOpenChange, onConfirm }: RenameCaseDialogProps) {
  const [name, setName] = useState(initialName)

  useEffect(() => {
    if (open) setName(initialName)
  }, [open, initialName])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    onConfirm(name.trim() || '未命名個案')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>更改個案名稱</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="mt-4 flex flex-col gap-4">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="輸入新的個案名稱"
            maxLength={30}
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button type="submit">儲存</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  tone?: 'primary' | 'danger'
  confirmLabel?: string
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}

export function ConfirmDialog({
  open,
  title,
  description,
  tone = 'danger',
  confirmLabel = '確認',
  onOpenChange,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="pt-1">{description}</DialogDescription>
        </DialogHeader>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'default'}
            onClick={() => {
              onConfirm()
              onOpenChange(false)
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
