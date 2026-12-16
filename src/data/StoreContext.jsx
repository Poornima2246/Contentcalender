import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { repo, TABLES } from './repo'
import { seedIfEmpty, uid, stamp } from './seed'
import { DEFAULT_SETTINGS } from '../lib/constants'
import { todayISO } from '../lib/dates'
import { useToast } from '../components/ui/Toast'

const StoreCtx = createContext(null)
export const useStore = () => useContext(StoreCtx)

const empty = () => Object.fromEntries(TABLES.map((t) => [t, []]))
const codeNum = (c) => parseInt(String(c || '').replace(/\D/g, ''), 10) || 0

export function StoreProvider({ children, userKey }) {
  const toast = useToast()
  const [data, setData] = useState(empty)
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [error, setError] = useState('')
  const dataRef = useRef(data)
  dataRef.current = data

  const load = useCallback(async () => {
    setStatus('loading')
    setError('')
    try {
      const entries = await Promise.all(TABLES.map(async (t) => [t, await repo.list(t)]))
      let next = Object.fromEntries(entries)
      const seeded = await seedIfEmpty(next)
      if (seeded) next = { ...next, ...seeded }
      setData(next)
      setStatus('ready')
    } catch (e) {
      setError(e.message || 'Could not load your data')
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load, userKey])

  const reloadTable = useCallback(async (table) => {
    try {
      const rows = await repo.list(table)
      setData((d) => ({ ...d, [table]: rows }))
    } catch {
      /* ignore – toast already shown */
    }
  }, [])

  const create = useCallback(
    async (table, fields) => {
      const row = { id: uid(), created_at: stamp(), updated_at: stamp(), ...fields }
      setData((d) => ({ ...d, [table]: [...d[table], row] }))
      try {
        const saved = await repo.insert(table, row)
        setData((d) => ({ ...d, [table]: d[table].map((r) => (r.id === row.id ? { ...r, ...saved } : r)) }))
        return saved
      } catch (e) {
        toast.error(`Couldn't save: ${e.message}`)
        reloadTable(table)
        return null
      }
    },
    [toast, reloadTable],
  )

  const update = useCallback(
    async (table, id, patch, { silent = true } = {}) => {
      const full = { ...patch, updated_at: stamp() }
      setData((d) => ({ ...d, [table]: d[table].map((r) => (r.id === id ? { ...r, ...full } : r)) }))
      try {
        await repo.update(table, id, full)
        return true
      } catch (e) {
        toast.error(`Couldn't save changes: ${e.message}`)
        reloadTable(table)
        return false
      }
    },
    [toast, reloadTable],
  )

  const remove = useCallback(
    async (table, id) => {
      const before = dataRef.current[table]
      setData((d) => ({ ...d, [table]: d[table].filter((r) => r.id !== id) }))
      try {
        await repo.remove(table, id)
        return true
      } catch (e) {
        toast.error(`Couldn't delete: ${e.message}`)
        setData((d) => ({ ...d, [table]: before }))
        return false
      }
    },
    [toast],
  )

  const settings = useMemo(() => ({ ...DEFAULT_SETTINGS, ...(data.settings[0] || {}) }), [data.settings])

  const updateSettings = useCallback(
    (patch) => {
      const row = dataRef.current.settings[0]
      if (!row) return Promise.resolve(false)
      return update('settings', row.id, patch)
    },
    [update],
  )

  // CP-001, CP-002 … never reused, even after deletions.
  const nextCode = useCallback(async () => {
    const items = dataRef.current.content_items
    const maxUsed = items.reduce((m, i) => Math.max(m, codeNum(i.code)), 0)
    const n = Math.max(settings.next_code || 1, maxUsed + 1)
    await updateSettings({ next_code: n + 1 })
    return `CP-${String(n).padStart(3, '0')}`
  }, [settings.next_code, updateSettings])

  const addContent = useCallback(
    async (fields) => {
      const code = await nextCode()
      return create('content_items', {
        stage: 'idea',
        priority: 'medium',
        format: 'Reel',
        objective: 'Reach',
        script: {},
        production: { broll: [] },
        ...fields,
        code,
      })
    },
    [create, nextCode],
  )

  const metricsByContent = useMemo(() => Object.fromEntries(data.post_metrics.map((m) => [m.content_id, m])), [data.post_metrics])

  const saveMetrics = useCallback(
    async (contentId, values) => {
      const existing = dataRef.current.post_metrics.find((m) => m.content_id === contentId)
      const clean = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v === '' || v === null ? 0 : Math.max(0, Number(v) || 0)]))
      if (existing) return update('post_metrics', existing.id, { ...clean, source: 'manual' })
      return create('post_metrics', { content_id: contentId, source: 'manual', ...clean })
    },
    [create, update],
  )

  // Move an item to a stage, with the side-effects each stage implies.
  const moveStage = useCallback(
    async (id, stage) => {
      const item = dataRef.current.content_items.find((i) => i.id === id)
      if (!item || item.stage === stage) return
      const patch = { stage }
      if (stage === 'published' && !item.published_at) patch.published_at = item.planned_date && item.planned_date <= todayISO() ? item.planned_date : todayISO()
      if (stage !== 'published' && item.stage === 'published') patch.published_at = null
      await update('content_items', id, patch)
      if (stage === 'published') toast.success(`${item.code} published — add its numbers in Published`)
    },
    [update, toast],
  )

  const value = {
    data,
    status,
    error,
    reload: load,
    settings,
    updateSettings,
    create,
    update,
    remove,
    addContent,
    moveStage,
    metricsByContent,
    saveMetrics,
    reloadTable,
    pillars: useMemo(() => [...data.pillars].sort((a, b) => (a.position ?? 0) - (b.position ?? 0)), [data.pillars]),
    topics: data.topics,
    items: data.content_items,
    projects: data.projects,
  }

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}
