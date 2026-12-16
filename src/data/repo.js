import { supabase, isSupabaseConfigured } from '../lib/supabase'

// All tables the app uses. Field names are snake_case end-to-end, so the same row
// shape works for Supabase (Postgres columns) and Local Mode (browser storage).
export const TABLES = [
  'settings',
  'pillars',
  'topics',
  'projects',
  'content_items',
  'post_metrics',
  'broll_items',
  'broll_logs',
]

const KEY = (t) => `cwp:v1:${t}`

const local = {
  async list(table) {
    try {
      return JSON.parse(localStorage.getItem(KEY(table)) || '[]')
    } catch {
      return []
    }
  },
  async insert(table, row) {
    const rows = await local.list(table)
    rows.push(row)
    localStorage.setItem(KEY(table), JSON.stringify(rows))
    return row
  },
  async update(table, id, patch) {
    const rows = await local.list(table)
    const i = rows.findIndex((r) => r.id === id)
    if (i === -1) throw new Error('Record not found')
    rows[i] = { ...rows[i], ...patch }
    localStorage.setItem(KEY(table), JSON.stringify(rows))
    return rows[i]
  },
  async remove(table, id) {
    const rows = (await local.list(table)).filter((r) => r.id !== id)
    localStorage.setItem(KEY(table), JSON.stringify(rows))
  },
  async upsertMany(table, incoming) {
    const rows = await local.list(table)
    const map = new Map(rows.map((r) => [r.id, r]))
    incoming.forEach((r) => map.set(r.id, { ...(map.get(r.id) || {}), ...r }))
    localStorage.setItem(KEY(table), JSON.stringify([...map.values()]))
  },
}

const check = ({ data, error }) => {
  if (error) throw new Error(error.message)
  return data
}

const remote = {
  async list(table) {
    // page through in case a table grows past the default 1000-row limit
    const out = []
    for (let from = 0; ; from += 1000) {
      const page = check(await supabase.from(table).select('*').range(from, from + 999))
      out.push(...page)
      if (page.length < 1000) break
    }
    return out
  },
  async insert(table, row) {
    return check(await supabase.from(table).insert(row).select().single())
  },
  async update(table, id, patch) {
    return check(await supabase.from(table).update(patch).eq('id', id).select().single())
  },
  async remove(table, id) {
    check(await supabase.from(table).delete().eq('id', id).select())
  },
  async upsertMany(table, rows) {
    if (!rows.length) return
    const clean = rows.map(({ user_id, ...r }) => r) // eslint-disable-line no-unused-vars
    check(await supabase.from(table).upsert(clean).select())
  },
}

export const repo = isSupabaseConfigured ? remote : local
export const isLocalMode = !isSupabaseConfigured
