import React, { useMemo, useRef, useState } from 'react'
import {
  Check,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldBan,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react'
import { exportGuestsToSpreadsheet, parseGuestSpreadsheet } from '../../lib/guestExcel'
import {
  buildTelegramShareUrl,
  buildWhatsAppShareUrl,
  formatRelativeTime,
  getGuestTypeLabel,
  getInviteUrl,
} from '../../lib/utils'
import {
  bulkImportGuests,
  deleteGuest,
  regenerateInvitationToken,
  toggleInvitationStatus,
  upsertGuestWithInvitation,
} from '../../lib/weddingApi'
import type { GuestType, GuestWithInvitation } from '../../types/wedding'

interface GuestsManagerProps {
  guests: GuestWithInvitation[]
  onRefresh: () => Promise<void>
}

export const GuestsManager: React.FC<GuestsManagerProps> = ({ guests, onRefresh }) => {
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | GuestType>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'opened' | 'unopened' | 'disabled'>('all')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  // Modal state for Add / Edit
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingGuest, setEditingGuest] = useState<GuestWithInvitation | null>(null)
  const [nameKm, setNameKm] = useState('')
  const [nameEn, setNameEn] = useState('')
  const [guestType, setGuestType] = useState<GuestType>('individual')
  const [phone, setPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [expectedPartySize, setExpectedPartySize] = useState(1)
  const [isActive, setIsActive] = useState(true)

  // Bulk generator modal
  const [bulkModalOpen, setBulkModalOpen] = useState(false)
  const [bulkLines, setBulkLines] = useState('')
  const [bulkType, setBulkType] = useState<GuestType>('individual')

  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const filteredGuests = useMemo(() => {
    const q = search.trim().toLowerCase()
    return guests.filter((g) => {
      if (typeFilter !== 'all' && g.guestType !== typeFilter) return false
      const active = g.invitation?.isActive ?? false
      const opened = Boolean(g.invitation?.openedAt)
      if (statusFilter === 'opened' && !opened) return false
      if (statusFilter === 'unopened' && (opened || !active)) return false
      if (statusFilter === 'disabled' && active) return false

      if (!q) return true
      return (
        g.nameKm.toLowerCase().includes(q) ||
        g.nameEn.toLowerCase().includes(q) ||
        g.phone.toLowerCase().includes(q) ||
        (g.invitation?.token ?? '').toLowerCase().includes(q)
      )
    })
  }, [guests, search, typeFilter, statusFilter])

  const openAddModal = () => {
    setEditingGuest(null)
    setNameKm('')
    setNameEn('')
    setGuestType('individual')
    setPhone('')
    setNotes('')
    setExpectedPartySize(1)
    setIsActive(true)
    setEditorOpen(true)
  }

  const openEditModal = (guest: GuestWithInvitation) => {
    setEditingGuest(guest)
    setNameKm(guest.nameKm)
    setNameEn(guest.nameEn)
    setGuestType(guest.guestType)
    setPhone(guest.phone)
    setNotes(guest.notes)
    setExpectedPartySize(guest.expectedPartySize)
    setIsActive(guest.invitation?.isActive ?? true)
    setEditorOpen(true)
  }

  const handleSaveGuest = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nameKm.trim()) return
    setBusy(true)
    try {
      await upsertGuestWithInvitation({
        id: editingGuest?.id,
        nameKm: nameKm.trim(),
        nameEn: nameEn.trim(),
        guestType,
        phone: phone.trim(),
        notes: notes.trim(),
        expectedPartySize,
        isActive,
      })
      setEditorOpen(false)
      setFeedback(editingGuest ? 'Guest updated.' : 'Guest & unique invitation link generated.')
      await onRefresh()
    } finally {
      setBusy(false)
    }
  }

  const handleBulkGenerate = async (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = bulkLines
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [kmPart, enPart] = line.split('|').map((s) => s.trim())
        return {
          nameKm: kmPart,
          nameEn: enPart || '',
          guestType: bulkType,
          phone: '',
          notes: 'Bulk generated',
          expectedPartySize: bulkType === 'couple' ? 2 : bulkType === 'family' ? 4 : 1,
        }
      })

    if (parsed.length === 0) return
    setBusy(true)
    try {
      const count = await bulkImportGuests(parsed)
      setBulkModalOpen(false)
      setBulkLines('')
      setFeedback(`Generated ${count} personalized invitation links.`)
      await onRefresh()
    } finally {
      setBusy(false)
    }
  }

  const handleImportSpreadsheet = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setBusy(true)
    try {
      const rows = await parseGuestSpreadsheet(file)
      if (rows.length === 0) {
        setFeedback('No valid guest rows found in the uploaded file.')
      } else {
        const count = await bulkImportGuests(rows)
        setFeedback(`Imported ${count} guests from ${file.name}.`)
        await onRefresh()
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to parse spreadsheet.')
    } finally {
      setBusy(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleCopy = async (token: string, id: string) => {
    try {
      await navigator.clipboard.writeText(getInviteUrl(token))
      setCopiedId(id)
      window.setTimeout(() => setCopiedId(null), 1800)
    } catch {
      // Ignore clipboard permission errors
    }
  }

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl royal-gold-panel p-4">
        <div>
          <h2 className="text-lg font-semibold text-royal-ink">Guest &amp; Invitation Management</h2>
          <p className="text-xs text-royal-muted">
            Generate non-guessable links, share via Telegram/WhatsApp, and track Opens vs Attendance separately.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-lg royal-gold-action px-3.5 py-2 text-xs font-medium transition"
          >
            <Plus className="w-4 h-4 text-royal-ink" />
            <span>Add Guest</span>
          </button>

          <button
            type="button"
            onClick={() => setBulkModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-royal-champagne px-3.5 py-2 text-xs font-medium text-royal-ink border border-royal-gold/50 hover:bg-royal-gold/25 transition"
          >
            <Users className="w-4 h-4" />
            <span>Bulk Generate</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleImportSpreadsheet}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-royal-gold/50 bg-royal-ivory px-3 py-2 text-xs font-medium text-royal-ink hover:bg-royal-ivory transition"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import CSV/Excel</span>
          </button>

          <button
            type="button"
            onClick={() => exportGuestsToSpreadsheet(filteredGuests, 'xlsx')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-royal-gold/50 bg-royal-ivory px-3 py-2 text-xs font-medium text-royal-ink hover:bg-royal-ivory transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Excel</span>
          </button>

          <button
            type="button"
            onClick={() => exportGuestsToSpreadsheet(filteredGuests, 'csv')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-royal-gold/50 bg-royal-ivory px-3 py-2 text-xs font-medium text-royal-ink hover:bg-royal-ivory transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center justify-between rounded-lg border border-royal-gold/50 bg-royal-champagne/60 px-4 py-2.5 text-xs text-royal-ink">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-royal-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Khmer/English name, phone, token..."
            className="w-full rounded-lg border border-royal-gold/40 bg-royal-ivory pl-9 pr-3 py-2 text-sm text-royal-ink focus:outline-none focus:ring-1 focus:ring-royal-gold"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | GuestType)}
          className="rounded-lg border border-royal-gold/40 bg-royal-ivory px-3 py-2 text-sm text-royal-ink focus:outline-none focus:ring-1 focus:ring-royal-gold"
        >
          <option value="all">All Guest Types</option>
          <option value="individual">Individual (ភ្ញៀវកិត្តិយស)</option>
          <option value="couple">Couple (គូស្វាមីភរិយា)</option>
          <option value="family">Family (ក្រុមគ្រួសារ)</option>
          <option value="company">Company (ស្ថាប័ន / ក្រុមហ៊ុន)</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'all' | 'opened' | 'unopened' | 'disabled')
          }
          className="rounded-lg border border-royal-gold/40 bg-royal-ivory px-3 py-2 text-sm text-royal-ink focus:outline-none focus:ring-1 focus:ring-royal-gold"
        >
          <option value="all">All Invitation Statuses</option>
          <option value="opened">Opened Invitations</option>
          <option value="unopened">Unopened Invitations</option>
          <option value="disabled">Disabled Links</option>
        </select>
      </div>

      {/* Guests Table */}
      <div className="overflow-x-auto rounded-xl royal-gold-panel">
        <table className="min-w-full divide-y divide-royal-gold/20 text-left text-xs sm:text-sm">
          <thead className="bg-royal-champagne/45 text-royal-ink">
            <tr>
              <th className="px-4 py-3 font-semibold">Guest Name</th>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold">Token &amp; Link</th>
              <th className="px-4 py-3 font-semibold">Opening Status</th>
              <th className="px-4 py-3 font-semibold">Attendance (RSVP)</th>
              <th className="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-royal-gold/15">
            {filteredGuests.map((guest) => {
              const inv = guest.invitation
              const typeBadge = getGuestTypeLabel(guest.guestType)
              return (
                <tr key={guest.id} className="hover:bg-royal-ivory/60 transition">
                  <td className="px-4 py-3">
                    <p className="khmer-body font-semibold text-royal-ink">{guest.nameKm}</p>
                    {guest.nameEn && <p className="text-xs text-royal-muted">{guest.nameEn}</p>}
                    {guest.phone && <p className="text-[11px] text-royal-muted">{guest.phone}</p>}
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
                          <code className="rounded bg-royal-ivory px-2 py-0.5 text-xs font-mono text-royal-ink border border-royal-gold/30">
                            {inv.token}
                          </code>
                          <button
                            type="button"
                            onClick={() => handleCopy(inv.token, guest.id)}
                            title="Copy invitation link"
                            className="rounded p-1 hover:bg-royal-champagne text-royal-ink"
                          >
                            {copiedId === guest.id ? (
                              <Check className="w-3.5 h-3.5 text-royal-ink" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <a
                            href={`/invite/${inv.token}`}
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
                            href={buildTelegramShareUrl(inv.token, guest.nameKm)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-royal-ink hover:underline"
                          >
                            <Send className="w-3 h-3" /> Telegram
                          </a>
                          <a
                            href={buildWhatsAppShareUrl(inv.token, guest.nameKm)}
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
                        onClick={() => openEditModal(guest)}
                        title="Edit guest"
                        className="rounded-lg p-1.5 text-royal-ink hover:bg-royal-champagne transition"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {inv && (
                        <>
                          <button
                            type="button"
                            onClick={async () => {
                              await toggleInvitationStatus(inv.id, !inv.isActive)
                              await onRefresh()
                            }}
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
                            onClick={async () => {
                              await regenerateInvitationToken(inv.id)
                              setFeedback(`Regenerated new token for ${guest.nameKm}.`)
                              await onRefresh()
                            }}
                            title="Regenerate non-guessable token"
                            className="rounded-lg p-1.5 text-royal-ink hover:bg-royal-champagne transition"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteGuest(guest.id)
                          setFeedback(`Deleted ${guest.nameKm}.`)
                          await onRefresh()
                        }}
                        title="Delete guest"
                        className="rounded-lg p-1.5 text-royal-ink hover:bg-royal-champagne transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
            {filteredGuests.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-royal-muted">
                  No matching guests found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Guest Modal */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-royal-background/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl royal-gold-panel p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-royal-ink">
                {editingGuest ? 'Edit Guest & Invitation' : 'Add New Guest'}
              </h3>
              <button type="button" onClick={() => setEditorOpen(false)}>
                <X className="w-5 h-5 text-royal-ink" />
              </button>
            </div>

            <form onSubmit={handleSaveGuest} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-royal-ink mb-1">
                  Guest Name (Khmer) *
                </label>
                <input
                  type="text"
                  required
                  value={nameKm}
                  onChange={(e) => setNameKm(e.target.value)}
                  placeholder="ឧ. លោក សុខ វិបុល ព្រមទាំងក្រុមគ្រួសារ"
                  className="khmer-body w-full rounded-lg border border-royal-gold/45 bg-royal-ivory px-3 py-2 text-sm text-royal-ink focus:outline-none focus:ring-1 focus:ring-royal-gold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-royal-ink mb-1">
                  Guest Name (English)
                </label>
                <input
                  type="text"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="e.g. Mr. Sok Vibol & Family"
                  className="w-full rounded-lg border border-royal-gold/45 bg-royal-ivory px-3 py-2 text-sm text-royal-ink focus:outline-none focus:ring-1 focus:ring-royal-gold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-royal-ink mb-1">
                    Guest Type
                  </label>
                  <select
                    value={guestType}
                    onChange={(e) => setGuestType(e.target.value as GuestType)}
                    className="w-full rounded-lg border border-royal-gold/45 bg-royal-ivory px-3 py-2 text-sm text-royal-ink"
                  >
                    <option value="individual">Individual</option>
                    <option value="couple">Couple</option>
                    <option value="family">Family</option>
                    <option value="company">Company</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-royal-ink mb-1">
                    Expected Party Size
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={expectedPartySize}
                    onChange={(e) => setExpectedPartySize(Number(e.target.value))}
                    className="w-full rounded-lg border border-royal-gold/45 bg-royal-ivory px-3 py-2 text-sm text-royal-ink"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-royal-ink mb-1">Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+855 12 ..."
                    className="w-full rounded-lg border border-royal-gold/45 bg-royal-ivory px-3 py-2 text-sm text-royal-ink"
                  />
                </div>

                <label className="flex items-center gap-2 pt-5 text-sm text-royal-ink">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="rounded border-royal-gold text-royal-ink"
                  />
                  <span>Invitation Link Active</span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-medium text-royal-ink mb-1">Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Table or VIP note..."
                  className="w-full rounded-lg border border-royal-gold/45 bg-royal-ivory px-3 py-2 text-sm text-royal-ink"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="rounded-lg border border-royal-gold/50 px-4 py-2 text-xs font-medium text-royal-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg royal-gold-action px-5 py-2 text-xs font-medium transition"
                >
                  {busy ? 'Saving...' : 'Save Guest'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Generate Modal */}
      {bulkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-royal-background/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl royal-gold-panel p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold text-royal-ink">
                Bulk Generate Invitations
              </h3>
              <button type="button" onClick={() => setBulkModalOpen(false)}>
                <X className="w-5 h-5 text-royal-ink" />
              </button>
            </div>
            <p className="text-xs text-royal-muted mb-3">
              Enter one guest per line. Optionally separate Khmer and English names with <code>|</code> (e.g. <code>លោក សុខា | Mr. Sokha</code>).
            </p>
            <form onSubmit={handleBulkGenerate} className="space-y-3">
              <select
                value={bulkType}
                onChange={(e) => setBulkType(e.target.value as GuestType)}
                className="w-full rounded-lg border border-royal-gold/45 bg-royal-ivory px-3 py-2 text-sm text-royal-ink"
              >
                <option value="individual">Default Type: Individual</option>
                <option value="couple">Default Type: Couple</option>
                <option value="family">Default Type: Family</option>
                <option value="company">Default Type: Company</option>
              </select>

              <textarea
                rows={6}
                required
                value={bulkLines}
                onChange={(e) => setBulkLines(e.target.value)}
                placeholder={'លោក សុខ ដារ៉ា | Mr. Sok Dara\nក្រុមហ៊ុន ភ្នំពេញ | Phnom Penh Corp'}
                className="khmer-body w-full rounded-lg border border-royal-gold/45 bg-royal-ivory p-3 text-sm text-royal-ink focus:outline-none focus:ring-1 focus:ring-royal-gold"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBulkModalOpen(false)}
                  className="rounded-lg border border-royal-gold/50 px-4 py-2 text-xs font-medium text-royal-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg royal-gold-action px-5 py-2 text-xs font-medium transition"
                >
                  {busy ? 'Generating...' : 'Generate Unique Links'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
