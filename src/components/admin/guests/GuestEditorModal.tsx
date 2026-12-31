import React, { useState } from 'react'
import { X } from 'lucide-react'
import type { GuestType, GuestWithInvitation } from '../../../types/wedding'
import Select from '../../ui/Select'

export interface GuestInput {
  id?: string
  nameKm: string
  nameEn: string
  guestType: GuestType
  phone: string
  notes: string
  expectedPartySize: number
  isActive: boolean
}

interface GuestEditorModalProps {
  /** The guest being edited, or null to add a new one. */
  guest: GuestWithInvitation | null
  busy: boolean
  onClose: () => void
  onSave: (input: GuestInput) => void
}

export const GuestEditorModal: React.FC<GuestEditorModalProps> = ({ guest, busy, onClose, onSave }) => {
  const [nameKm, setNameKm] = useState(guest?.nameKm ?? '')
  const [nameEn, setNameEn] = useState(guest?.nameEn ?? '')
  const [guestType, setGuestType] = useState<GuestType>(guest?.guestType ?? 'individual')
  const [phone, setPhone] = useState(guest?.phone ?? '')
  const [notes, setNotes] = useState(guest?.notes ?? '')
  const [expectedPartySize, setExpectedPartySize] = useState(guest?.expectedPartySize ?? 1)
  const [isActive, setIsActive] = useState(guest?.invitation?.isActive ?? true)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!nameKm.trim()) return
    onSave({
      id: guest?.id,
      nameKm: nameKm.trim(),
      nameEn: nameEn.trim(),
      guestType,
      phone: phone.trim(),
      notes: notes.trim(),
      expectedPartySize,
      isActive,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-royal-background/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl royal-gold-panel p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-royal-ink">
            {guest ? 'Edit Guest & Invitation' : 'Add New Guest'}
          </h3>
          <button type="button" onClick={onClose}>
            <X className="w-5 h-5 text-royal-ink" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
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
              className="admin-field"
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
              className="admin-field"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-royal-ink mb-1">
                Guest Type
              </label>
              <Select<GuestType>
                value={guestType}
                onChange={setGuestType}
                options={[
                  { value: 'individual', label: 'Individual' },
                  { value: 'couple', label: 'Couple' },
                  { value: 'family', label: 'Family' },
                  { value: 'company', label: 'Company' },
                ]}
              />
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
                className="admin-field"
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
                className="admin-field"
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
              className="admin-field"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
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
  )
}
