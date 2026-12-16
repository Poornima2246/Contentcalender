// Local-date helpers. Dates are stored as 'YYYY-MM-DD' strings (no timezone drift).
const pad = (n) => String(n).padStart(2, '0')

export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parseISO = (s) => {
  if (!s) return null
  const [y, m, d] = s.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const todayISO = () => toISO(new Date())

export const addDays = (iso, n) => {
  const d = parseISO(iso)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

// Monday-based week
export const startOfWeek = (iso = todayISO()) => {
  const d = parseISO(iso)
  const diff = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - diff)
  return toISO(d)
}
export const weekDays = (iso = todayISO()) => {
  const s = startOfWeek(iso)
  return Array.from({ length: 7 }, (_, i) => addDays(s, i))
}

export const startOfMonth = (iso) => {
  const d = parseISO(iso)
  return toISO(new Date(d.getFullYear(), d.getMonth(), 1))
}
export const addMonths = (iso, n) => {
  const d = parseISO(iso)
  return toISO(new Date(d.getFullYear(), d.getMonth() + n, 1))
}
// 6 weeks grid (Mon-start) covering the month of `iso`
export const monthGrid = (iso) => {
  const first = startOfMonth(iso)
  const start = startOfWeek(first)
  return Array.from({ length: 42 }, (_, i) => addDays(start, i))
}

export const monthKey = (iso) => (iso ? iso.slice(0, 7) : '')

export const fmtDay = (iso, opts = { day: 'numeric', month: 'short' }) =>
  iso ? parseISO(iso).toLocaleDateString('en-IN', opts) : '—'
export const fmtLong = (iso = todayISO()) =>
  parseISO(iso).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
export const fmtMonth = (iso) =>
  parseISO(iso).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
export const fmtMonthShort = (key) =>
  parseISO(`${key}-01`).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })
export const weekdayShort = (iso) => parseISO(iso).toLocaleDateString('en-IN', { weekday: 'short' })

export const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000)

export const relativeDay = (iso) => {
  if (!iso) return ''
  const n = daysBetween(todayISO(), iso)
  if (n === 0) return 'Today'
  if (n === 1) return 'Tomorrow'
  if (n === -1) return 'Yesterday'
  if (n > 1 && n < 7) return `In ${n} days`
  if (n < -1 && n > -7) return `${-n} days ago`
  return fmtDay(iso)
}

export const greeting = () => {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}
