import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react'
import Modal from '../ui/Modal'
import { Field, Input, Select, Textarea } from '../ui/Field'
import { useStore } from '../../data/StoreContext'
import { useToast } from '../ui/Toast'
import { findDuplicates } from '../../lib/duplicates'
import { FORMATS, PRIORITIES, SOURCES, STAGES } from '../../lib/constants'

const blank = (pillars) => ({
  title: '',
  pillar_id: pillars[0]?.id || '',
  topic_id: '',
  format: 'Reel',
  objective: 'Reach',
  audience: '',
  hook: '',
  description: '',
  source: '',
  priority: 'medium',
  stage: 'idea',
  planned_date: '',
  notes: '',
  project_id: '',
})

/**
 * Create / edit an idea. Quick mode = title + pillar + format (a few seconds).
 * Everything else lives under "More details".
 */
export default function IdeaForm({ open, onClose, item, defaults, onSaved }) {
  const { pillars, topics, items, projects, settings, addContent, update } = useStore()
  const toast = useToast()
  const [f, setF] = useState(blank(pillars))
  const [more, setMore] = useState(false)
  const [saving, setSaving] = useState(false)
  const editing = !!item

  useEffect(() => {
    if (!open) return
    if (item) {
      setF({ ...blank(pillars), ...Object.fromEntries(Object.entries(item).map(([k, v]) => [k, v ?? ''])) })
      setMore(true)
    } else {
      setF({ ...blank(pillars), ...(defaults || {}) })
      setMore(!!defaults && Object.keys(defaults).some((k) => !['title', 'pillar_id'].includes(k)))
    }
  }, [open, item, defaults, pillars])

  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  const pillarTopics = useMemo(() => topics.filter((t) => t.pillar_id === f.pillar_id), [topics, f.pillar_id])
  const dupes = useMemo(() => findDuplicates(f.title, items, item?.id), [f.title, items, item])

  const save = async (e) => {
    e?.preventDefault()
    if (!f.title.trim()) return toast.error('Give the idea a title first')
    setSaving(true)
    const payload = {
      title: f.title.trim(),
      pillar_id: f.pillar_id || null,
      topic_id: f.topic_id || null,
      format: f.format,
      objective: f.objective,
      audience: f.audience,
      hook: f.hook,
      description: f.description,
      source: f.source || null,
      priority: f.priority,
      stage: f.stage,
      planned_date: f.planned_date || null,
      notes: f.notes,
      project_id: f.project_id || null,
    }
    let saved
    if (editing) {
      await update('content_items', item.id, payload)
      saved = { ...item, ...payload }
      toast.success('Idea updated')
    } else {
      saved = await addContent({ ...payload, ...(defaults?.angle ? { angle: defaults.angle } : {}) })
      if (saved) toast.success(`${saved.code} added to your idea bank`)
    }
    setSaving(false)
    if (saved) {
      onSaved?.(saved)
      onClose()
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? `Edit ${item.code}` : 'New idea'}
      subtitle={editing ? 'tweak the details ✎' : 'jot it down before it flies away ✿'}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="idea-form" className="btn-primary" disabled={saving}>
            {editing ? 'Save changes' : 'Add idea'}
          </button>
        </>
      }
    >
      <form id="idea-form" onSubmit={save} className="space-y-4">
        <Field label="Title">
          <Input autoFocus value={f.title} onChange={set('title')} placeholder="e.g. The CSS bug that ate my whole Friday" />
        </Field>

        {dupes.length > 0 && (
          <div className="flex gap-2 text-xs bg-sticker-butter/60 border border-dashed border-plum-soft/40 rounded-paper p-2.5">
            <AlertTriangle size={14} className="shrink-0 mt-0.5 text-plum-soft" />
            <div>
              <p className="font-semibold text-plum-soft">Looks similar to an existing idea</p>
              {dupes.map((d) => (
                <p key={d.id} className="text-ink/75">
                  {d.code} · {d.title}
                </p>
              ))}
              <p className="text-ink/55 mt-0.5">You can still save — or reuse the old one instead.</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label="Pillar">
            <Select value={f.pillar_id} onChange={(e) => setF((s) => ({ ...s, pillar_id: e.target.value, topic_id: '' }))}>
              {pillars.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Format">
            <Select value={f.format} onChange={set('format')}>
              {FORMATS.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </Select>
          </Field>
        </div>

        <button type="button" onClick={() => setMore((m) => !m)} className="flex items-center gap-1 text-xs font-semibold text-plum-soft hover:text-plum">
          {more ? <ChevronUp size={14} /> : <ChevronDown size={14} />} {more ? 'Fewer details' : 'More details'}
        </button>

        {more && (
          <div className="space-y-4 pt-1">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Topic">
                <Select value={f.topic_id} onChange={set('topic_id')}>
                  <option value="">— none —</option>
                  {pillarTopics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Objective">
                <Select value={f.objective} onChange={set('objective')}>
                  {settings.objectives.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Priority">
                <Select value={f.priority} onChange={set('priority')}>
                  {PRIORITIES.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Source of idea">
                <Select value={f.source} onChange={set('source')}>
                  <option value="">—</option>
                  {SOURCES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Status">
                <Select value={f.stage} onChange={set('stage')}>
                  {STAGES.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Planned publishing date">
                <Input type="date" value={f.planned_date} onChange={set('planned_date')} />
              </Field>
            </div>
            <Field label="Target audience">
              <Input value={f.audience} onChange={set('audience')} placeholder="e.g. Small business owners with an outdated website" />
            </Field>
            <Field label="Hook">
              <Input value={f.hook} onChange={set('hook')} placeholder="The first line that stops the scroll" />
            </Field>
            <Field label="Short description">
              <Textarea value={f.description} onChange={set('description')} minRows={2} />
            </Field>
            <Field label="Linked client project">
              <Select value={f.project_id} onChange={set('project_id')}>
                <option value="">— none —</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Notes">
              <Textarea value={f.notes} onChange={set('notes')} minRows={2} />
            </Field>
          </div>
        )}
      </form>
    </Modal>
  )
}
