import { METRIC_FIELDS, PRIORITY_BY_KEY, STAGE_INDEX } from './constants'
import { addDays, daysBetween, monthKey, startOfWeek, todayISO } from './dates'

const n = (v) => Number(v) || 0
export const fmtNum = (v) => {
  const x = n(v)
  if (x >= 100000) return (x / 100000).toFixed(x >= 1000000 ? 0 : 1).replace(/\.0$/, '') + 'L'
  if (x >= 10000) return (x / 1000).toFixed(1).replace(/\.0$/, '') + 'k'
  return x.toLocaleString('en-IN')
}

/** Published items joined with their manually-entered metrics. `hasMetrics` is false until numbers are entered. */
export function publishedWithMetrics(items, metricsByContent) {
  return items
    .filter((i) => i.stage === 'published')
    .map((i) => {
      const m = metricsByContent[i.id]
      const metrics = Object.fromEntries(METRIC_FIELDS.map((f) => [f.key, n(m?.[f.key])]))
      return { ...i, metrics, hasMetrics: !!m }
    })
    .sort((a, b) => (b.published_at || '').localeCompare(a.published_at || ''))
}

export const sumMetric = (rows, key) => rows.reduce((s, r) => s + n(r.metrics[key]), 0)

export function totals(published) {
  const t = {}
  METRIC_FIELDS.forEach((f) => (t[f.key] = sumMetric(published, f.key)))
  return t
}

export const topBy = (published, key, count = 3) =>
  [...published]
    .filter((p) => p.hasMetrics && p.metrics[key] > 0)
    .sort((a, b) => b.metrics[key] - a.metrics[key])
    .slice(0, count)

function groupStats(rows) {
  const s = { posts: rows.length, withData: rows.filter((r) => r.hasMetrics).length }
  METRIC_FIELDS.forEach((f) => (s[f.key] = sumMetric(rows, f.key)))
  s.avgReach = s.withData ? Math.round(s.reach / s.withData) : 0
  s.avgViews = s.withData ? Math.round(s.views / s.withData) : 0
  return s
}

export function byPillar(published, pillars) {
  return pillars.map((p) => ({ pillar: p, ...groupStats(published.filter((r) => r.pillar_id === p.id)) }))
}

export function byObjective(published, objectives) {
  return objectives.map((o) => ({ objective: o, ...groupStats(published.filter((r) => r.objective === o)) }))
}

export function byTopic(published, topics, pillars) {
  const pName = Object.fromEntries(pillars.map((p) => [p.id, p.name]))
  return topics
    .map((t) => ({ topic: t, pillarName: pName[t.pillar_id], ...groupStats(published.filter((r) => r.topic_id === t.id)) }))
    .filter((r) => r.posts > 0)
}

