import React, { useRef, useState } from 'react'
import { Loader2, Trash2, Upload } from 'lucide-react'
import { uploadWeddingMediaFile } from '../../lib/weddingApi'

interface MediaUploadFieldProps {
  label: string
  kind: 'image' | 'video' | 'audio'
  folder: string
  value: string
  onChange: (url: string, meta?: { storagePath: string; width?: number; height?: number }) => void
  helperText?: string
}

export const MediaUploadField: React.FC<MediaUploadFieldProps> = ({
  label,
  kind,
  folder,
  value,
  onChange,
  helperText,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const acceptMap = {
    image: 'image/jpeg,image/png,image/webp,image/avif',
    video: 'video/mp4,video/webm,video/quicktime',
    audio: 'audio/mpeg,audio/mp3,audio/mp4,audio/ogg,audio/wav',
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      const uploaded = await uploadWeddingMediaFile(file, kind, folder)
      onChange(uploaded.url, {
        storagePath: uploaded.storagePath,
        width: uploaded.width,
        height: uploaded.height,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="rounded-xl border border-royal-gold/40 bg-royal-ivory/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="text-sm font-semibold text-royal-ink">{label}</span>
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept={acceptMap[kind]}
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg royal-gold-action px-3 py-1.5 text-xs font-medium transition disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            <span>{uploading ? 'Uploading...' : `Upload ${kind}`}</span>
          </button>

          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="inline-flex items-center gap-1 rounded-lg border border-royal-gold/55 bg-royal-champagne px-2.5 py-1.5 text-xs text-royal-ink hover:bg-royal-button transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove</span>
            </button>
          )}
        </div>
      </div>

      {helperText && <p className="text-xs text-royal-muted mb-3">{helperText}</p>}

      {kind === 'image' && value && (
        <img
          src={value}
          alt={label}
          className="h-36 w-auto rounded-lg border border-royal-gold/40 object-cover bg-royal-ivory"
        />
      )}

      {kind === 'video' && value && (
        <video
          src={value}
          controls
          playsInline
          className="max-h-48 w-full rounded-lg border border-royal-gold/40 bg-royal-background"
        />
      )}

      {kind === 'audio' && value && (
        <audio src={value} controls className="w-full mt-2" />
      )}

      <input
        type="url"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={`Or paste direct ${kind} URL...`}
        className="mt-3 w-full rounded-lg border border-royal-gold/40 bg-royal-ivory px-3 py-1.5 text-xs text-royal-ink focus:outline-none focus:ring-1 focus:ring-royal-gold"
      />

      {error && <p className="mt-2 text-xs text-royal-ink">{error}</p>}
    </div>
  )
}
