import React, { useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Loader2, Plus, Save, Trash2, Upload } from 'lucide-react'
import { MediaUploadField } from './MediaUploadField'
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
import { isMongoConfigured } from '../../lib/backend'
import type {
  GiftSettings,
  WeddingMediaItem,
  WeddingProgramItem,
  WeddingSettings,
  WeddingVenue,
} from '../../types/wedding'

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
  onRefresh: () => Promise<void>
}> = ({ settings, onRefresh }) => {
  const [form, setForm] = useState<WeddingSettings>(settings)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSaved(false)
    try {
      await saveWeddingSettings(form)
      await onRefresh()
      setSaved(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 rounded-xl royal-gold-panel p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-royal-ink">Wedding Information &amp; Couple Portraits</h2>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg royal-gold-action px-4 py-2 text-xs font-medium transition"
        >
          <Save className="w-4 h-4 text-royal-ink" />
          <span>{saving ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </div>

      {saved && (
        <p className="rounded-lg bg-royal-ivory border border-royal-gold/55 px-3 py-2 text-xs text-royal-ink">
          Wedding information updated successfully.
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-royal-ink mb-1">Groom Name (Khmer)</label>
          <input
            type="text"
            value={form.groomNameKm}
            onChange={(e) => setForm({ ...form, groomNameKm: e.target.value })}
            className="khmer-body w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-royal-ink mb-1">Groom Name (English)</label>
          <input
            type="text"
            value={form.groomNameEn}
            onChange={(e) => setForm({ ...form, groomNameEn: e.target.value })}
            className="w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-royal-ink mb-1">Bride Name (Khmer)</label>
          <input
            type="text"
            value={form.brideNameKm}
            onChange={(e) => setForm({ ...form, brideNameKm: e.target.value })}
            className="khmer-body w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-royal-ink mb-1">Bride Name (English)</label>
          <input
            type="text"
            value={form.brideNameEn}
            onChange={(e) => setForm({ ...form, brideNameEn: e.target.value })}
            className="w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
          />
        </div>
        {PARENT_NAME_FIELDS.map(({ legend, fields }) => (
          <fieldset key={legend} className="min-w-0 space-y-3 rounded-lg border border-royal-gold/45 p-3">
            <legend className="px-1 text-xs font-semibold text-royal-ink">{legend}</legend>
            {fields.map(({ name, label }) => (
              <label key={name} className="block text-xs font-medium text-royal-ink">
                {label}
                <input
                  type="text"
                  name={name}
                  value={form[name] ?? ''}
                  onChange={(e) => setForm({ ...form, [name]: e.target.value })}
                  className="khmer-body mt-1 w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
                />
              </label>
            ))}
          </fieldset>
        ))}
        <div>
          <label className="block text-xs font-medium text-royal-ink mb-1">Wedding Date (Khmer Display)</label>
          <input
            type="text"
            value={form.weddingDateDisplayKm}
            onChange={(e) => setForm({ ...form, weddingDateDisplayKm: e.target.value })}
            className="khmer-body w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-royal-ink mb-1">Wedding Date (English Display)</label>
          <input
            type="text"
            value={form.weddingDateDisplayEn}
            onChange={(e) => setForm({ ...form, weddingDateDisplayEn: e.target.value })}
            className="w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-royal-ink mb-1">
            Event Countdown Target (ISO DateTime with +07:00 Cambodia Time)
          </label>
          <input
            type="text"
            value={form.eventDatetime}
            onChange={(e) => setForm({ ...form, eventDatetime: e.target.value })}
            className="w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm font-mono text-royal-ink"
          />
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-royal-ink mb-1">Invitation Message (Khmer)</label>
          <textarea
            rows={3}
            value={form.invitationMessageKm}
            onChange={(e) => setForm({ ...form, invitationMessageKm: e.target.value })}
            className="khmer-body w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-royal-ink mb-1">Invitation Message (English)</label>
          <textarea
            rows={2}
            value={form.invitationMessageEn}
            onChange={(e) => setForm({ ...form, invitationMessageEn: e.target.value })}
            className="w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-royal-ink mb-1">Thank-You Message (Khmer)</label>
          <textarea
            rows={3}
            value={form.thankYouMessageKm}
            onChange={(e) => setForm({ ...form, thankYouMessageKm: e.target.value })}
            className="khmer-body w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
          />
        </div>
        <div>
          <label className="khmer-body block text-xs font-medium text-royal-ink mb-1">
            សារជូនពរ (Blessing Message – Khmer)
          </label>
          <textarea
            rows={3}
            value={form.blessingMessageKm}
            onChange={(e) => setForm({ ...form, blessingMessageKm: e.target.value })}
            className="khmer-body w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <MediaUploadField
          label="Groom Portrait Photo"
          kind="image"
          folder="profiles"
          value={form.groomPhotoUrl}
          onChange={(url) => setForm({ ...form, groomPhotoUrl: url })}
        />
        <MediaUploadField
          label="Bride Portrait Photo"
          kind="image"
          folder="profiles"
          value={form.bridePhotoUrl}
          onChange={(url) => setForm({ ...form, bridePhotoUrl: url })}
        />
      </div>
    </form>
  )
}

// ---------------------------------------------------------------------------
// 2. Photo Gallery Manager
// ---------------------------------------------------------------------------
export const GalleryManager: React.FC<{
  gallery: WeddingMediaItem[]
  onRefresh: () => Promise<void>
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

  const moveItem = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= items.length) return
    const next = [...items]
    ;[next[idx], next[target]] = [next[target], next[idx]]
    setItems(next)
    await saveGalleryOrder(next)
    await onRefresh()
  }

  const handleCaptionSave = async () => {
    await saveGalleryOrder(items)
    await onRefresh()
  }

  return (
    <div className="space-y-5 rounded-xl royal-gold-panel p-5">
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
            className="inline-flex items-center gap-1.5 rounded-lg royal-gold-action px-4 py-2 text-xs font-medium transition"
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            <span>{uploading ? 'Compressing & Uploading...' : 'Upload Photos'}</span>
          </button>
          <button
            type="button"
            onClick={handleCaptionSave}
            className="inline-flex items-center gap-1.5 rounded-lg border border-royal-gold/50 px-3.5 py-2 text-xs font-medium text-royal-ink hover:bg-royal-ivory transition"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Order &amp; Captions</span>
          </button>
        </div>
      </div>

      {error && <p className="text-xs text-royal-ink">{error}</p>}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item, idx) => (
          <div key={item.id} className="rounded-xl border border-royal-gold/40 bg-royal-ivory/60 p-3 space-y-2.5">
            <img
              src={item.url}
              alt={item.title}
              className="h-44 w-full rounded-lg object-cover border border-royal-gold/30"
            />
            <input
              type="text"
              value={item.caption}
              onChange={(e) => {
                const next = [...items]
                next[idx] = { ...next[idx], caption: e.target.value }
                setItems(next)
              }}
              placeholder="Caption (Khmer or English)..."
              className="khmer-body w-full rounded-lg border border-royal-gold/35 bg-royal-ivory px-2.5 py-1.5 text-xs text-royal-ink"
            />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveItem(idx, -1)}
                  className="rounded p-1.5 border border-royal-gold/35 bg-royal-ivory disabled:opacity-40"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === items.length - 1}
                  onClick={() => moveItem(idx, 1)}
                  className="rounded p-1.5 border border-royal-gold/35 bg-royal-ivory disabled:opacity-40"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await deleteGalleryPhoto(item)
                  setItems(items.filter((x) => x.id !== item.id))
                  await onRefresh()
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-royal-champagne px-2.5 py-1.5 text-xs text-royal-ink hover:bg-royal-button"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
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
  onRefresh: () => Promise<void>
}> = ({ programs, onRefresh }) => {
  const [items, setItems] = useState<WeddingProgramItem[]>(programs)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleAdd = () => {
    setItems([
      ...items,
      {
        id: `prog-${Date.now()}`,
        titleKm: 'កម្មវិធីថ្មី',
        timeKm: '០៩:០០ ព្រឹក',
        locationKm: 'សាលពិធី Grand Ballroom',
        dateKm: 'ថ្ងៃសៅរ៍ ទី១២ ខែធ្នូ ឆ្នាំ២០២៦',
        iconKey: 'guests',
        sortOrder: items.length + 1,
        isVisible: true,
      },
    ])
  }

  const handleSave = async () => {
    setSaving(true)
    setSaved(false)
    await saveWeddingPrograms(items)
    await onRefresh()
    setSaving(false)
    setSaved(true)
  }

  return (
    <div className="space-y-4 rounded-xl royal-gold-panel p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-royal-ink">Wedding Program Timeline</h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex items-center gap-1 rounded-lg border border-royal-gold/50 px-3 py-2 text-xs font-medium text-royal-ink"
          >
            <Plus className="w-4 h-4" /> Add Item
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-lg royal-gold-action px-4 py-2 text-xs font-medium"
          >
            <Save className="w-4 h-4 text-royal-ink" />
            <span>{saving ? 'Saving...' : 'Save Program'}</span>
          </button>
        </div>
      </div>

      {saved && <p className="text-xs text-royal-ink">Wedding program saved.</p>}

      <div className="space-y-3">
        {items.map((item, idx) => (
          <div key={item.id} className="grid grid-cols-1 md:grid-cols-12 gap-2.5 rounded-xl border border-royal-gold/35 bg-royal-ivory/60 p-3">
            <input
              type="text"
              value={item.titleKm}
              onChange={(e) => {
                const next = [...items]
                next[idx] = { ...next[idx], titleKm: e.target.value }
                setItems(next)
              }}
              placeholder="Title (Khmer)"
              className="khmer-body md:col-span-4 rounded-lg border border-royal-gold/40 bg-royal-ivory px-2.5 py-1.5 text-xs text-royal-ink"
            />
            <input
              type="text"
              value={item.timeKm}
              onChange={(e) => {
                const next = [...items]
                next[idx] = { ...next[idx], timeKm: e.target.value }
                setItems(next)
              }}
              placeholder="Time (Khmer)"
              className="khmer-body md:col-span-2 rounded-lg border border-royal-gold/40 bg-royal-ivory px-2.5 py-1.5 text-xs text-royal-ink"
            />
            <input
              type="text"
              value={item.locationKm}
              onChange={(e) => {
                const next = [...items]
                next[idx] = { ...next[idx], locationKm: e.target.value }
                setItems(next)
              }}
              placeholder="Location"
              className="khmer-body md:col-span-3 rounded-lg border border-royal-gold/40 bg-royal-ivory px-2.5 py-1.5 text-xs text-royal-ink"
            />
            <select
              value={item.iconKey}
              onChange={(e) => {
                const next = [...items]
                next[idx] = { ...next[idx], iconKey: e.target.value as WeddingProgramItem['iconKey'] }
                setItems(next)
              }}
              className="md:col-span-2 rounded-lg border border-royal-gold/40 bg-royal-ivory px-2 py-1.5 text-xs text-royal-ink"
            >
              <option value="guests">Guests</option>
              <option value="blessings">Hair Cutting</option>
              <option value="ritual">Popil Ritual</option>
              <option value="lunch">Lunch</option>
              <option value="banquet">Dinner Banquet</option>
              <option value="cake">Dance &amp; Cake</option>
            </select>
            <div className="md:col-span-1 flex items-center justify-end gap-1">
              <button
                type="button"
                onClick={() => setItems(items.filter((_, i) => i !== idx))}
                className="rounded p-1.5 text-royal-ink hover:bg-royal-champagne"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// 4. Venue & Location Manager
// ---------------------------------------------------------------------------
export const VenueEditor: React.FC<{
  venue: WeddingVenue
  onRefresh: () => Promise<void>
}> = ({ venue, onRefresh }) => {
  const [form, setForm] = useState<WeddingVenue>(venue)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSaved(false)
    await saveWeddingVenue(form)
    await onRefresh()
    setSaving(false)
    setSaved(true)
  }

  return (
    <form onSubmit={handleSave} className="space-y-4 rounded-xl royal-gold-panel p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-royal-ink">Wedding Venue &amp; Google Maps</h2>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg royal-gold-action px-4 py-2 text-xs font-medium"
        >
          <Save className="w-4 h-4 text-royal-ink" />
          <span>{saving ? 'Saving...' : 'Save Venue'}</span>
        </button>
      </div>

      {saved && <p className="text-xs text-royal-ink">Venue information saved.</p>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-royal-ink mb-1">Venue Name (Khmer)</label>
          <input
            type="text"
            value={form.nameKm}
            onChange={(e) => setForm({ ...form, nameKm: e.target.value })}
            className="khmer-body w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-royal-ink mb-1">Venue Name (English)</label>
          <input
            type="text"
            value={form.nameEn}
            onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
            className="w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-royal-ink mb-1">Hall / Ballroom</label>
          <input
            type="text"
            value={form.hallName}
            onChange={(e) => setForm({ ...form, hallName: e.target.value })}
            className="w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-royal-ink mb-1">Address (Khmer)</label>
          <input
            type="text"
            value={form.addressKm}
            onChange={(e) => setForm({ ...form, addressKm: e.target.value })}
            placeholder="បញ្ចូលអាសយដ្ឋានពិតប្រាកដ..."
            className="khmer-body w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-royal-ink mb-1">Address (English)</label>
          <input
            type="text"
            value={form.addressEn}
            onChange={(e) => setForm({ ...form, addressEn: e.target.value })}
            placeholder="Enter exact street address..."
            className="w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-royal-ink mb-1">Latitude (Optional)</label>
          <input
            type="number"
            step="any"
            value={form.latitude ?? ''}
            onChange={(e) => setForm({ ...form, latitude: e.target.value ? Number(e.target.value) : null })}
            placeholder="e.g. 11.56..."
            className="w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-royal-ink mb-1">Longitude (Optional)</label>
          <input
            type="number"
            step="any"
            value={form.longitude ?? ''}
            onChange={(e) => setForm({ ...form, longitude: e.target.value ? Number(e.target.value) : null })}
            placeholder="e.g. 104.93..."
            className="w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-royal-ink mb-1">Google Maps Share URL</label>
          <input
            type="url"
            value={form.googleMapsUrl}
            onChange={(e) => setForm({ ...form, googleMapsUrl: e.target.value })}
            placeholder="https://maps.google.com/..."
            className="w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-xs text-royal-ink"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-royal-ink mb-1">Directions URL</label>
          <input
            type="url"
            value={form.directionsUrl}
            onChange={(e) => setForm({ ...form, directionsUrl: e.target.value })}
            placeholder="https://www.google.com/maps/dir/..."
            className="w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-xs text-royal-ink"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-royal-ink mb-1">Google Maps Embed URL (iframe src)</label>
          <input
            type="url"
            value={form.googleMapsEmbedUrl}
            onChange={(e) => setForm({ ...form, googleMapsEmbedUrl: e.target.value })}
            placeholder="https://www.google.com/maps/embed?pb=..."
            className="w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-xs text-royal-ink"
          />
        </div>
      </div>

      <MediaUploadField
        label="Venue Photograph"
        kind="image"
        folder="venue"
        value={form.venuePhotoUrl}
        onChange={(url) => setForm({ ...form, venuePhotoUrl: url })}
      />
    </form>
  )
}

// ---------------------------------------------------------------------------
// 5. Wedding Gift & KHQR Manager
// ---------------------------------------------------------------------------
export const GiftEditor: React.FC<{
  gift: GiftSettings
  settings: WeddingSettings
  onRefresh: () => Promise<void>
}> = ({ gift, settings, onRefresh }) => {
  const [form, setForm] = useState<GiftSettings>(gift)
  const [sectionEnabled, setSectionEnabled] = useState(settings.giftSectionEnabled)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSaved(false)
    await saveGiftSettings(form)
    await saveWeddingSettings({ ...settings, giftSectionEnabled: sectionEnabled })
    await onRefresh()
    setSaving(false)
    setSaved(true)
  }

  return (
    <form onSubmit={handleSave} className="space-y-4 rounded-xl royal-gold-panel p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-royal-ink">Wedding Gift &amp; Optional KHQR</h2>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg royal-gold-action px-4 py-2 text-xs font-medium"
        >
          <Save className="w-4 h-4 text-royal-ink" />
          <span>{saving ? 'Saving...' : 'Save Gift Settings'}</span>
        </button>
      </div>

      {saved && <p className="text-xs text-royal-ink">Gift settings saved.</p>}

      <div className="flex flex-wrap gap-6 text-sm text-royal-ink">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={sectionEnabled && form.isEnabled}
            onChange={(e) => {
              setSectionEnabled(e.target.checked)
              setForm({ ...form, isEnabled: e.target.checked })
            }}
          />
          <span>Display Wedding Gift Section on Public Invitation</span>
        </label>

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.showPaymentDetails}
            onChange={(e) => setForm({ ...form, showPaymentDetails: e.target.checked })}
          />
          <span>Display Configured Bank / KHQR Details</span>
        </label>
      </div>

      <div>
        <label className="block text-xs font-medium text-royal-ink mb-1">Gift Blessing Message (Khmer)</label>
        <textarea
          rows={2}
          value={form.messageKm}
          onChange={(e) => setForm({ ...form, messageKm: e.target.value })}
          className="khmer-body w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-royal-ink mb-1">Bank Name</label>
          <input
            type="text"
            value={form.bankName}
            onChange={(e) => setForm({ ...form, bankName: e.target.value })}
            placeholder="e.g. ABA Bank / ACLEDA Bank"
            className="w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-royal-ink mb-1">Account Holder Name</label>
          <input
            type="text"
            value={form.accountHolderName}
            onChange={(e) => setForm({ ...form, accountHolderName: e.target.value })}
            className="w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-royal-ink mb-1">Account Number</label>
          <input
            type="text"
            value={form.accountNumber}
            onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
            className="w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm font-mono text-royal-ink"
          />
        </div>
      </div>

      <MediaUploadField
        label="KHQR Payment Image"
        kind="image"
        folder="khqr"
        value={form.khqrImageUrl}
        onChange={(url) => setForm({ ...form, khqrImageUrl: url })}
      />
    </form>
  )
}

// ---------------------------------------------------------------------------
// 6. Background Music Manager
// ---------------------------------------------------------------------------
export const MusicEditor: React.FC<{
  settings: WeddingSettings
  onRefresh: () => Promise<void>
}> = ({ settings, onRefresh }) => {
  const [musicUrl, setMusicUrl] = useState(settings.musicUrl)
  const [musicTitle, setMusicTitle] = useState(settings.musicTitle)
  const [musicEnabled, setMusicEnabled] = useState(settings.musicEnabled)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    setSaved(false)
    await saveWeddingSettings({ ...settings, musicUrl, musicTitle, musicEnabled })
    await onRefresh()
    setSaving(false)
    setSaved(true)
  }

  return (
    <div className="space-y-4 rounded-xl royal-gold-panel p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-royal-ink">Background Khmer Instrumental Music</h2>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 rounded-lg royal-gold-action px-4 py-2 text-xs font-medium"
        >
          <Save className="w-4 h-4 text-royal-ink" />
          <span>{saving ? 'Saving...' : 'Save Music Settings'}</span>
        </button>
      </div>

      {saved && <p className="text-xs text-royal-ink">Music settings saved.</p>}

      <label className="flex items-center gap-2 text-sm text-royal-ink">
        <input
          type="checkbox"
          checked={musicEnabled}
          onChange={(e) => setMusicEnabled(e.target.checked)}
        />
        <span>Enable Background Wedding Music (plays after guest interaction &amp; after video)</span>
      </label>

      <div>
        <label className="block text-xs font-medium text-royal-ink mb-1">Track Display Title</label>
        <input
          type="text"
          value={musicTitle}
          onChange={(e) => setMusicTitle(e.target.value)}
          className="w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
        />
      </div>

      <MediaUploadField
        label="Instrumental Audio Track (MP3 / M4A / OGG / WAV)"
        kind="audio"
        folder="music"
        value={musicUrl}
        onChange={(url) => setMusicUrl(url)}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// 7. Website Settings Manager
// ---------------------------------------------------------------------------
export const WebsiteSettingsEditor: React.FC<{
  settings: WeddingSettings
  onRefresh: () => Promise<void>
}> = ({ settings, onRefresh }) => {
  const [siteTitle, setSiteTitle] = useState(settings.siteTitle)
  const [particlesEnabled, setParticlesEnabled] = useState(settings.particlesEnabled)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    setSaved(false)
    await saveWeddingSettings({ ...settings, siteTitle, particlesEnabled })
    await onRefresh()
    setSaving(false)
    setSaved(true)
  }

  return (
    <div className="space-y-5 rounded-xl royal-gold-panel p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-royal-ink">Website Settings &amp; Environment</h2>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 rounded-lg royal-gold-action px-4 py-2 text-xs font-medium"
        >
          <Save className="w-4 h-4 text-royal-ink" />
          <span>{saving ? 'Saving...' : 'Save Settings'}</span>
        </button>
      </div>

      {saved && <p className="text-xs text-royal-ink">Website settings saved.</p>}

      <div>
        <label className="block text-xs font-medium text-royal-ink mb-1">Browser Tab / SEO Title</label>
        <input
          type="text"
          value={siteTitle}
          onChange={(e) => setSiteTitle(e.target.value)}
          className="khmer-body w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-sm text-royal-ink"
        />
      </div>

      <label className="flex items-center gap-2 text-sm text-royal-ink">
        <input
          type="checkbox"
          checked={particlesEnabled}
          onChange={(e) => setParticlesEnabled(e.target.checked)}
        />
        <span>Enable Falling Golden Stars</span>
      </label>

      <div className="rounded-xl border border-royal-gold/35 bg-royal-ivory p-4 text-xs text-royal-ink space-y-2">
        <p className="font-semibold text-royal-ink">
          Backend Mode: {isMongoConfigured ? 'Connected to Neon Postgres' : 'Local Demo Storage Mode'}
        </p>
        {!isMongoConfigured && (
          <>
            <p>
              To connect the production MongoDB API and secure admin session, set{' '}
              <code>VITE_MONGODB_API_URL</code> in <code>.env</code>, then run the full-stack app with{' '}
              <code>vercel dev</code>. Server secrets are documented in <code>.env.example</code>.
            </p>
            <button
              type="button"
              onClick={async () => {
                resetDemoState()
                await onRefresh()
              }}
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
