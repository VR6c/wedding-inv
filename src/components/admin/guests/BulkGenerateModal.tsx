import React, { useState } from 'react'
import { X } from 'lucide-react'
import type { GuestType } from '../../../types/wedding'
import Select from '../../ui/Select'

export interface BulkGuestRow {
  nameKm: string
  nameEn: string
  guestType: GuestType
  phone: string
  notes: string
  expectedPartySize: number
}

const DEFAULT_PARTY_SIZE: Record<GuestType, number> = { individual: 1, couple: 2, family: 4, company: 1 }

interface BulkGenerateModalProps {
  busy: boolean
  onClose: () => void
  onGenerate: (rows: BulkGuestRow[]) => void
}

export const BulkGenerateModal: React.FC<BulkGenerateModalProps> = ({ busy, onClose, onGenerate }) => {
  const [lines, setLines] = useState('')
  const [bulkType, setBulkType] = useState<GuestType>('individual')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const rows = lines
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [nameKm, nameEn] = line.split('|').map((part) => part.trim())
        return {
          nameKm,
          nameEn: nameEn || '',
          guestType: bulkType,
          phone: '',
          notes: 'Bulk generated',
          expectedPartySize: DEFAULT_PARTY_SIZE[bulkType],
        }
      })
    if (rows.length > 0) onGenerate(rows)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-royal-background/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl royal-gold-panel p-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold text-royal-ink">
            Bulk Generate Invitations
          </h3>
          <button type="button" onClick={onClose}>
            <X className="w-5 h-5 text-royal-ink" />
          </button>
        </div>
        <p className="text-xs text-royal-muted mb-3">
          Enter one guest per line. Optionally separate Khmer and English names with <code>|</code> (e.g. <code>លោក សុខា | Mr. Sokha</code>).
        </p>
        <form onSubmit={handleSubmit} className="space-y-3">
          <Select<GuestType>
            value={bulkType}
            onChange={setBulkType}
            options={[
              { value: 'individual', label: 'Default Type: Individual' },
              { value: 'couple', label: 'Default Type: Couple' },
              { value: 'family', label: 'Default Type: Family' },
              { value: 'company', label: 'Default Type: Company' },
            ]}
          />

          <textarea
            rows={6}
            required
            value={lines}
            onChange={(e) => setLines(e.target.value)}
            placeholder={'លោក សុខ ដារ៉ា | Mr. Sok Dara\nក្រុមហ៊ុន ភ្នំពេញ | Phnom Penh Corp'}
            className="admin-field"
          />

          <div className="flex justify-end gap-2">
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
              {busy ? 'Generating...' : 'Generate Unique Links'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
