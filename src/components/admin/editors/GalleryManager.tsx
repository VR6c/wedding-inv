import React, { useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Loader2, Save, Trash2, Upload } from 'lucide-react'
import { addGalleryPhoto, deleteGalleryPhoto, saveGalleryOrder, uploadWeddingMediaFile } from '../../../lib/weddingApi'
import type { WeddingMediaItem } from '../../../types/wedding'
import { ITEM_CARD, OUTLINE_BUTTON, PANEL, patchAt } from './shared'
import type { OnRefresh } from './shared'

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
