import React, { useState } from 'react'
import { MediaUploadField } from '../MediaUploadField'
import { CheckboxField, EditorHeader, Field, SaveButton, SaveStatus } from '../formFields'
import { useSaveAction } from '../../../hooks/useSaveAction'
import { saveGiftSettings, saveWeddingSettings } from '../../../lib/weddingApi'
import type { GiftSettings, WeddingSettings } from '../../../types/wedding'
import { PANEL, useFormState } from './shared'
import type { OnRefresh } from './shared'

export const GiftEditor: React.FC<{
  gift: GiftSettings
  settings: WeddingSettings
  onRefresh: OnRefresh
}> = ({ gift, settings, onRefresh }) => {
  const { form, set } = useFormState(gift)
  const [sectionEnabled, setSectionEnabled] = useState(settings.giftSectionEnabled)
  const { saving, saved, error, run } = useSaveAction()

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    return run(async () => {
      await saveGiftSettings(form)
      await saveWeddingSettings({ ...settings, giftSectionEnabled: sectionEnabled })
      await onRefresh()
    })
  }

  return (
    <form onSubmit={handleSave} className={`space-y-4 ${PANEL}`}>
      <EditorHeader title="Wedding Gift &amp; Optional KHQR">
        <SaveButton saving={saving} label="Save Gift Settings" />
      </EditorHeader>

      <SaveStatus saved={saved} error={error} successMessage="Gift settings saved." />

      <div className="flex flex-wrap gap-6">
        <CheckboxField
          label="Display Wedding Gift Section on Public Invitation"
          checked={sectionEnabled && form.isEnabled}
          onChange={(checked) => {
            setSectionEnabled(checked)
            set('isEnabled')(checked)
          }}
        />
        <CheckboxField
          label="Display Configured Bank / KHQR Details"
          checked={form.showPaymentDetails}
          onChange={set('showPaymentDetails')}
        />
      </div>

      <Field rows={2} label="Gift Blessing Message (Khmer)" value={form.messageKm} onChange={set('messageKm')} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Field
          label="Bank Name"
          value={form.bankName}
          onChange={set('bankName')}
          placeholder="e.g. ABA Bank / ACLEDA Bank"
        />
        <Field label="Account Holder Name" value={form.accountHolderName} onChange={set('accountHolderName')} />
        <Field label="Account Number" value={form.accountNumber} onChange={set('accountNumber')} />
      </div>

      <MediaUploadField
        label="KHQR Payment Image"
        kind="image"
        folder="khqr"
        value={form.khqrImageUrl}
        onChange={set('khqrImageUrl')}
      />
    </form>
  )
}
