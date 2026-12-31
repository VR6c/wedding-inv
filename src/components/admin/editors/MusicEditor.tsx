import React, { useState } from 'react'
import { MediaUploadField } from '../MediaUploadField'
import { CheckboxField, EditorHeader, Field, SaveButton, SaveStatus } from '../formFields'
import { useSaveAction } from '../../../hooks/useSaveAction'
import { saveWeddingSettings } from '../../../lib/weddingApi'
import type { WeddingSettings } from '../../../types/wedding'
import { PANEL } from './shared'
import type { OnRefresh } from './shared'

export const MusicEditor: React.FC<{
  settings: WeddingSettings
  onRefresh: OnRefresh
}> = ({ settings, onRefresh }) => {
  const [musicUrl, setMusicUrl] = useState(settings.musicUrl)
  const [musicTitle, setMusicTitle] = useState(settings.musicTitle)
  const [musicEnabled, setMusicEnabled] = useState(settings.musicEnabled)
  const { saving, saved, error, run } = useSaveAction()

  const handleSave = () =>
    run(async () => {
      await saveWeddingSettings({ ...settings, musicUrl, musicTitle, musicEnabled })
      await onRefresh()
    })

  return (
    <div className={`space-y-4 ${PANEL}`}>
      <EditorHeader title="Background Khmer Instrumental Music">
        <SaveButton saving={saving} label="Save Music Settings" onClick={handleSave} />
      </EditorHeader>

      <SaveStatus saved={saved} error={error} successMessage="Music settings saved." />

      <CheckboxField
        label="Enable Background Wedding Music (plays after guest interaction & after video)"
        checked={musicEnabled}
        onChange={setMusicEnabled}
      />

      <Field label="Track Display Title" value={musicTitle} onChange={setMusicTitle} />

      <MediaUploadField
        label="Instrumental Audio Track (MP3 / M4A / OGG / WAV)"
        kind="audio"
        folder="music"
        value={musicUrl}
        onChange={setMusicUrl}
      />
    </div>
  )
}
