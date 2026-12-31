import { singleton } from './db.js'
import type { JsonRecord, Row, Sql } from './db.js'

function guestJson(row: Row): JsonRecord {
  return {
    id: row.id, nameKm: row.name_km, nameEn: row.name_en, guestType: row.guest_type, phone: row.phone,
    notes: row.notes, expectedPartySize: row.expected_party_size, createdAt: row.created_at, updatedAt: row.updated_at,
  }
}

function invitationJson(row: Row): JsonRecord {
  return {
    id: row.id, guestId: row.guest_id, token: row.token, isActive: row.is_active, openedAt: row.opened_at,
    openCount: row.open_count, rsvpStatus: row.rsvp_status, rsvpGuestsCount: row.rsvp_guests_count,
    rsvpNote: row.rsvp_note, rsvpAt: row.rsvp_at, wish: row.wish ?? undefined, createdAt: row.created_at,
  }
}

function activityJson(row: Row): JsonRecord {
  return {
    id: row.id, invitationId: row.invitation_id, guestNameKm: row.guest_name_km, guestNameEn: row.guest_name_en,
    eventType: row.event_type, userAgent: row.user_agent, createdAt: row.created_at,
  }
}

/** Wedding content shared by the public invitation and the admin snapshot. */
async function loadContent(sql: Sql) {
  const [settings, venue, gift, programs, gallery] = await Promise.all([
    singleton(sql, 'settings'),
    singleton(sql, 'venue'),
    singleton(sql, 'gift'),
    sql.query(`SELECT data FROM wedding_programs ORDER BY sort_order`),
    sql.query(`SELECT data FROM wedding_media WHERE media_type = 'gallery' ORDER BY sort_order`),
  ])
  return {
    settings,
    venue,
    gift,
    programs: programs.map((row) => row.data as JsonRecord),
    gallery: gallery.map((row) => row.data as JsonRecord),
  }
}

export async function publicPayload(sql: Sql, rawToken: string): Promise<JsonRecord> {
  const content = await loadContent(sql)
  const common = { ...content, programs: content.programs.filter((item) => item.isVisible !== false) }
  const rows = await sql.query(
    `SELECT i.*, g.name_km, g.name_en, g.guest_type, g.expected_party_size
     FROM wedding_invitations i JOIN wedding_guests g ON g.id = i.guest_id WHERE i.token_upper = $1`,
    [rawToken.trim().toUpperCase()]
  )
  const invitation = rows[0]
  if (!invitation) return { status: 'not_found', ...common }
  if (!invitation.is_active) return { status: 'disabled', ...common }
  const otherWishes = await sql.query(
    `SELECT wish FROM wedding_invitations WHERE id <> $1 AND is_active AND wish IS NOT NULL ORDER BY wish->>'updatedAt' DESC`,
    [invitation.id]
  )
  return {
    status: 'valid',
    otherWishes: otherWishes.map((item) => item.wish),
    guest: {
      nameKm: invitation.name_km,
      nameEn: invitation.name_en,
      guestType: invitation.guest_type,
      expectedPartySize: invitation.expected_party_size,
    },
    invitation: {
      token: invitation.token,
      wish: invitation.wish ?? undefined,
      openedAt: invitation.opened_at ?? null,
      rsvpStatus: invitation.rsvp_status,
      rsvpGuestsCount: invitation.rsvp_guests_count ?? null,
      rsvpNote: invitation.rsvp_note ?? null,
    },
    ...common,
  }
}

export async function adminSnapshot(sql: Sql): Promise<JsonRecord> {
  const [content, guestRows, invitations, activity] = await Promise.all([
    loadContent(sql),
    sql.query(`SELECT * FROM wedding_guests ORDER BY created_at DESC`),
    sql.query(`SELECT * FROM wedding_invitations`),
    sql.query(`SELECT * FROM wedding_activity ORDER BY created_at DESC LIMIT 50`),
  ])
  const invitationByGuest = new Map(invitations.map((item) => [item.guest_id, invitationJson(item)]))
  return {
    ...content,
    guests: guestRows.map((guest) => ({ ...guestJson(guest), invitation: invitationByGuest.get(guest.id) ?? null })),
    activity: activity.map(activityJson),
  }
}
