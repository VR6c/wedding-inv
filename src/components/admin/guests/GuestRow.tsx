import React, { useState } from 'react'
import { Check, Copy, X, Edit3, ExternalLink, MessageCircle, RefreshCw, Send, ShieldBan, ShieldCheck, Trash2 } from 'lucide-react'
import { buildTelegramShareUrl, buildWhatsAppShareUrl, formatRelativeTime, getGuestTypeLabel, getInvitePath } from '../../../lib/utils'
import type { GuestWithInvitation } from '../../../types/wedding'

interface GuestRowProps {
  guest: GuestWithInvitation
  copied: boolean
  onCopy: (token: string) => void
  onEdit: () => void
  onToggleActive: () => void
  onSaveSlug: (slug: string) => Promise<void>
  onRegenerate: () => void
  onDelete: () => void
}

export const GuestRow: React.FC<GuestRowProps> = ({ guest, copied, onCopy, onEdit, onToggleActive, onSaveSlug, onRegenerate, onDelete }) => {
  const [editingSlug, setEditingSlug] = useState(false)
  const [slugDraft, setSlugDraft] = useState('')
  const inv = guest.invitation
  const typeBadge = getGuestTypeLabel(guest.guestType)
  const startEditSlug = () => {
    setSlugDraft(inv?.slug ?? inv?.token ?? '')
    setEditingSlug(true)
  }
  const commitSlug = async () => {
    const next = slugDraft.trim()
    setEditingSlug(false)
    if (next && next !== (inv?.slug ?? inv?.token)) await onSaveSlug(next)
  }
  return (
      <tr className="hover:bg-royal-ivory/60 transition">
        <td className="px-4 py-3">
          <p className="khmer-body font-semibold text-royal-ink">{guest.nameKm}</p>
          {guest.nameEn && <p className="text-xs text-royal-muted">{guest.nameEn}</p>}
          {guest.phone && <p className="text-[11px] text-royal-muted">{guest.phone}</p>}
          {inv?.wish && (
            <details className="mt-1 text-xs">
              <summary className="cursor-pointer text-royal-gold">Wedding wish</summary>
              <p className="khmer-body mt-1 whitespace-pre-wrap [overflow-wrap:anywhere]">{inv.wish.message}</p>
            </details>
          )}
        </td>
        <td className="px-4 py-3 whitespace-nowrap">
          <span className="inline-flex rounded-full bg-royal-champagne/70 px-2.5 py-0.5 text-xs text-royal-ink border border-royal-gold/30">
            {typeBadge.en}
          </span>
        </td>
        <td className="px-4 py-3">
          {inv ? (
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-1.5">
                {editingSlug ? (
                  <>
                    <input
                      autoFocus
                      value={slugDraft}
                      onChange={(e) => setSlugDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void commitSlug()
                        if (e.key === 'Escape') setEditingSlug(false)
                      }}
                      className="w-44 rounded border border-royal-gold/50 bg-royal-ivory px-2 py-0.5 text-xs font-mono text-royal-ink outline-none focus:border-royal-gold"
                    />
                    <button type="button" onClick={() => void commitSlug()} title="Save link" className="rounded p-1 hover:bg-royal-champagne text-royal-ink">
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={() => setEditingSlug(false)} title="Cancel" className="rounded p-1 hover:bg-royal-champagne text-royal-ink">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </>
                ) : (
                  <>
                    <code className="rounded bg-royal-ivory px-2 py-0.5 text-xs font-mono text-royal-ink border border-royal-gold/30">
                      {inv.slug ?? inv.token}
                    </code>
                    <button type="button" onClick={startEditSlug} title="Edit link name" className="rounded p-1 hover:bg-royal-champagne text-royal-ink">
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => onCopy(inv.slug ?? inv.token)}
                  title="Copy invitation link"
                  className="rounded p-1 hover:bg-royal-champagne text-royal-ink"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-royal-ink" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
                <a
                  href={getInvitePath(inv.slug ?? inv.token)}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Preview invitation"
                  className="rounded p-1 hover:bg-royal-champagne text-royal-ink"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                <a
                  href={buildTelegramShareUrl(inv.slug ?? inv.token, guest.nameKm)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-royal-ink hover:underline"
                >
                  <Send className="w-3 h-3" /> Telegram
                </a>
                <a
                  href={buildWhatsAppShareUrl(inv.slug ?? inv.token, guest.nameKm)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-royal-ink hover:underline"
                >
                  <MessageCircle className="w-3 h-3" /> WhatsApp
                </a>
              </div>
            </div>
          ) : (
            <span className="text-xs text-royal-muted">No token</span>
          )}
        </td>
        <td className="px-4 py-3 whitespace-nowrap">
          {!inv?.isActive ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-royal-champagne px-2.5 py-0.5 text-xs text-royal-ink border border-royal-gold/55">
              Disabled
            </span>
          ) : inv.openedAt ? (
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-royal-ivory px-2.5 py-0.5 text-xs text-royal-ink border border-royal-gold/55">
                Opened ({inv.openCount}x)
              </span>
              <p className="text-[11px] text-royal-muted mt-0.5">
                {formatRelativeTime(inv.openedAt)}
              </p>
            </div>
          ) : (
            <span className="inline-flex rounded-full bg-royal-champagne px-2.5 py-0.5 text-xs text-royal-ink border border-royal-gold/55">
              Unopened
            </span>
          )}
        </td>
        <td className="px-4 py-3 whitespace-nowrap">
          {inv?.rsvpStatus === 'attending' ? (
            <span className="inline-flex rounded-full bg-royal-button px-2.5 py-0.5 text-xs text-royal-ink">
              Attending ({inv.rsvpGuestsCount ?? guest.expectedPartySize})
            </span>
          ) : inv?.rsvpStatus === 'declined' ? (
            <span className="inline-flex rounded-full bg-royal-champagne px-2.5 py-0.5 text-xs text-royal-ink border border-royal-gold/55">
              Declined
            </span>
          ) : (
            <span className="text-xs text-royal-muted">Pending RSVP</span>
          )}
        </td>
        <td className="px-4 py-3 text-right whitespace-nowrap">
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={onEdit}
              title="Edit guest"
              className="rounded-lg p-1.5 text-royal-ink hover:bg-royal-champagne transition"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            {inv && (
              <>
                <button
                  type="button"
                  onClick={onToggleActive}
                  title={inv.isActive ? 'Disable invitation' : 'Enable invitation'}
                  className="rounded-lg p-1.5 text-royal-ink hover:bg-royal-champagne transition"
                >
                  {inv.isActive ? (
                    <ShieldBan className="w-4 h-4 text-royal-ink" />
                  ) : (
                    <ShieldCheck className="w-4 h-4 text-royal-ink" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={onRegenerate}
                  title="Regenerate non-guessable token"
                  className="rounded-lg p-1.5 text-royal-ink hover:bg-royal-champagne transition"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onDelete}
              title="Delete guest"
              className="rounded-lg p-1.5 text-royal-ink hover:bg-royal-champagne transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </td>
      </tr>
  )
}
