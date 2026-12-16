import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Plus, Trash2, Upload } from 'lucide-react'
import { useStore } from '../data/StoreContext'
import { useAuth } from '../data/AuthContext'
import { isLocalMode, repo, TABLES } from '../data/repo'
import { useToast } from '../components/ui/Toast'
import { useConfirm } from '../components/ui/Confirm'
import { PageHeader } from '../components/ui/Bits'
import { Field, Input, Select } from '../components/ui/Field'
import { download, toCSV } from '../lib/csv'
import { todayISO } from '../lib/dates'
import { METRIC_FIELDS } from '../lib/constants'

const DOW = [
  [1, 'Monday'],
  [2, 'Tuesday'],
  [3, 'Wednesday'],
  [4, 'Thursday'],
  [5, 'Friday'],
  [6, 'Saturday'],
  [0, 'Sunday'],
]

function Card({ title, note, children }) {
  return (
    <section className="card p-5 md:p-6">
      <h2 className="font-display text-lg text-plum">{title}</h2>
      {note && <p className="hand text-lg leading-none mb-4">{note}</p>}
      {!note && <div className="mb-4" />}
      {children}
    </section>
  )
}

export default function SettingsPage() {
  const { settings, updateSettings, data, pillars, topics, items, metricsByContent, reload } = useStore()
  const { user, localMode } = useAuth()
  const toast = useToast()
  const confirm = useConfirm()
  const fileRef = useRef(null)
  const [obj, setObj] = useState('')

  const save = (k) => (e) => updateSettings({ [k]: e.target.value })
  const blurSave = (k) => ({ defaultValue: settings[k] || '', onBlur: (e) => e.target.value !== (settings[k] || '') && updateSettings({ [k]: e.target.value }) })

  // ----- objectives
  const addObj = (e) => {
    e.preventDefault()
    const v = obj.trim()
    if (!v || settings.objectives.includes(v)) return
    updateSettings({ objectives: [...settings.objectives, v] })
    setObj('')
  }
  const delObj = async (o) => {
    const used = items.filter((i) => i.objective === o).length
    const ok = await confirm({ title: `Remove “${o}”?`, message: used ? `${used} piece${used > 1 ? 's' : ''} already use it. They keep the label; it just won’t be offered for new content.` : 'Nothing uses this objective.', confirmLabel: 'Remove', danger: true })
    if (ok) updateSettings({ objectives: settings.objectives.filter((x) => x !== o) })
  }

  // ----- weekly rhythm
  const setWf = (i, patch) => updateSettings({ workflow: settings.workflow.map((w, idx) => (idx === i ? { ...w, ...patch } : w)) })
  const addWf = () => updateSettings({ workflow: [...settings.workflow, { dow: 1, label: 'New step', kind: 'prep' }] })
  const delWf = (i) => updateSettings({ workflow: settings.workflow.filter((_, idx) => idx !== i) })

  // ----- export
  const stamp = todayISO()
  const exportJSON = () => {
    const out = { app: 'codewithpoorni-content-os', version: 1, exported_at: new Date().toISOString(), tables: Object.fromEntries(TABLES.map((t) => [t, data[t]])) }
    download(`codewithpoorni-backup-${stamp}.json`, JSON.stringify(out, null, 2), 'application/json')
    toast.success('Backup downloaded')
  }
  const exportContentCSV = () => {
    const pName = Object.fromEntries(pillars.map((p) => [p.id, p.name]))
    const tName = Object.fromEntries(topics.map((t) => [t.id, t.name]))
    const pj = Object.fromEntries(data.projects.map((p) => [p.id, p.name]))
    const rows = items.map((i) => ({
      code: i.code,
      title: i.title,
      stage: i.stage,
      pillar: pName[i.pillar_id] || '',
      topic: tName[i.topic_id] || '',
      format: i.format,
      objective: i.objective,
      priority: i.priority,
      audience: i.audience,
      hook: i.hook,
      description: i.description,
      source: i.source,
      project: pj[i.project_id] || '',
      planned_date: i.planned_date,
      published_at: i.published_at,
      published_url: i.published_url,
      caption: i.caption,
      hashtags: i.hashtags,
      seo_keywords: i.seo_keywords,
      cover_title: i.cover_title,
      notes: i.notes,
      script_full: i.script?.full,
      ...Object.fromEntries(METRIC_FIELDS.map((m) => [m.key, metricsByContent[i.id]?.[m.key] ?? ''])),
    }))
    download(`content-records-${stamp}.csv`, toCSV(rows), 'text/csv')
  }

  // ----- restore (merge: existing records are never deleted)
  const restore = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      if (parsed.app !== 'codewithpoorni-content-os' || !parsed.tables) throw new Error('This doesn’t look like a CodeWithPoorni backup file.')
      const counts = TABLES.map((t) => `${(parsed.tables[t] || []).length} ${t.replace('_', ' ')}`).join(', ')
      const ok = await confirm({
        title: 'Restore this backup?',
        message: `It contains ${counts}. Records are merged by ID — matching ones are updated, new ones added, and nothing you currently have is deleted.`,
        confirmLabel: 'Restore',
      })
      if (!ok) return
      // parents before children (foreign keys)
      for (const t of TABLES) await repo.upsertMany(t, parsed.tables[t] || [])
      await reload()
      toast.success('Backup restored')
    } catch (err) {
      toast.error(err.message || 'Could not read that file')
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader note="make it yours" title="Settings" />

      <Card title="Brand profile">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Brand name">
            <Input {...blurSave('brand_name')} />
          </Field>
          <Field label="Founder">
            <Input {...blurSave('founder')} />
          </Field>
          <Field label="Positioning">
            <Input {...blurSave('tagline')} />
          </Field>
          <Field label="Business">
            <Input {...blurSave('business')} />
          </Field>
        </div>
      </Card>

      <Card title="Instagram accounts" note="where the content goes">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Personal account">
            <Input {...blurSave('primary_handle')} placeholder="@handle" />
          </Field>
          <Field label="Business account">
            <Input {...blurSave('business_handle')} placeholder="@handle" />
          </Field>
        </div>
        <p className="text-xs text-ink/50 mt-3">Analytics are entered manually for now. Metrics are stored in their own table with a source field, so an Instagram API sync can be added later without changing your data.</p>
      </Card>

      <Card title="Weekly rhythm" note="a gentle guide — change anything">
        <Field label="Posts per week (target)" className="max-w-[200px] mb-5">
          <Input type="number" min="1" max="21" defaultValue={settings.weekly_target} onBlur={(e) => updateSettings({ weekly_target: Math.max(1, Number(e.target.value) || 1) })} />
        </Field>
        <ul className="space-y-2">
          {settings.workflow.map((w, i) => (
            <li key={i} className="flex items-center gap-2">
              <Select value={w.dow} onChange={(e) => setWf(i, { dow: Number(e.target.value) })} className="!w-32 shrink-0" aria-label="Day">
                {DOW.map(([d, l]) => (
                  <option key={d} value={d}>
                    {l}
                  </option>
                ))}
              </Select>
              <Input defaultValue={w.label} onBlur={(e) => e.target.value !== w.label && setWf(i, { label: e.target.value })} aria-label="Step" />
              <button onClick={() => delWf(i)} className="btn-quiet hover:!text-red-700 shrink-0" aria-label="Remove step">
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
        <button className="btn-ghost mt-3" onClick={addWf}>
          <Plus size={14} /> Add step
        </button>
      </Card>

      <Card title="Content objectives">
        <div className="flex flex-wrap gap-2 mb-3">
          {settings.objectives.map((o) => (
            <span key={o} className="inline-flex items-center gap-1.5 bg-sticker-lavender text-plum text-xs font-semibold rounded-[4px] pl-2.5 pr-1.5 py-1.5">
              {o}
              <button onClick={() => delObj(o)} aria-label={`Remove ${o}`} className="hover:text-red-700">
                <Trash2 size={12} />
              </button>
            </span>
          ))}
        </div>
        <form onSubmit={addObj} className="flex gap-2 max-w-sm">
          <Input value={obj} onChange={(e) => setObj(e.target.value)} placeholder="New objective…" />
          <button className="btn-ghost shrink-0" type="submit">
            Add
          </button>
        </form>
        <p className="text-sm text-ink/60 mt-4">
          Pillars and topics have their own page: <Link to="/pillars" className="font-semibold text-plum underline underline-offset-2">Manage pillars →</Link>
        </p>
      </Card>

      <Card title="Data & backup" note="your content is yours">
        <div className="grid sm:grid-cols-2 gap-3">
          <button className="btn-ghost justify-start" onClick={exportJSON}>
            <Download size={14} /> Full backup (JSON)
          </button>
          <button className="btn-ghost justify-start" onClick={exportContentCSV}>
            <Download size={14} /> Content records (CSV)
          </button>
          <button className="btn-ghost justify-start sm:col-span-2" onClick={() => fileRef.current?.click()}>
            <Upload size={14} /> Restore from backup file…
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={restore} />
        </div>
        <p className="text-xs text-ink/50 mt-3">
          {isLocalMode
            ? 'Local mode: data is stored in this browser only. Download a backup regularly, or connect Supabase to sync across devices.'
            : `Your data is stored in Supabase and protected by row-level security. Signed in as ${user?.email}.`}
          {' '}Restoring merges — it never deletes what you already have.
        </p>
        {localMode && <p className="text-xs text-ink/50 mt-1">To enable login + cloud sync, add your Supabase keys to .env (see README).</p>}
      </Card>
    </div>
  )
}
