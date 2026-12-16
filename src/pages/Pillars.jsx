import { useState } from 'react'
import { Pencil, Plus, Trash2, X } from 'lucide-react'
import { useStore } from '../data/StoreContext'
import { useConfirm } from '../components/ui/Confirm'
import { useToast } from '../components/ui/Toast'
import Modal from '../components/ui/Modal'
import { PageHeader, Pill } from '../components/ui/Bits'
import { Field, Input, Textarea } from '../components/ui/Field'
import Tape from '../components/ui/Tape'
import { STICKER_COLORS } from '../lib/constants'

export function PillarForm({ open, onClose, pillar }) {
  const { create, update, pillars } = useStore()
  const toast = useToast()
  const [f, setF] = useState({ name: '', purpose: '', color: 'lavender' })
  const [last, setLast] = useState(null)
  if (open && last !== (pillar?.id || 'new')) {
    setLast(pillar?.id || 'new')
    setF(pillar ? { name: pillar.name, purpose: pillar.purpose || '', color: pillar.color || 'lavender' } : { name: '', purpose: '', color: STICKER_COLORS[pillars.length % STICKER_COLORS.length].key })
  }
  if (!open && last) setLast(null)

  const save = async (e) => {
    e.preventDefault()
    if (!f.name.trim()) return toast.error('Pillar needs a name')
    if (pillar) await update('pillars', pillar.id, { name: f.name.trim(), purpose: f.purpose, color: f.color })
    else await create('pillars', { name: f.name.trim(), purpose: f.purpose, color: f.color, position: pillars.length })
    onClose()
  }
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={pillar ? 'Edit pillar' : 'New pillar'}
      width="max-w-md"
      footer={
        <>
          <button className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" form="pillar-form" type="submit">
            Save
          </button>
        </>
      }
    >
      <form id="pillar-form" onSubmit={save} className="space-y-4">
        <Field label="Name">
          <Input autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field label="Purpose">
          <Textarea minRows={2} value={f.purpose} onChange={(e) => setF({ ...f, purpose: e.target.value })} />
        </Field>
        <Field label="Sticker colour">
          <div className="flex gap-2">
            {STICKER_COLORS.map((c) => (
              <button type="button" key={c.key} onClick={() => setF({ ...f, color: c.key })} aria-label={c.key} aria-pressed={f.color === c.key} style={{ background: c.bg }} className={`w-8 h-8 rounded-[5px] border-2 ${f.color === c.key ? 'border-plum' : 'border-transparent'}`} />
            ))}
          </div>
        </Field>
      </form>
    </Modal>
  )
}

function TopicChip({ topic, count }) {
  const { update, remove, items } = useStore()
  const confirm = useConfirm()
  const [edit, setEdit] = useState(null)
  const save = async () => {
    if (edit?.trim() && edit.trim() !== topic.name) await update('topics', topic.id, { name: edit.trim() })
    setEdit(null)
  }
  const del = async () => {
    const ok = await confirm({
      title: `Delete topic “${topic.name}”?`,
      message: count ? `${count} piece${count > 1 ? 's' : ''} of content use it — they’ll be kept, just without a topic.` : 'No content uses this topic.',
      confirmLabel: 'Delete topic',
      danger: true,
    })
    if (!ok) return
    for (const i of items.filter((x) => x.topic_id === topic.id)) await update('content_items', i.id, { topic_id: null })
    await remove('topics', topic.id)
  }
  return edit !== null ? (
    <Input autoFocus value={edit} onChange={(e) => setEdit(e.target.value)} onBlur={save} onKeyDown={(e) => (e.key === 'Enter' ? save() : e.key === 'Escape' && setEdit(null))} className="!py-1 !text-xs !w-44" />
  ) : (
    <span className="group inline-flex items-center gap-1 bg-white border border-plum/15 rounded-[4px] pl-2 pr-1 py-1 text-xs">
      <button onClick={() => setEdit(topic.name)} className="hover:text-plum" title="Rename">
        {topic.name}
      </button>
      {count > 0 && <span className="text-[10px] text-ink/40">{count}</span>}
      <button onClick={del} aria-label={`Delete ${topic.name}`} className="text-ink/30 hover:text-red-700">
        <X size={12} />
      </button>
    </span>
  )
}

