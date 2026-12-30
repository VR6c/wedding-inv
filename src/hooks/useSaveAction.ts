import { useCallback, useState } from 'react'

/**
 * Tracks the saving / saved / error state of an async save action so every
 * admin editor reports progress and failures the same way.
 */
export function useSaveAction() {
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const run = useCallback(async (action: () => Promise<void>) => {
    setSaving(true)
    setSaved(false)
    setError(null)
    try {
      await action()
      setSaved(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed. Please try again.')
    } finally {
      setSaving(false)
    }
  }, [])

  /** Hides the stale "saved" notice once the form is edited again. */
  const clearSaved = useCallback(() => setSaved(false), [])

  return { saving, saved, error, run, clearSaved }
}
