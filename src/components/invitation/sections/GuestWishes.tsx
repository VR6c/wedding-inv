import { useEffect, useRef, useState } from 'react'
import { Heart, Pencil, Send, Trash2 } from 'lucide-react'
import sampeah from '../../../assets/sampeah-thank-you.webp'
import { KbachDivider } from '../../cultural/KbachOrnament'
import { MAX_WISH_LENGTH } from '../../../lib/guestWishes'
import { toKhmerNumerals } from '../../../lib/utils'
import { saveGuestWish } from '../../../lib/weddingApi'
import type { GuestWish } from '../../../types/wedding'

interface GuestWishesProps {
  token: string
  author: string
  initialWish?: GuestWish
  otherWishes: GuestWish[]
}

function WishMessage({ wish }: { wish: GuestWish }) {
  return (
    <blockquote className="text-left [overflow-wrap:anywhere]">
      <p className="flex items-center gap-2 font-semibold text-royal-gold">
        <Heart className="size-4 shrink-0" aria-hidden="true" />
        {wish.author}
      </p>
      <p className="mt-1 whitespace-pre-wrap text-royal-ink">{wish.message}</p>
    </blockquote>
  )
}

export function GuestWishes({ token, author, initialWish, otherWishes }: GuestWishesProps) {
  const [wish, setWish] = useState(initialWish ?? null)
  const [draft, setDraft] = useState(initialWish?.message ?? '')
  const [editing, setEditing] = useState(false)
  const [showThanks, setShowThanks] = useState(false)
  const confirmation = useRef<HTMLDivElement>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)
  const [visibleCount, setVisibleCount] = useState(3)

  useEffect(() => {
    if (showThanks) confirmation.current?.scrollIntoView({ block: 'nearest' })
  }, [showThanks])

  const save = async (message: string | null) => {
    if (saving) return
    setSaving(true)
    setError(false)
    try {
      const saved = await saveGuestWish(token, message)
      setShowThanks(!wish && !!saved)
      setWish(saved)
      setDraft(saved?.message ?? '')
      setEditing(false)
    } catch {
      setError(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section lang="km" aria-labelledby="guest-wishes-title" className="khmer-body mx-auto max-w-xl text-sm sm:text-base">
      <KbachDivider className="mb-4 mt-7 w-44" />
      <h3 id="guest-wishes-title" className="khmer-heading sunset-gold-heading invitation-gold-lettering text-base sm:text-xl">
        សារជូនពរពីភ្ញៀវកិត្តិយស
      </h3>

      <div role="status" ref={confirmation}>
        {showThanks && (
          <div className="mt-5 text-center" data-invitation-reveal="">
            <img
              src={sampeah}
              alt="កូនកំលោះ និងកូនក្រមុំសំពះ"
              width={640}
              height={480}
              className="mx-auto h-auto w-48 max-w-full drop-shadow-lg sm:w-60"
            />
            <p className="guest-wish-author invitation-gold-lettering mt-2 text-2xl leading-[2] sm:text-3xl">
              សូមអរគុណ
            </p>
          </div>
        )}
      </div>

      {wish && !editing ? (
        <div className="mt-4 rounded-2xl border border-royal-gold/50 bg-royal-background/50 p-4">
          <div aria-live="polite"><WishMessage wish={wish} /></div>
          <div className="mt-3 flex justify-end gap-4 text-sm text-royal-muted">
            <button type="button" disabled={saving} className="inline-flex items-center gap-1.5 py-1 hover:text-royal-ink"
              onClick={() => { setError(false); setShowThanks(false); setEditing(true) }}>
              <Pencil className="size-4" aria-hidden="true" /> កែប្រែ
            </button>
            <button type="button" disabled={saving} className="inline-flex items-center gap-1.5 py-1 hover:text-royal-ink"
              onClick={() => { if (window.confirm('តើលោកអ្នកចង់លុបសារជូនពរនេះមែនទេ?')) void save(null) }}>
              <Trash2 className="size-4" aria-hidden="true" /> លុប
            </button>
          </div>
        </div>
      ) : (
        <form className="mt-4" onSubmit={(event) => {
          event.preventDefault()
          if (draft.trim()) void save(draft.trim())
        }}>
          <label htmlFor="guest-wish" className="guest-wish-author invitation-gold-lettering block break-words leading-[2]">
            សាជូន​ពរពី ៖ {author}
          </label>
          <textarea
            id="guest-wish"
            rows={3}
            required
            disabled={saving}
            maxLength={MAX_WISH_LENGTH}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="សូមសរសេរសារជូនពរដល់គូស្វាមីភរិយាថ្មី…"
            className="khmer-body mt-2 block w-full resize-y rounded-2xl border border-royal-gold/60 bg-royal-background/65 px-4 py-3 text-base text-royal-ink placeholder:text-royal-muted/80 focus:outline-none focus:ring-2 focus:ring-royal-gold"
          />
          <p className="khmer-body mt-2 text-right text-xs text-royal-muted">
            {toKhmerNumerals(draft.length)}/{toKhmerNumerals(MAX_WISH_LENGTH)}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            {editing && (
              <button type="button" disabled={saving} onClick={() => {
                setDraft(wish?.message ?? '')
                setEditing(false)
                setError(false)
              }} className="px-2 py-2 text-royal-muted">បោះបង់</button>
            )}
            <button
              type="submit"
              disabled={saving || !draft.trim()}
              className="royal-gold-action inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 py-2 font-bold disabled:opacity-70"
            >
              <Send className="size-4" aria-hidden="true" />
              {saving ? 'កំពុងរក្សាទុក…' : editing ? 'រក្សាទុក' : 'ផ្ញើសារជូនពរ'}
            </button>
          </div>
        </form>
      )}
      {error && <p role="alert" className="mt-3 text-royal-ink">មិនអាចរក្សាទុកបានទេ។ សូមព្យាយាមម្ដងទៀត។</p>}

      {otherWishes.length > 0 && (
        <ul className="mt-5 divide-y divide-royal-gold/30 border-t border-royal-gold/30">
          {otherWishes.slice(0, visibleCount).map((entry, index) => (
            <li key={index} className="py-4"><WishMessage wish={entry} /></li>
          ))}
        </ul>
      )}
      {visibleCount < otherWishes.length && (
        <button type="button" className="sunset-button" onClick={() => setVisibleCount(visibleCount + 5)}>
          មើលសារបន្ថែម
        </button>
      )}
    </section>
  )
}