export default function Pillars() {
  const { pillars, topics, items, create, update, remove } = useStore()
  const confirm = useConfirm()
  const [form, setForm] = useState({ open: false, pillar: null })
  const [newTopic, setNewTopic] = useState({})

  const addTopic = async (pillarId, e) => {
    e.preventDefault()
    const name = (newTopic[pillarId] || '').trim()
    if (!name) return
    await create('topics', { pillar_id: pillarId, name, position: topics.filter((t) => t.pillar_id === pillarId).length })
    setNewTopic((s) => ({ ...s, [pillarId]: '' }))
  }

  const del = async (p) => {
    const used = items.filter((i) => i.pillar_id === p.id).length
    const ok = await confirm({
      title: `Delete “${p.name}”?`,
      message: `${used ? `${used} piece${used > 1 ? 's' : ''} of content use this pillar and will be kept without a pillar. ` : ''}Its topics will be deleted. This can’t be undone.`,
      confirmLabel: 'Delete pillar',
      danger: true,
    })
    if (!ok) return
    for (const i of items.filter((x) => x.pillar_id === p.id)) await update('content_items', i.id, { pillar_id: null, topic_id: null })
    for (const t of topics.filter((x) => x.pillar_id === p.id)) await remove('topics', t.id)
    await remove('pillars', p.id)
  }

  return (
    <div>
      <PageHeader
        note="what you talk about, and why"
        title="Content pillars"
        actions={
          <button className="btn-primary" onClick={() => setForm({ open: true, pillar: null })}>
            <Plus size={15} /> New pillar
          </button>
        }
      />
      <div className="grid md:grid-cols-2 gap-5">
        {pillars.map((p, idx) => {
          const own = topics.filter((t) => t.pillar_id === p.id).sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
          const count = items.filter((i) => i.pillar_id === p.id).length
          return (
            <section key={p.id} className="card p-5 relative">
              {idx % 2 === 0 && <Tape className="left-6" tone={idx % 4 === 0 ? '' : 'blush'} />}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Pill color={p.color}>
                    Pillar {idx + 1} · {count} piece{count === 1 ? '' : 's'}
                  </Pill>
                  <h2 className="font-display text-xl text-plum mt-2 leading-snug">{p.name}</h2>
                  <p className="hand text-xl leading-tight">{p.purpose}</p>
                </div>
                <div className="flex shrink-0">
                  <button className="btn-quiet" onClick={() => setForm({ open: true, pillar: p })} aria-label={`Edit ${p.name}`}>
                    <Pencil size={14} />
                  </button>
                  <button className="btn-quiet hover:!text-red-700" onClick={() => del(p)} aria-label={`Delete ${p.name}`}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-4">
                {own.map((t) => (
                  <TopicChip key={t.id} topic={t} count={items.filter((i) => i.topic_id === t.id).length} />
                ))}
                {!own.length && <p className="text-xs text-ink/45">No topics yet</p>}
              </div>
              <form onSubmit={(e) => addTopic(p.id, e)} className="flex gap-2 mt-3">
                <Input className="!py-1.5 text-xs" placeholder="Add a topic…" value={newTopic[p.id] || ''} onChange={(e) => setNewTopic((s) => ({ ...s, [p.id]: e.target.value }))} />
                <button className="btn-ghost !py-1.5 text-xs" type="submit">
                  Add
                </button>
              </form>
            </section>
          )
        })}
      </div>
      <PillarForm open={form.open} pillar={form.pillar} onClose={() => setForm({ open: false, pillar: null })} />
    </div>
  )
}
