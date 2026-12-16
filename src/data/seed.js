import { repo } from './repo'
import { DEFAULT_BROLL, DEFAULT_PILLARS, DEFAULT_SETTINGS } from '../lib/constants'

export const uid = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36)

export const stamp = () => new Date().toISOString()

// First run only: brand settings, the four starter pillars (+ topics) and the daily b-roll checklist.
// No content ideas, projects or analytics are invented.
export async function seedIfEmpty(data) {
  if (data.settings.length) return null
  const now = stamp()
  const settings = { id: uid(), created_at: now, updated_at: now, ...DEFAULT_SETTINGS }
  const pillars = []
  const topics = []
  DEFAULT_PILLARS.forEach((p, i) => {
    const id = uid()
    pillars.push({ id, created_at: now, updated_at: now, name: p.name, purpose: p.purpose, color: p.color, position: i })
    p.topics.forEach((t, j) => topics.push({ id: uid(), created_at: now, updated_at: now, pillar_id: id, name: t, position: j }))
  })
  const broll = DEFAULT_BROLL.map((label, i) => ({ id: uid(), created_at: now, updated_at: now, label, position: i, active: true }))

  await repo.insert('settings', settings)
  for (const p of pillars) await repo.insert('pillars', p)
  for (const t of topics) await repo.insert('topics', t)
  for (const b of broll) await repo.insert('broll_items', b)
  return { settings: [settings], pillars, topics, broll_items: broll }
}
