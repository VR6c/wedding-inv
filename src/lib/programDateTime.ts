import { toKhmerNumerals } from './utils'

const months = [
  'មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា',
  'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ',
]
const weekdays = ['អាទិត្យ', 'ច័ន្ទ', 'អង្គារ', 'ពុធ', 'ព្រហស្បតិ៍', 'សុក្រ', 'សៅរ៍']

function latinDigits(value = '') {
  return value.replace(/[០-៩]/g, (digit) => String(digit.charCodeAt(0) - '០'.charCodeAt(0)))
}

// The invitation stores Khmer labels. Read existing schedules without changing
// custom wording until the administrator chooses a new date or time.
export function programDateInput(label: string) {
  const text = latinDigits(label).replace('កុម្ភះ', 'កុម្ភៈ')
  const match = text.match(/ទី\s*(\d+)\s*ខែ\s*(\S+)\s*ឆ្នាំ\s*(\d{4})/)
  if (!match) return ''
  const month = months.indexOf(match[2]) + 1
  return month ? `${match[3]}-${String(month).padStart(2, '0')}-${match[1].padStart(2, '0')}` : ''
}

export function programDateKm(date: string) {
  if (!date) return ''
  // Treat a calendar selection as a date in Cambodia, independent of browser timezone.
  const day = new Date(`${date}T00:00:00Z`)
  if (Number.isNaN(day.getTime())) return ''
  return toKhmerNumerals(`ថ្ងៃ${weekdays[day.getUTCDay()]} ទី${day.getUTCDate()} ខែ${months[day.getUTCMonth()]} ឆ្នាំ${date.slice(0, 4)}`)
}

export function programTimeInput(label: string) {
  const match = latinDigits(label).trim().match(/^(\d{1,2}):(\d{2})\s*(ព្រឹក|ថ្ងៃត្រង់|រសៀល|ល្ងាច|យប់|អធ្រាត្រ|AM|PM)?$/i)
  if (!match) return ''
  let hour = Number(match[1])
  if (match[3] && hour <= 12) {
    const morning = /^(ព្រឹក|អធ្រាត្រ|AM)$/i.test(match[3])
    hour = hour % 12 + (morning ? 0 : 12)
  }
  return `${String(hour).padStart(2, '0')}:${match[2]}`
}

export function programTimeKm(time: string) {
  if (!time) return ''
  const [hours, minutes] = time.split(':')
  const hour = Number(hours)
  const period = hour === 0 ? 'អធ្រាត្រ' : hour < 12 ? 'ព្រឹក' : hour === 12 ? 'ថ្ងៃត្រង់'
    : hour < 16 ? 'រសៀល' : hour < 19 ? 'ល្ងាច' : 'យប់'
  return toKhmerNumerals(`${String(hour % 12 || 12).padStart(2, '0')}:${minutes} ${period}`)
}
