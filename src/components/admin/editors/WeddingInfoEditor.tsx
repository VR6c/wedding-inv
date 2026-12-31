import React, { useState } from 'react'
import { MediaUploadField } from '../MediaUploadField'
import { EditorHeader, Field, SaveButton, SaveStatus } from '../formFields'
import { useSaveAction } from '../../../hooks/useSaveAction'
import { saveWeddingSettings } from '../../../lib/weddingApi'
import type { WeddingMediaItem, WeddingSettings } from '../../../types/wedding'
import { PANEL, useFormState } from './shared'
import type { OnRefresh } from './shared'

const PARENT_NAME_FIELDS = [
  {
    legend: 'Groom’s Parents',
    fields: [
      { name: 'groomFatherName', label: 'Father’s Name' },
      { name: 'groomMotherName', label: 'Mother’s Name' },
    ],
  },
  {
    legend: 'Bride’s Parents',
    fields: [
      { name: 'brideFatherName', label: 'Father’s Name' },
      { name: 'brideMotherName', label: 'Mother’s Name' },
    ],
  },
] as const

export const WeddingInfoEditor: React.FC<{
  settings: WeddingSettings
  gallery: WeddingMediaItem[]
  onRefresh: OnRefresh
}> = ({ settings, gallery, onRefresh }) => {
  const { form, set } = useFormState(settings)
  const { saving, saved, error, run, clearSaved } = useSaveAction()
  const [uploads, setUploads] = useState(0)
  const photos = gallery.filter((photo) => photo.url && !photo.url.startsWith('data:image/svg+xml'))

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (uploads || saving) return
    return run(async () => {
      await saveWeddingSettings(form)
      await onRefresh()
    })
  }

  return (
    <form onSubmit={handleSave} onChange={clearSaved} className={`space-y-6 ${PANEL}`}>
      <EditorHeader title="Wedding Information &amp; Couple Portraits">
        <SaveButton saving={saving || uploads > 0} label={uploads ? 'Uploading...' : 'Save Changes'} />
      </EditorHeader>

      <SaveStatus saved={saved} error={error} successMessage="Wedding information updated successfully." />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="Groom Name (Khmer)" value={form.groomNameKm} onChange={set('groomNameKm')} />
        <Field label="Groom Name (English)" value={form.groomNameEn} onChange={set('groomNameEn')} />
        <Field label="Bride Name (Khmer)" value={form.brideNameKm} onChange={set('brideNameKm')} />
        <Field label="Bride Name (English)" value={form.brideNameEn} onChange={set('brideNameEn')} />
        {PARENT_NAME_FIELDS.map(({ legend, fields }) => (
          <fieldset key={legend} className="min-w-0 space-y-3 rounded-lg border border-royal-gold/45 p-3">
            <legend className="px-1 text-xs font-semibold text-royal-ink">{legend}</legend>
            {fields.map(({ name, label }) => (
              <Field key={name} label={label} value={form[name] ?? ''} onChange={set(name)} />
            ))}
          </fieldset>
        ))}
        <Field
          label="Wedding Date (Khmer Display)"
          value={form.weddingDateDisplayKm}
          onChange={set('weddingDateDisplayKm')}
        />
        <Field
          label="Wedding Date (English Display)"
          value={form.weddingDateDisplayEn}
          onChange={set('weddingDateDisplayEn')}
        />
        <Field
          className="md:col-span-2"
          label="Event Countdown Target (ISO DateTime with +07:00 Cambodia Time)"
          value={form.eventDatetime}
          onChange={set('eventDatetime')}
        />
      </div>

      <div className="space-y-4">
        <Field rows={3} label="Invitation Message (Khmer)" value={form.invitationMessageKm} onChange={set('invitationMessageKm')} />
        <Field rows={2} label="Invitation Message (English)" value={form.invitationMessageEn} onChange={set('invitationMessageEn')} />
        <Field rows={3} label="Thank-You Message (Khmer)" value={form.thankYouMessageKm} onChange={set('thankYouMessageKm')} />
        <Field
          rows={3}
          label="សារជូនពរ (Blessing Message – Khmer)"
          value={form.blessingMessageKm}
          onChange={set('blessingMessageKm')}
        />
      </div>

      <fieldset disabled={saving} className="min-w-0 space-y-3">
        <legend className="text-xs text-royal-muted">
          Upload a portrait{photos.length > 0 && ' or choose a gallery photo'} for each frame, then select Save Changes.
        </legend>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(['groomPhotoUrl', 'bridePhotoUrl'] as const).map((field) => (
            <MediaUploadField
              key={field}
              label={field === 'groomPhotoUrl' ? 'Groom Portrait Photo' : 'Bride Portrait Photo'}
              kind="image"
              folder="profiles"
              gallery={photos}
              value={form[field]}
              onUploadingChange={(busy) => setUploads((count) => count + (busy ? 1 : -1))}
              onChange={(url) => {
                clearSaved()
                set(field)(url)
              }}
            />
          ))}
        </div>
      </fieldset>
    </form>
  )
}
