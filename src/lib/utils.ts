import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function fmt(n: number | undefined | null): string {
  return Math.round(n || 0).toLocaleString('zh-Hant-TW')
}

export function clampInt(v: unknown): number {
  const n = typeof v === 'number' ? Math.floor(v) : parseInt(String(v), 10)
  return Number.isNaN(n) || n < 0 ? 0 : n
}

export function formatDateTime(date: Date = new Date()): string {
  const pad2 = (n: number) => (n < 10 ? `0${n}` : `${n}`)
  return `${date.getFullYear()}/${pad2(date.getMonth() + 1)}/${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}