export function monthly(published, months = 6) {
  const map = {}
  published.forEach((p) => {
    if (!p.published_at) return
    const k = monthKey(p.published_at)
    map[k] = map[k] || []
    map[k].push(p)
  })
  const now = todayISO()
  const keys = []
  const d = new Date(now.slice(0, 4), Number(now.slice(5, 7)) - 1, 1)
  for (let i = months - 1; i >= 0; i--) {
    const x = new Date(d.getFullYear(), d.getMonth() - i, 1)
    keys.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`)
  }
  return keys.map((key) => ({ key, ...groupStats(map[key] || []) }))
}

/** Groups hooks by simple, visible text patterns — a description of how the hook is written, not a prediction. */
export function hookStyle(hook) {
  const h = (hook || '').trim()
  if (!h) return null
  if (h.includes('?')) return 'Question'
  if (/^\d|\b\d+\s+(things|ways|mistakes|tips|reasons|lessons|steps)\b/i.test(h)) return 'Number / list'
  if (/^(i|i'm|i’ve|i've|my|when i|today i|we|our)\b/i.test(h)) return 'Personal story'
  if (/\b(stop|never|don't|dont|mistake|wrong|nobody|no one|secret|truth)\b/i.test(h)) return 'Bold / contrarian'
  return 'Statement'
}

export function byHookStyle(published) {
  const map = {}
  published.forEach((p) => {
    const s = hookStyle(p.hook)
    if (!s) return
    map[s] = map[s] || []
    map[s].push(p)
  })
  return Object.entries(map)
    .map(([style, rows]) => ({ style, ...groupStats(rows) }))
    .sort((a, b) => b.avgReach - a.avgReach)
}

// ---------- coverage / repetition ----------

export function uncoveredTopics(items, topics, pillars) {
  const used = new Set(items.map((i) => i.topic_id).filter(Boolean))
  const pName = Object.fromEntries(pillars.map((p) => [p.id, p]))
  return topics.filter((t) => !used.has(t.id)).map((t) => ({ ...t, pillar: pName[t.pillar_id] }))
}

export function repetitiveTopics(items, topics, window = 8) {
  const recent = items
    .filter((i) => ['published', 'scheduled', 'ready_to_publish'].includes(i.stage) && i.topic_id)
    .sort((a, b) => (b.published_at || b.planned_date || '').localeCompare(a.published_at || a.planned_date || ''))
    .slice(0, window)
  const count = {}
  recent.forEach((i) => (count[i.topic_id] = (count[i.topic_id] || 0) + 1))
  const tName = Object.fromEntries(topics.map((t) => [t.id, t.name]))
  return Object.entries(count)
    .filter(([, c]) => c >= 3)
    .map(([id, c]) => ({ id, name: tName[id], count: c, of: recent.length }))
}

export const unusedIdeas = (items) =>
  items
    .filter((i) => i.stage === 'idea')
    .sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''))

// ---------- consistency ----------

export function weeklyConsistency(items, target = 2, weeks = 8) {
  const thisWeek = startOfWeek()
  const rows = []
  for (let i = weeks - 1; i >= 0; i--) {
    const start = addDays(thisWeek, -7 * i)
    const end = addDays(start, 6)
    const published = items.filter((x) => x.stage === 'published' && x.published_at && x.published_at >= start && x.published_at <= end).length
    rows.push({ start, published, target, current: i === 0, met: published >= target })
  }
  // streak: consecutive completed weeks meeting the target (current week counts only once met)
  let streak = 0
  for (let i = rows.length - 1; i >= 0; i--) {
    if (rows[i].met) streak++
    else if (rows[i].current) continue
    else break
  }
  return { rows, streak, current: rows[rows.length - 1] }
}

// ---------- recommendation ----------

/** Suggests what to create next from real records. Returns { item, reasons } or null. */
export function recommendNext(items, pillars) {
  const pool = items.filter((i) => i.stage === 'idea' || i.stage === 'selected')
  if (!pool.length) return null
  const today = todayISO()

  // days since each pillar last had something published / scheduled
  const lastByPillar = {}
  items.forEach((i) => {
    const d = i.published_at || (['scheduled', 'ready_to_publish'].includes(i.stage) ? i.planned_date : null)
    if (d && i.pillar_id && (!lastByPillar[i.pillar_id] || d > lastByPillar[i.pillar_id])) lastByPillar[i.pillar_id] = d
  })

  const scored = pool.map((i) => {
    let score = 0
    const reasons = []
    const pw = PRIORITY_BY_KEY[i.priority]?.weight || 2
    score += pw * 10
    if (pw === 3) reasons.push('High priority')
    if (i.stage === 'selected') {
      score += 12
      reasons.push('Already selected — finish what you started')
    }
    if (i.planned_date) {
      const d = daysBetween(today, i.planned_date)
      if (d <= 7) {
        score += 15 - Math.max(d, 0)
        reasons.push(d < 0 ? 'Planned date has passed' : `Planned for ${d === 0 ? 'today' : `in ${d} day${d > 1 ? 's' : ''}`}`)
      }
    }
    if (i.pillar_id) {
      const last = lastByPillar[i.pillar_id]
      const gap = last ? daysBetween(last, today) : 30
      if (gap >= 10) {
        score += Math.min(gap, 30) * 0.6
        const p = pillars.find((x) => x.id === i.pillar_id)
        reasons.push(last ? `${p?.name || 'This pillar'} hasn't been posted in ${gap} days` : `${p?.name || 'This pillar'} hasn't been used yet`)
      }
    }
    if (i.hook) score += 3
    return { item: i, score, reasons }
  })
  scored.sort((a, b) => b.score - a.score || STAGE_INDEX[b.item.stage] - STAGE_INDEX[a.item.stage])
  return scored[0]
}
