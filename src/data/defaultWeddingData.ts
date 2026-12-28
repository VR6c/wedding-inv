import type {
  GiftSettings,
  GuestWithInvitation,
  InvitationActivity,
  WeddingMediaItem,
  WeddingProgramItem,
  WeddingSettings,
  WeddingVenue,
} from '../types/wedding'

/**
 * Generates an inline SVG placeholder portrait/photo so the site works offline
 * and never renders broken image icons before the couple uploads real photos.
 */
export function createRoyalPlaceholderDataUri(
  labelKm: string,
  labelEn: string,
  aspect: 'portrait' | 'landscape' | 'square' = 'portrait'
): string {
  const dims =
    aspect === 'portrait'
      ? { w: 640, h: 800 }
      : aspect === 'square'
      ? { w: 720, h: 720 }
      : { w: 1200, h: 760 }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${dims.w}" height="${dims.h}" viewBox="0 0 ${dims.w} ${dims.h}">
  <defs>
    <radialGradient id="bg" cx="50%" cy="35%" r="75%">
      <stop offset="0%" stop-color="#68754A"/>
      <stop offset="65%" stop-color="#4E5B36"/>
      <stop offset="100%" stop-color="#354126"/>
    </radialGradient>
  </defs>
  <rect width="${dims.w}" height="${dims.h}" fill="url(#bg)"/>
  <rect x="24" y="24" width="${dims.w - 48}" height="${dims.h - 48}" fill="none" stroke="#D8B45B" stroke-width="2" opacity="0.7"/>
  <rect x="36" y="36" width="${dims.w - 72}" height="${dims.h - 72}" fill="none" stroke="#D8B45B" stroke-width="1" opacity="0.35"/>
  <g transform="translate(${dims.w / 2}, ${dims.h / 2 - 24})" text-anchor="middle">
    <circle cx="0" cy="-48" r="36" fill="none" stroke="#D8B45B" stroke-width="1.5" opacity="0.75"/>
    <path d="M-16,-48 L0,-70 L16,-48 L0,-26 Z" fill="none" stroke="#D8B45B" stroke-width="1.4" opacity="0.7"/>
    <circle cx="0" cy="-48" r="5" fill="#D8B45B"/>
    <text y="18" font-family="Georgia, serif" font-size="22" font-weight="600" fill="#FAF6E0" letter-spacing="2">${labelEn}</text>
    <text y="52" font-family="sans-serif" font-size="18" fill="#FAF6E0">${labelKm}</text>
    <text y="84" font-family="sans-serif" font-size="13" fill="#E1D8B5">Placeholder — Upload real photo in Admin</text>
  </g>
</svg>`

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

export const DEFAULT_WEDDING_SETTINGS: WeddingSettings = {
  id: 1,
  groomNameKm: 'លោក ហួត ផានិត',
  groomNameEn: 'Huot Phanit',
  brideNameKm: 'កញ្ញា ឡៅ ស្រីម៉ី',
  brideNameEn: 'Lov Serymey',
  groomFatherName: '',
  groomMotherName: '',
  brideFatherName: '',
  brideMotherName: '',
  weddingDateDisplayKm: '១៩ កុម្ភះ ២០២៧',
  weddingDateDisplayEn: 'Friday, February 19, 2027',
  eventDatetime: '2027-02-19T07:00:00+07:00',
  invitationMessageKm:
    'យើងខ្ញុំមានកិត្តិយសនិងសេចក្តីរំភើបរីករាយឥតឧបមា សូមគោរពអញ្ជើញ ក្នុងពិធីសិរីមង្គលអាពាហ៍ពិពាហ៍ ដើម្បីរួមចំណែកផ្តល់នូវពរជ័យ និងសិរីសួស្តីដល់យើងខ្ញុំទាំងពីរនាក់។',
  invitationMessageEn:
    'We cordially invite you to share in our joy and celebrate the beginning of our new journey together.',
  thankYouMessageKm:
    'យើងខ្ញុំសូមថ្លែងអំណរគុណយ៉ាងជ្រាលជ្រៅ ចំពោះវត្តមាន និងពរជ័យដ៏ថ្លៃថ្លារបស់លោកអ្នក ដែលបានចូលរួមក្នុងថ្ងៃដ៏មានន័យបំផុតរបស់យើងខ្ញុំទាំងពីរ។',
  blessingMessageKm:
    'សូមជូនពរលោកអ្នក និងក្រុមគ្រួសារ ឱ្យមានសុខភាពល្អ សុភមង្គល និងជោគជ័យគ្រប់ភារកិច្ច។ សូមអរគុណ!!!',
  groomPhotoUrl: createRoyalPlaceholderDataUri('រូបភាពកូនប្រុស (គំរូ)', 'GROOM PORTRAIT', 'portrait'),
  bridePhotoUrl: createRoyalPlaceholderDataUri('រូបភាពកូនស្រី (គំរូ)', 'BRIDE PORTRAIT', 'portrait'),
  coupleCoverPhotoUrl: '',
  musicUrl: '',
  musicTitle: 'Khmer Traditional Instrumental (Configure in Admin)',
  musicEnabled: true,
  giftSectionEnabled: true,
  particlesEnabled: true,
  siteTitle: 'សិរីសួស្តីអាពាហ៍ពិពាហ៍ | Khmer Royal Wedding Invitation',
}

export const DEFAULT_PROGRAM_DATE_KM = 'ថ្ងៃសុក្រ ទី១៩ ខែកុម្ភះ ឆ្នាំ២០២៧'

export const DEFAULT_PROGRAMS: WeddingProgramItem[] = [
  {
    id: 'prog-1',
    titleKm: 'ពិធីជួបជុំភ្ញៀវកិត្តិយស និងហែជំនូន',
    timeKm: '០៧:០០ ព្រឹក',
    locationKm: 'សាលពិធី Grand Ballroom',
    dateKm: DEFAULT_PROGRAM_DATE_KM,
    iconKey: 'guests',
    sortOrder: 1,
    isVisible: true,
  },
  {
    id: 'prog-2',
    titleKm: 'ពិធីសែនព្រេន និងពិធីកាត់សក់',
    timeKm: '០៨:០០ ព្រឹក',
    locationKm: 'សាលពិធី Grand Ballroom',
    dateKm: DEFAULT_PROGRAM_DATE_KM,
    iconKey: 'blessings',
    sortOrder: 2,
    isVisible: true,
  },
  {
    id: 'prog-3',
    titleKm: 'ពិធីបង្វិលពពិល និងផ្ទឹមចងដៃ',
    timeKm: '១០:០០ ព្រឹក',
    locationKm: 'សាលពិធី Grand Ballroom',
    dateKm: DEFAULT_PROGRAM_DATE_KM,
    iconKey: 'ritual',
    sortOrder: 3,
    isVisible: true,
  },
  {
    id: 'prog-4',
    titleKm: 'ពិធីពិសាអាហារថ្ងៃត្រង់',
    timeKm: '១១:៣០ ព្រឹក',
    locationKm: 'សណ្ឋាគារ សុខា ភ្នំពេញ',
    dateKm: DEFAULT_PROGRAM_DATE_KM,
    iconKey: 'lunch',
    sortOrder: 4,
    isVisible: true,
  },
  {
    id: 'prog-5',
    titleKm: 'ពិធីលៀងសាយភោជន៍ ពេលល្ងាច',
    timeKm: '០៥:៣០ ល្ងាច',
    locationKm: 'សាលពិធី Grand Ballroom',
    dateKm: DEFAULT_PROGRAM_DATE_KM,
    iconKey: 'banquet',
    sortOrder: 5,
    isVisible: true,
  },
  {
    id: 'prog-6',
    titleKm: 'ពិធីរាំកម្សាន្ត និងកាត់នំអាពាហ៍ពិពាហ៍',
    timeKm: '០៨:០០ យប់',
    locationKm: 'សាលពិធី Grand Ballroom',
    dateKm: DEFAULT_PROGRAM_DATE_KM,
    iconKey: 'cake',
    sortOrder: 6,
    isVisible: true,
  },
]

export const DEFAULT_GALLERY_MEDIA: WeddingMediaItem[] = [
  {
    id: 'gal-1',
    mediaType: 'gallery',
    url: createRoyalPlaceholderDataUri('រូបភាពមង្គលការ ០១ (គំរូ)', 'PRE-WEDDING I', 'portrait'),
    storagePath: null,
    title: 'Royal Ceremony Portrait I',
    caption: 'ឈុតប្រពៃណីខ្មែរ — រូបភាពគំរូ (សូមបញ្ចូលរូបពិតក្នុង Admin)',
    sortOrder: 1,
    width: 640,
    height: 800,
    createdAt: '2026-11-30T00:00:00Z',
  },
  {
    id: 'gal-2',
    mediaType: 'gallery',
    url: createRoyalPlaceholderDataUri('រូបភាពមង្គលការ ០២ (គំរូ)', 'PRE-WEDDING II', 'landscape'),
    storagePath: null,
    title: 'Angkor Heritage Moment',
    caption: 'អនុស្សាវរីយ៍មង្គលការ — រូបភាពគំរូ',
    sortOrder: 2,
    width: 1200,
    height: 760,
    createdAt: '2026-11-30T00:00:00Z',
  },
  {
    id: 'gal-3',
    mediaType: 'gallery',
    url: createRoyalPlaceholderDataUri('រូបភាពមង្គលការ ០៣ (គំរូ)', 'PRE-WEDDING III', 'square'),
    storagePath: null,
    title: 'Silk & Gold Harmony',
    caption: 'សម្លៀកបំពាក់ប្រពៃណី — រូបភាពគំរូ',
    sortOrder: 3,
    width: 720,
    height: 720,
    createdAt: '2026-11-30T00:00:00Z',
  },
  {
    id: 'gal-4',
    mediaType: 'gallery',
    url: createRoyalPlaceholderDataUri('រូបភាពមង្គលការ ០៤ (គំរូ)', 'PRE-WEDDING IV', 'portrait'),
    storagePath: null,
    title: 'Sacred Blessing',
    caption: 'ពិធីមង្គលសិរីសួស្តី — រូបភាពគំរូ',
    sortOrder: 4,
    width: 640,
    height: 800,
    createdAt: '2026-11-30T00:00:00Z',
  },
  {
    id: 'gal-5',
    mediaType: 'gallery',
    url: createRoyalPlaceholderDataUri('រូបភាពមង្គលការ ០៥ (គំរូ)', 'PRE-WEDDING V', 'landscape'),
    storagePath: null,
    title: 'Evening Celebration',
    caption: 'ពិធីជប់លៀងមង្គលការ — រូបភាពគំរូ',
    sortOrder: 5,
    width: 1200,
    height: 760,
    createdAt: '2026-11-30T00:00:00Z',
  },
  {
    id: 'gal-6',
    mediaType: 'gallery',
    url: createRoyalPlaceholderDataUri('រូបភាពមង្គលការ ០៦ (គំរូ)', 'PRE-WEDDING VI', 'square'),
    storagePath: null,
    title: 'Forever Together',
    caption: 'ក្ដីស្រឡាញ់ដ៏ស្ថិតស្ថេរ — រូបភាពគំរូ',
    sortOrder: 6,
    width: 720,
    height: 720,
    createdAt: '2026-11-30T00:00:00Z',
  },
]

export const DEFAULT_VENUE: WeddingVenue = {
  id: 1,
  nameKm: 'សណ្ឋាគារ សុខា ភ្នំពេញ',
  nameEn: 'Sokha Phnom Penh Hotel',
  hallName: 'Grand Ballroom',
  addressKm: '',
  addressEn: '',
  latitude: null,
  longitude: null,
  googleMapsEmbedUrl: '',
  googleMapsUrl: '',
  directionsUrl: '',
  venuePhotoUrl: createRoyalPlaceholderDataUri(
    'រូបភាពទីតាំងសណ្ឋាគារ សុខា ភ្នំពេញ (គំរូ)',
    'SOKHA PHNOM PENH HOTEL',
    'landscape'
  ),
}

export const DEFAULT_GIFT_SETTINGS: GiftSettings = {
  id: 1,
  isEnabled: true,
  showPaymentDetails: false,
  messageKm: 'វត្តមាន និងពរជ័យរបស់លោកអ្នកគឺជាកិត្តិយសដ៏ថ្លៃថ្លាបំផុតសម្រាប់យើងខ្ញុំ។',
  bankName: '',
  accountHolderName: '',
  accountNumber: '',
  khqrImageUrl: '/aba-khqr.jpg',
}

export const DEFAULT_DEMO_GUESTS: GuestWithInvitation[] = [
  {
    id: 'guest-demo-1',
    nameKm: 'ឯកឧត្តម ហ៊ុត សុផល និងលោកជំទាវ',
    nameEn: 'H.E. Huot Sophal & Spouse',
    guestType: 'couple',
    phone: '+855 12 000 001',
    notes: 'Demo VIP Couple Invitation',
    expectedPartySize: 2,
    createdAt: '2026-11-29T08:00:00Z',
    invitation: {
      id: 'inv-demo-1',
      guestId: 'guest-demo-1',
      token: 'GUEST001',
      isActive: true,
      openedAt: null,
      openCount: 0,
      rsvpStatus: 'pending',
      rsvpGuestsCount: null,
      rsvpNote: null,
      rsvpAt: null,
      createdAt: '2026-11-29T08:00:00Z',
    },
  },
  {
    id: 'guest-demo-2',
    nameKm: 'លោក ហេង វណ្ណា ព្រមទាំងក្រុមគ្រួសារ',
    nameEn: 'Mr. Heng Vanna & Family',
    guestType: 'family',
    phone: '+855 12 000 002',
    notes: 'Demo Family Invitation',
    expectedPartySize: 4,
    createdAt: '2026-11-29T09:15:00Z',
    invitation: {
      id: 'inv-demo-2',
      guestId: 'guest-demo-2',
      token: 'KHM8F2P9Q4R7',
      isActive: true,
      openedAt: '2026-11-30T01:40:00Z',
      openCount: 2,
      rsvpStatus: 'attending',
      rsvpGuestsCount: 4,
      rsvpNote: 'សូមអបអរសាទរគូស្វាមីភរិយាថ្មី!',
      rsvpAt: '2026-11-30T01:45:00Z',
      createdAt: '2026-11-29T09:15:00Z',
    },
  },
  {
    id: 'guest-demo-3',
    nameKm: 'ក្រុមហ៊ុន អង្គរ រ៉ូយ៉ាល់ គ្រុប',
    nameEn: 'Angkor Royal Group Co., Ltd.',
    guestType: 'company',
    phone: '+855 23 000 003',
    notes: 'Corporate VIP table',
    expectedPartySize: 5,
    createdAt: '2026-11-29T10:30:00Z',
    invitation: {
      id: 'inv-demo-3',
      guestId: 'guest-demo-3',
      token: 'CORP7X3M9N2W',
      isActive: true,
      openedAt: '2026-11-30T02:10:00Z',
      openCount: 1,
      rsvpStatus: 'pending',
      rsvpGuestsCount: null,
      rsvpNote: null,
      rsvpAt: null,
      createdAt: '2026-11-29T10:30:00Z',
    },
  },
  {
    id: 'guest-demo-4',
    nameKm: 'កញ្ញា សុខា ម៉ាលីស (បិទដំណើរការ)',
    nameEn: 'Ms. Sokha Malis (Disabled Demo)',
    guestType: 'individual',
    phone: '+855 12 000 004',
    notes: 'Testing disabled token behavior',
    expectedPartySize: 1,
    createdAt: '2026-11-29T11:00:00Z',
    invitation: {
      id: 'inv-demo-4',
      guestId: 'guest-demo-4',
      token: 'DISABLED001',
      isActive: false,
      openedAt: null,
      openCount: 0,
      rsvpStatus: 'pending',
      rsvpGuestsCount: null,
      rsvpNote: null,
      rsvpAt: null,
      createdAt: '2026-11-29T11:00:00Z',
    },
  },
]

export const DEFAULT_DEMO_ACTIVITY: InvitationActivity[] = [
  {
    id: 'act-1',
    invitationId: 'inv-demo-2',
    guestNameKm: 'លោក ហេង វណ្ណា ព្រមទាំងក្រុមគ្រួសារ',
    guestNameEn: 'Mr. Heng Vanna & Family',
    eventType: 'rsvp_updated',
    userAgent: 'Mobile Safari (Demo)',
    createdAt: '2026-11-30T01:45:00Z',
  },
  {
    id: 'act-2',
    invitationId: 'inv-demo-2',
    guestNameKm: 'លោក ហេង វណ្ណា ព្រមទាំងក្រុមគ្រួសារ',
    guestNameEn: 'Mr. Heng Vanna & Family',
    eventType: 'opened',
    userAgent: 'Mobile Safari (Demo)',
    createdAt: '2026-11-30T01:40:00Z',
  },
  {
    id: 'act-3',
    invitationId: 'inv-demo-3',
    guestNameKm: 'ក្រុមហ៊ុន អង្គរ រ៉ូយ៉ាល់ គ្រុប',
    guestNameEn: 'Angkor Royal Group Co., Ltd.',
    eventType: 'opened',
    userAgent: 'Telegram In-App Browser (Demo)',
    createdAt: '2026-11-30T02:10:00Z',
  },
]
