import {
  BookOpenText, CakeSlice, Clock, Flame, Flower, HandPlatter, Leaf, Music,
  Scissors, Soup, Users, Utensils, createLucideIcon, type LucideIcon,
} from 'lucide-react'
import type { WeddingProgramItem } from '../types/wedding'

const WeddingRing = createLucideIcon('WeddingRing', [
  ['circle', { cx: '12', cy: '15', r: '7', key: 'band' }],
  ['path', { d: 'M12 8 7 4.5 9 2h6l2 2.5L12 8Z', key: 'diamond' }],
])

type IconKey = WeddingProgramItem['iconKey']

export const PROGRAM_CEREMONIES = {
  krongPali: { titleKm: 'ពិធីសែនក្រុងពាលី', icon: Flower },
  chanting: { titleKm: 'ពិធីសូត្រមន្តចម្រើនព្រះបរិត្ត', icon: BookOpenText },
  betel: { titleKm: 'ពិធីជុំពាលា និង ជាវខាន់ស្លា', icon: Leaf },
  banquet: { titleKm: 'អញ្ជើញភ្វៀវកិត្តយសពិសារអាហារពេលល្ងាច', icon: HandPlatter },
  guests: { titleKm: 'ជួបជុំភ្ញៀវកិត្តិយស និង ហែជំនូន', icon: Users },
  breakfast: { titleKm: 'ពិធីនិយាយជើងការ សែនព្រេន និង ពិសារអាហារពេលព្រឹក', icon: Soup },
  rings: { titleKm: 'ពិធីបំពាក់ជញ្ជៀន', icon: WeddingRing },
  blessings: { titleKm: 'ពិធីសែនព្រេន និង ពិធីកាត់សក់', icon: Scissors },
  ritual: { titleKm: 'ពិធីបង្វិលពពិល ផ្ទឹមចងដៃ និង ព្រះថោងតើងស្បៃ', icon: Flame },
  lunch: { titleKm: 'អញ្ជើញភ្វៀវកិត្តយសពិសារអាហារថ្ងៃត្រង់', icon: Utensils },
  dancing: { titleKm: 'អញ្ជើញភ្វៀវកិត្តយសពិសារអាហារពេលល្ងាច និង រាំលេងកម្សាន្ត', icon: Music },
  cake: { titleKm: 'ពិធីរាំកម្សាន្ត និងកាត់នំអាពាហ៍ពិពាហ៍', icon: CakeSlice },
} satisfies Record<IconKey, { titleKm: string; icon: LucideIcon }>

export function ProgramIcon({ iconKey }: { iconKey: IconKey }) {
  const Icon = PROGRAM_CEREMONIES[iconKey]?.icon ?? Clock
  return <Icon aria-hidden="true" />
}
