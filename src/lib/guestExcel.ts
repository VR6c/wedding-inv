import { getInviteUrl } from './utils'
import type { GuestType, GuestWithInvitation } from '../types/wedding'

/** The ~500 KB spreadsheet library is only fetched when a guest list is imported or exported. */
const loadXlsx = () => import('xlsx')

export interface ImportedGuestRow {
  nameKm: string
  nameEn: string
  guestType: GuestType
  phone: string
  notes: string
  expectedPartySize: number
}

function normalizeGuestType(raw: unknown): GuestType {
  const val = String(raw ?? '').trim().toLowerCase()
  if (val === 'couple' || val === 'family' || val === 'company') return val
  return 'individual'
}

export async function parseGuestSpreadsheet(file: File): Promise<ImportedGuestRow[]> {
  const [XLSX, buffer] = await Promise.all([loadXlsx(), file.arrayBuffer()])
  const workbook = XLSX.read(buffer, { type: 'array' })
  const firstSheetName = workbook.SheetNames[0]
  if (!firstSheetName) return []

  const sheet = workbook.Sheets[firstSheetName]
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' })

  return rows
    .map((row) => {
      const nameKm = String(
        row.name_km ?? row.nameKm ?? row['Khmer Name'] ?? row['Name (KM)'] ?? row.name ?? ''
      ).trim()
      const nameEn = String(
        row.name_en ?? row.nameEn ?? row['English Name'] ?? row['Name (EN)'] ?? ''
      ).trim()
      const guestType = normalizeGuestType(row.guest_type ?? row.guestType ?? row['Guest Type'])
      const phone = String(row.phone ?? row.Phone ?? '').trim()
      const notes = String(row.notes ?? row.Notes ?? '').trim()
      const sizeRaw = Number(row.expected_party_size ?? row.party_size ?? row['Party Size'] ?? 1)
      const expectedPartySize = Number.isFinite(sizeRaw) && sizeRaw >= 1 ? Math.round(sizeRaw) : 1

      return {
        nameKm: nameKm || nameEn,
        nameEn,
        guestType,
        phone,
        notes,
        expectedPartySize,
      }
    })
    .filter((r) => Boolean(r.nameKm))
}

export async function exportGuestsToSpreadsheet(
  guests: GuestWithInvitation[],
  format: 'xlsx' | 'csv' = 'xlsx'
): Promise<void> {
  const XLSX = await loadXlsx()
  const rows = guests.map((g) => ({
    'Khmer Name': g.nameKm,
    'English Name': g.nameEn,
    'Guest Type': g.guestType,
    Phone: g.phone,
    'Expected Party Size': g.expectedPartySize,
    'Invitation Token': g.invitation?.token ?? '',
    'Invitation Link': g.invitation ? getInviteUrl(g.invitation.slug ?? g.invitation.token) : '',
    Active: g.invitation?.isActive ? 'Yes' : 'No',
    'Invitation Opened': g.invitation?.openedAt ? 'Opened' : 'Unopened',
    'Open Count': g.invitation?.openCount ?? 0,
    'Opened At': g.invitation?.openedAt ?? '',
    'Attendance (RSVP)': g.invitation?.rsvpStatus ?? 'pending',
    'RSVP Guests': g.invitation?.rsvpGuestsCount ?? '',
    'RSVP Note': g.invitation?.rsvpNote ?? '',
    Notes: g.notes,
  }))

  const worksheet = XLSX.utils.json_to_sheet(rows)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Guests')
  XLSX.writeFile(
    workbook,
    `khmer-wedding-guests.${format}`,
    format === 'csv' ? { bookType: 'csv' } : undefined
  )
}
