import React, { useState } from 'react'
import { ChevronDown, Plus, Trash2 } from 'lucide-react'
import { EditorHeader, SaveButton, SaveStatus } from '../formFields'
import { useSaveAction } from '../../../hooks/useSaveAction'
import { PROGRAM_CEREMONIES, ProgramIcon } from '../../ProgramIcon'
import { programDateInput, programDateKm, programTimeInput, programTimeKm } from '../../../lib/programDateTime'
import { saveWeddingPrograms } from '../../../lib/weddingApi'
import type { WeddingProgramItem } from '../../../types/wedding'
import { OUTLINE_BUTTON, PANEL, patchAt } from './shared'
import type { OnRefresh } from './shared'

export const WeddingProgramEditor: React.FC<{
  programs: WeddingProgramItem[]
  weddingDate: string
  onRefresh: OnRefresh
}> = ({ programs, weddingDate, onRefresh }) => {
  const [items, setItems] = useState<WeddingProgramItem[]>(programs)
  const { saving, saved, error, run, clearSaved } = useSaveAction()

  const updateItem = (index: number, patch: Partial<WeddingProgramItem>) => {
    setItems((current) => patchAt(current, index, patch))
    clearSaved()
  }

  const handleAdd = () => {
    clearSaved()
    setItems([
      ...items,
      {
        id: `prog-${Date.now()}`,
        titleKm: PROGRAM_CEREMONIES.guests.titleKm,
        timeKm: '០៩:០០ ព្រឹក',
        dateKm: items[items.length - 1]?.dateKm || programDateKm(weddingDate),
        iconKey: 'guests',
        sortOrder: items.length + 1,
        isVisible: true,
      },
    ])
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    return run(async () => {
      await saveWeddingPrograms(items)
      await onRefresh()
    })
  }

  return (
    <form onSubmit={handleSave} className={`space-y-4 ${PANEL}`}>
      <EditorHeader
        title={
          <>
            Wedding Program Timeline
            <span className="block text-xs font-normal text-royal-muted">All times are in Cambodia time (UTC+7).</span>
          </>
        }
      >
        <button type="button" disabled={saving} onClick={handleAdd} className={OUTLINE_BUTTON}>
          <Plus className="h-4 w-4" /> Add Item
        </button>
        <SaveButton saving={saving} label="Save Program" />
      </EditorHeader>

      <SaveStatus saved={saved} error={error} successMessage="Wedding program saved." />

      <div className="space-y-3">
        {items.map((item, idx) => (
          <fieldset
            key={item.id}
            disabled={saving}
            aria-label={item.titleKm || `Program item ${idx + 1}`}
            className="grid min-w-0 grid-cols-1 gap-3 rounded-xl border border-royal-gold/35 bg-royal-ivory/60 p-3 text-xs text-royal-muted sm:grid-cols-12"
          >
            <div className="flex min-w-0 items-end gap-2 sm:col-span-12">
              <label className="min-w-0 flex-1">
                Title (Khmer)
                <input
                  type="text"
                  className="admin-field mt-1"
                  value={item.titleKm}
                  onChange={(e) => updateItem(idx, { titleKm: e.target.value })}
                />
              </label>
              <button
                type="button"
                aria-label={`Remove program item ${idx + 1}`}
                onClick={() => {
                  setItems(items.filter((_, i) => i !== idx))
                  clearSaved()
                }}
                className="rounded p-2.5 text-royal-ink hover:bg-royal-champagne"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <label className="min-w-0 sm:col-span-12 xl:col-span-6">
              Icon
              <span className="mt-1 flex items-center gap-2">
                <span className="grid size-9 shrink-0 place-items-center rounded-full border border-royal-gold/60 bg-royal-champagne text-royal-ink [&>svg]:size-5">
                  <ProgramIcon iconKey={item.iconKey} />
                </span>
                {/* Keep the native picker while allowing long Khmer names to wrap. */}
                <span className="admin-field relative flex items-center justify-between gap-2 focus-within:ring-1 focus-within:ring-royal-gold">
                  <span lang="km" aria-hidden="true" className="min-w-0 break-words">
                    {PROGRAM_CEREMONIES[item.iconKey]?.titleKm}
                  </span>
                  <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
                  <select
                    className="admin-field absolute inset-0 h-full cursor-pointer opacity-0"
                    value={item.iconKey}
                    onChange={(e) => {
                      const iconKey = e.target.value as WeddingProgramItem['iconKey']
                      const usePreset = !item.titleKm.trim() || item.titleKm === PROGRAM_CEREMONIES[item.iconKey]?.titleKm
                      updateItem(idx, {
                        iconKey,
                        titleKm: usePreset ? PROGRAM_CEREMONIES[iconKey].titleKm : item.titleKm,
                      })
                    }}
                  >
                    {Object.entries(PROGRAM_CEREMONIES).map(([key, ceremony]) => (
                      <option lang="km" key={key} value={key}>
                        {ceremony.titleKm}
                      </option>
                    ))}
                  </select>
                </span>
              </span>
            </label>
            <label className="min-w-0 sm:col-span-6 xl:col-span-3">
              Date
              <input
                type="date"
                max="9999-12-31"
                required={!item.dateKm}
                value={programDateInput(item.dateKm)}
                onChange={(e) => updateItem(idx, { dateKm: programDateKm(e.target.value) })}
                className="admin-field mt-1 [color-scheme:dark]"
              />
              <span lang="km" aria-hidden="true" className="khmer-body mt-1 block">{item.dateKm}</span>
            </label>
            <label className="min-w-0 sm:col-span-6 xl:col-span-3">
              Time
              <input
                type="time"
                required={!item.timeKm}
                value={programTimeInput(item.timeKm)}
                onChange={(e) => updateItem(idx, { timeKm: programTimeKm(e.target.value) })}
                className="admin-field mt-1 [color-scheme:dark]"
              />
              <span lang="km" aria-hidden="true" className="khmer-body mt-1 block">{item.timeKm}</span>
            </label>
          </fieldset>
        ))}
      </div>
    </form>
  )
}
