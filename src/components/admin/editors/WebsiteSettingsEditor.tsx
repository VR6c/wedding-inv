import React, { useState } from 'react'
import { CheckboxField, EditorHeader, Field, SaveButton, SaveStatus } from '../formFields'
import { useSaveAction } from '../../../hooks/useSaveAction'
import { saveWeddingSettings } from '../../../lib/weddingApi'
import { resetDemoState } from '../../../lib/demoStore'
import { isApiConfigured } from '../../../lib/backend'
import type { WeddingSettings } from '../../../types/wedding'
import { PANEL } from './shared'
import type { OnRefresh } from './shared'

export const WebsiteSettingsEditor: React.FC<{
  settings: WeddingSettings
  onRefresh: OnRefresh
}> = ({ settings, onRefresh }) => {
  const [siteTitle, setSiteTitle] = useState(settings.siteTitle)
  const [particlesEnabled, setParticlesEnabled] = useState(settings.particlesEnabled)
  const { saving, saved, error, run } = useSaveAction()

  const handleSave = () =>
    run(async () => {
      await saveWeddingSettings({ ...settings, siteTitle, particlesEnabled })
      await onRefresh()
    })

  const handleResetDemo = async () => {
    resetDemoState()
    await onRefresh()
  }

  return (
    <div className={`space-y-5 ${PANEL}`}>
      <EditorHeader title="Website Settings &amp; Environment">
        <SaveButton saving={saving} label="Save Settings" onClick={handleSave} />
      </EditorHeader>

      <SaveStatus saved={saved} error={error} successMessage="Website settings saved." />

      <Field label="Browser Tab / SEO Title" value={siteTitle} onChange={setSiteTitle} />

      <CheckboxField label="Enable Falling Golden Stars" checked={particlesEnabled} onChange={setParticlesEnabled} />

      <div className="space-y-2 rounded-xl border border-royal-gold/35 bg-royal-ivory p-4 text-xs text-royal-ink">
        <p className="font-semibold text-royal-ink">
          Backend Mode: {isApiConfigured ? 'Connected to Neon Postgres' : 'Local Demo Storage Mode'}
        </p>
        {!isApiConfigured && (
          <>
            <p>
              To connect the production API and secure admin session, set <code>VITE_MONGODB_API_URL</code> in{' '}
              <code>.env</code>, then run the full-stack app with <code>vercel dev</code>. Server secrets are
              documented in <code>.env.example</code>.
            </p>
            <button
              type="button"
              onClick={handleResetDemo}
              className="rounded-lg border border-royal-gold/40 bg-royal-ivory px-3 py-1.5 font-medium text-royal-ink hover:bg-royal-champagne/40"
            >
              Reset Local Demo Data to Defaults
            </button>
          </>
        )}
      </div>
    </div>
  )
}
