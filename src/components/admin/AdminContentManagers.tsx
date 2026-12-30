import React, { useRef, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, Loader2, Plus, Save, Trash2, Upload } from 'lucide-react'
import { MediaUploadField } from './MediaUploadField'
import { CheckboxField, EditorHeader, Field, SaveButton, SaveStatus } from './formFields'
import { useSaveAction } from '../../hooks/useSaveAction'
import { PROGRAM_CEREMONIES, ProgramIcon } from '../ProgramIcon'
import { VenueMapPreview } from '../VenueMapPreview'
import { getVenueMap } from '../../lib/venueMap'
import { programDateInput, programDateKm, programTimeInput, programTimeKm } from '../../lib/programDateTime'
import {
  addGalleryPhoto,
  deleteGalleryPhoto,
  saveGalleryOrder,
  saveGiftSettings,
  saveWeddingPrograms,
  saveWeddingSettings,
  saveWeddingVenue,
  uploadWeddingMediaFile,
} from '../../lib/weddingApi'
import { resetDemoState } from '../../lib/demoStore'
import { isApiConfigured } from '../../lib/backend'
import type {
  GiftSettings,
  WeddingMediaItem,
  WeddingProgramItem,
  WeddingSettings,
  WeddingVenue,
} from '../../types/wedding'

const PANEL = 'rounded-xl royal-gold-panel p-5'
const OUTLINE_BUTTON =
  'inline-flex items-center gap-1.5 rounded-lg border border-royal-gold/50 px-3 py-2 text-xs font-medium text-royal-ink transition hover:bg-royal-ivory'
const ITEM_CARD = 'rounded-xl border border-royal-gold/35 bg-royal-ivory/60 p-3'

type OnRefresh = () => Promise<void>

/** Returns a copy of `items` with the entry at `index` shallow-merged with `patch`. */
function patchAt<T>(items: T[], index: number, patch: Partial<T>): T[] {
  return items.map((item, i) => (i === index ? { ...item, ...patch } : item))
}

/** Form state bound to a settings object, with a typed per-key setter. */
function useFormState<T extends object>(initial: T) {
  const [form, setForm] = useState<T>(initial)
  const set = <K extends keyof T>(key: K) => (value: T[K]) => setForm((prev) => ({ ...prev, [key]: value }))
  return { form, set }
}

