import { useState } from 'react'

export const PANEL = 'rounded-xl royal-gold-panel p-5'
export const OUTLINE_BUTTON =
  'inline-flex items-center gap-1.5 rounded-lg border border-royal-gold/50 px-3 py-2 text-xs font-medium text-royal-ink transition hover:bg-royal-ivory'
export const ITEM_CARD = 'rounded-xl border border-royal-gold/35 bg-royal-ivory/60 p-3'

export type OnRefresh = () => Promise<void>

/** Returns a copy of `items` with the entry at `index` shallow-merged with `patch`. */
export function patchAt<T>(items: T[], index: number, patch: Partial<T>): T[] {
  return items.map((item, i) => (i === index ? { ...item, ...patch } : item))
}

/** Form state bound to a settings object, with a typed per-key setter. */
export function useFormState<T extends object>(initial: T) {
  const [form, setForm] = useState<T>(initial)
  const set = <K extends keyof T>(key: K) => (value: T[K]) => setForm((prev) => ({ ...prev, [key]: value }))
  return { form, set }
}
