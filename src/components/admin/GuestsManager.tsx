import React, { useMemo, useRef, useState } from 'react'
import { Download, Plus, Search, Upload, Users, X } from 'lucide-react'
import { exportGuestsToSpreadsheet, parseGuestSpreadsheet } from '../../lib/guestExcel'
import { getInviteUrl } from '../../lib/utils'
import {
  bulkImportGuests,
  deleteGuest,
  regenerateInvitationToken,
  updateInvitationSlug,
  toggleInvitationStatus,
  upsertGuestWithInvitation,
} from '../../lib/weddingApi'
import type { GuestType, GuestWithInvitation } from '../../types/wedding'
import Select from '../ui/Select'
import { BulkGenerateModal } from './guests/BulkGenerateModal'
import type { BulkGuestRow } from './guests/BulkGenerateModal'
import { GuestEditorModal } from './guests/GuestEditorModal'
import type { GuestInput } from './guests/GuestEditorModal'
import { GuestRow } from './guests/GuestRow'

interface GuestsManagerProps {
  guests: GuestWithInvitation[]
  onRefresh: () => Promise<void>
}

type StatusFilter = 'all' | 'opened' | 'unopened' | 'disabled'

export const GuestsManager: React.FC<GuestsManagerProps> = ({ guests, onRefresh }) => {
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | GuestType>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  // `undefined` = closed, `null` = adding a new guest, otherwise editing that guest.
  const [editing, setEditing] = useState<GuestWithInvitation | null | undefined>(undefined)
  const [bulkModalOpen, setBulkModalOpen] = useState(false)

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
        (g.invitation?.token ?? '').toLowerCase().includes(q) ||
        (g.invitation?.slug ?? '').toLowerCase().includes(q)
      )
    })
  }, [guests, search, typeFilter, statusFilter])

  /** Runs a mutation, then refreshes the list; failures surface in the feedback banner. */
  const perform = async (action: () => Promise<string | null>, fallbackError: string) => {
    setBusy(true)
    try {
      const message = await action()
      if (message) setFeedback(message)
      await onRefresh()
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : fallbackError)
    } finally {
      setBusy(false)
    }
  }

  const handleSaveGuest = (input: GuestInput) =>
    perform(async () => {
      await upsertGuestWithInvitation(input)
      const wasEditing = Boolean(editing)
      setEditing(undefined)
      return wasEditing ? 'Guest updated.' : 'Guest & unique invitation link generated.'
    }, 'Could not save the guest.')

  const handleBulkGenerate = (rows: BulkGuestRow[]) =>
    perform(async () => {
      const count = await bulkImportGuests(rows)
      setBulkModalOpen(false)
      return `Generated ${count} personalized invitation links.`
    }, 'Could not generate invitation links.')

  const handleImportSpreadsheet = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    await perform(async () => {
      const rows = await parseGuestSpreadsheet(file)
      if (rows.length === 0) {
        setFeedback('No valid guest rows found in the uploaded file.')
        return null
      }
      const count = await bulkImportGuests(rows)
      return `Imported ${count} guests from ${file.name}.`
    }, 'Failed to parse spreadsheet.')
    if (fileInputRef.current) fileInputRef.current.value = ''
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
            onClick={() => setEditing(null)}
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
            className="admin-field pl-9"
          />
        </div>

        <Select<'all' | GuestType>
          value={typeFilter}
          onChange={setTypeFilter}
          options={[
            { value: 'all', label: 'All Guest Types' },
            { value: 'individual', label: 'Individual (ភ្ញៀវកិត្តិយស)' },
            { value: 'couple', label: 'Couple (គូស្វាមីភរិយា)' },
            { value: 'family', label: 'Family (ក្រុមគ្រួសារ)' },
            { value: 'company', label: 'Company (ស្ថាប័ន / ក្រុមហ៊ុន)' },
          ]}
          className="sm:min-w-[14rem]"
        />

        <Select<StatusFilter>
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: 'all', label: 'All Invitation Statuses' },
            { value: 'opened', label: 'Opened Invitations' },
            { value: 'unopened', label: 'Unopened Invitations' },
            { value: 'disabled', label: 'Disabled Links' },
          ]}
          className="sm:min-w-[14rem]"
        />
      </div>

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
              return (
                <GuestRow
                  key={guest.id}
                  guest={guest}
                  copied={copiedId === guest.id}
                  onCopy={(token) => handleCopy(token, guest.id)}
                  onEdit={() => setEditing(guest)}
                  onToggleActive={() =>
                    inv && perform(() => toggleInvitationStatus(inv.id, !inv.isActive).then(() => null), 'Could not update the invitation.')
                  }
                  onSaveSlug={async (slug) => {
                    if (!inv) return
                    await perform(async () => {
                      const saved = await updateInvitationSlug(inv.id, slug)
                      return `Link updated to ${saved}.`
                    }, 'Could not update the link.')
                  }}
                  onRegenerate={() =>
                    inv &&
                    perform(async () => {
                      await regenerateInvitationToken(inv.id)
                      return `Regenerated new token for ${guest.nameKm}.`
                    }, 'Could not regenerate the token.')
                  }
                  onDelete={() =>
                    perform(async () => {
                      await deleteGuest(guest.id)
                      return `Deleted ${guest.nameKm}.`
                    }, 'Could not delete the guest.')
                  }
                />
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

      {editing !== undefined && (
        <GuestEditorModal guest={editing} busy={busy} onClose={() => setEditing(undefined)} onSave={handleSaveGuest} />
      )}

      {bulkModalOpen && (
        <BulkGenerateModal busy={busy} onClose={() => setBulkModalOpen(false)} onGenerate={handleBulkGenerate} />
      )}
    </div>
  )
}