// ---------------------------------------------------------------------------
// 1. Wedding Information Manager
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// 2. Photo Gallery Manager
// ---------------------------------------------------------------------------
export const GalleryManager: React.FC<{
  gallery: WeddingMediaItem[]
  onRefresh: OnRefresh
}> = ({ gallery, onRefresh }) => {
  const [items, setItems] = useState<WeddingMediaItem[]>(gallery)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    if (files.length === 0) return
    setUploading(true)
    setError(null)
    try {
      const next = [...items]
      for (const file of files) {
        const uploaded = await uploadWeddingMediaFile(file, 'image', 'gallery')
        const created = await addGalleryPhoto({
          mediaType: 'gallery',
          url: uploaded.url,
          storagePath: uploaded.storagePath,
          title: file.name.replace(/\.[^/.]+$/, ''),
          caption: '',
          sortOrder: next.length + 1,
          width: uploaded.width,
          height: uploaded.height,
        })
        next.push(created)
      }
      setItems(next)
      await onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const persistOrder = async (next: WeddingMediaItem[]) => {
    await saveGalleryOrder(next)
    await onRefresh()
  }

  const moveItem = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= items.length) return
    const next = [...items]
    ;[next[idx], next[target]] = [next[target], next[idx]]
    setItems(next)
    await persistOrder(next)
  }

  const handleDelete = async (item: WeddingMediaItem) => {
    await deleteGalleryPhoto(item)
    setItems((prev) => prev.filter((x) => x.id !== item.id))
    await onRefresh()
  }

  return (
    <div className={`space-y-5 ${PANEL}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-royal-ink">Wedding Photo Gallery</h2>
          <p className="text-xs text-royal-muted">
            Photos are automatically compressed to WebP for fast loading on Cambodian mobile networks.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={handleUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg royal-gold-action px-4 py-2 text-xs font-medium transition disabled:opacity-60"
          >
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            <span>{uploading ? 'Compressing & Uploading...' : 'Upload Photos'}</span>
          </button>
          <button type="button" onClick={() => persistOrder(items)} className={OUTLINE_BUTTON}>
            <Save className="h-3.5 w-3.5" />
            <span>Save Order &amp; Captions</span>
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs text-royal-ink">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, idx) => (
          <div key={item.id} className={`space-y-2.5 ${ITEM_CARD}`}>
            <img
              src={item.url}
              alt={item.title}
              loading="lazy"
              className="h-44 w-full rounded-lg border border-royal-gold/30 object-cover"
            />
            <input
              type="text"
              value={item.caption}
              onChange={(e) => setItems(patchAt(items, idx, { caption: e.target.value }))}
              placeholder="Caption (Khmer or English)..."
              aria-label={`Caption for ${item.title}`}
              className="admin-field"
            />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveItem(idx, -1)}
                  aria-label="Move photo earlier"
                  className="rounded border border-royal-gold/35 bg-royal-ivory p-1.5 disabled:opacity-40"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === items.length - 1}
                  onClick={() => moveItem(idx, 1)}
                  aria-label="Move photo later"
                  className="rounded border border-royal-gold/35 bg-royal-ivory p-1.5 disabled:opacity-40"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(item)}
                className="inline-flex items-center gap-1 rounded-lg bg-royal-champagne px-2.5 py-1.5 text-xs text-royal-ink hover:bg-royal-button"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// 3. Wedding Program Manager
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// 4. Venue & Location Manager
// ---------------------------------------------------------------------------
export const VenueEditor: React.FC<{
  venue: WeddingVenue
  onRefresh: OnRefresh
}> = ({ venue, onRefresh }) => {
  const { form, set } = useFormState(venue)
  const { saving, saved, error, run, clearSaved } = useSaveAction()
  const map = getVenueMap(form)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    return run(async () => {
      await saveWeddingVenue(form)
      await onRefresh()
    })
  }

  const coordinate = (value: string) => (value ? Number(value) : null)

  return (
    <form onSubmit={handleSave} onChange={clearSaved} className={`space-y-4 ${PANEL}`}>
      <EditorHeader title="Wedding Venue &amp; Google Maps">
        <SaveButton saving={saving} label="Save Venue" />
      </EditorHeader>

      <SaveStatus saved={saved} error={error} successMessage="Venue information saved." />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Field label="Venue Name (Khmer)" value={form.nameKm} onChange={set('nameKm')} />
        <Field label="Venue Name (English)" value={form.nameEn} onChange={set('nameEn')} />
        <Field label="Hall / Ballroom" value={form.hallName} onChange={set('hallName')} />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field
          label="Address (Khmer)"
          value={form.addressKm}
          onChange={set('addressKm')}
          placeholder="បញ្ចូលអាសយដ្ឋានពិតប្រាកដ..."
        />
        <Field
          label="Address (English)"
          value={form.addressEn}
          onChange={set('addressEn')}
          placeholder="Enter exact street address..."
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field
          type="number"
          step="any"
          min={-90}
          max={90}
          required={form.longitude !== null}
          label="Latitude (Optional)"
          value={form.latitude ?? ''}
          onChange={(v) => set('latitude')(coordinate(v))}
          placeholder="e.g. 11.56..."
        />
        <Field
          type="number"
          step="any"
          min={-180}
          max={180}
          required={form.latitude !== null}
          label="Longitude (Optional)"
          value={form.longitude ?? ''}
          onChange={(v) => set('longitude')(coordinate(v))}
          placeholder="e.g. 104.93..."
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Field
          type="url"
          label="Google Maps Share URL"
          value={form.googleMapsUrl}
          onChange={set('googleMapsUrl')}
          placeholder="https://maps.google.com/..."
        />
        <Field
          type="url"
          label="Directions URL"
          value={form.directionsUrl}
          onChange={set('directionsUrl')}
          placeholder="https://www.google.com/maps/dir/..."
        />
        <Field
          type="url"
          label="Google Maps Embed URL (iframe src)"
          value={form.googleMapsEmbedUrl}
          onChange={set('googleMapsEmbedUrl')}
          placeholder="https://www.google.com/maps/embed?pb=..."
        />
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-royal-ink">Map preview</h3>
        <p className="text-xs text-royal-muted">
          {map.needsPin
            ? 'This link does not include a pin. Enter latitude and longitude to preview the exact location.'
            : 'The map uses coordinates, a Maps link, or the venue name and address. An embed URL overrides the preview.'}
        </p>
        {map.preview && (
          <div className="aspect-[4/3] min-h-72 w-full max-w-[39rem] overflow-hidden rounded-xl border border-royal-gold/40">
            <VenueMapPreview src={map.preview} />
          </div>
        )}
      </div>
    </form>
  )
}

// ---------------------------------------------------------------------------
// 5. Wedding Gift & KHQR Manager
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// 6. Background Music Manager
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// 7. Website Settings Manager
// ---------------------------------------------------------------------------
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
