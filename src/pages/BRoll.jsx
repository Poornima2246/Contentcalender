import { useMemo, useState } from 'react'
import { Archive, Camera, Check, ChevronLeft, ChevronRight, Pencil, Plus } from 'lucide-react'
import { useStore } from '../data/StoreContext'
import { PageHeader, Progress } from '../components/ui/Bits'
import { Input } from '../components/ui/Field'
import { Ring } from '../components/ui/Charts'
import { useConfirm } from '../components/ui/Confirm'
import { addDays, fmtDay, fmtLong, startOfWeek, todayISO, weekdayShort } from '../lib/dates'

export default function BRoll() {
  const { data, create, update } = useStore()
  const confirm = useConfirm()
  const today = todayISO()
  const [day, setDay] = useState(today)
  const [adding, setAdding] = useState('')
  const [editing, setEditing] = useState(null)

  const tasks = useMemo(() => data.broll_items.filter((t) => t.active !== false).sort((a, b) => (a.position ?? 0) - (b.position ?? 0)), [data.broll_items])
  const logKey = (itemId, d) => data.broll_logs.find((l) => l.item_id === itemId && l.log_date === d)
  const isDone = (itemId, d) => !!logKey(itemId, d)?.done

  const toggle = async (itemId) => {
    const l = logKey(itemId, day)
    if (l) await update('broll_logs', l.id, { done: !l.done })
    else await create('broll_logs', { item_id: itemId, log_date: day, done: true })
  }

  const pctFor = (d) => (tasks.length ? (tasks.filter((t) => isDone(t.id, d)).length / tasks.length) * 100 : 0)
  const doneCount = tasks.filter((t) => isDone(t.id, day)).length

  const addTask = async (e) => {
    e.preventDefault()
    if (!adding.trim()) return
    await create('broll_items', { label: adding.trim(), position: tasks.length, active: true })
    setAdding('')
  }
  const saveEdit = async () => {
    if (editing?.label.trim()) await update('broll_items', editing.id, { label: editing.label.trim() })
    setEditing(null)
  }
  const archive = async (t) => {
    const ok = await confirm({ title: 'Remove from the checklist?', message: `“${t.label}” will stop appearing, but your past capture history is kept.`, confirmLabel: 'Remove' })
    if (ok) update('broll_items', t.id, { active: false })
  }

  // last 14 days history (oldest → newest) shown in two weekly rows
  const history = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13))
  const weekPct = (() => {
    const s = startOfWeek(today)
    const days = Array.from({ length: 7 }, (_, i) => addDays(s, i)).filter((d) => d <= today)
    return days.length ? days.reduce((a, d) => a + pctFor(d), 0) / days.length : 0
  })()

  return (
    <div>
      <PageHeader note="capture it while it's happening" title="Daily b-roll" />

      <div className="grid lg:grid-cols-[1fr_340px] gap-6 items-start">
        <section className="card p-6">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-1">
              <button className="btn-ghost !px-2" onClick={() => setDay(addDays(day, -1))} aria-label="Previous day">
                <ChevronLeft size={16} />
              </button>
              <button className="btn-ghost !px-2" disabled={day >= today} onClick={() => setDay(addDays(day, 1))} aria-label="Next day">
                <ChevronRight size={16} />
              </button>
              {day !== today && (
                <button className="btn-quiet" onClick={() => setDay(today)}>
                  Today
                </button>
              )}
            </div>
            <div className="text-right">
              <p className="font-display text-lg text-plum leading-none">{day === today ? 'Today' : fmtLong(day)}</p>
              {day === today && <p className="text-xs text-ink/50 mt-0.5">{fmtLong(day)}</p>}
            </div>
          </div>

          <div className="flex items-center gap-5 mb-6">
            <Ring value={pctFor(day)} label="done" />
            <div className="flex-1">
              <p className="text-sm text-ink/70">
                <span className="font-display text-2xl text-plum">{doneCount}</span> of {tasks.length} captured
              </p>
              <Progress value={pctFor(day)} className="mt-2" />
              {tasks.length > 0 && doneCount === tasks.length && <p className="hand text-xl mt-1">full page — nice ✿</p>}
            </div>
          </div>

          <ul className="space-y-1.5">
            {tasks.map((t) => {
              const done = isDone(t.id, day)
              return (
                <li key={t.id} className={`flex items-center gap-3 rounded-paper border px-3.5 py-3 transition group ${done ? 'bg-sticker-sage/40 border-sticker-sage' : 'bg-white border-plum/15 hover:border-plum/35'}`}>
                  <button onClick={() => toggle(t.id)} aria-pressed={done} aria-label={`${done ? 'Unmark' : 'Mark'} ${t.label}`} className={`w-6 h-6 rounded-[4px] border-2 grid place-items-center shrink-0 transition ${done ? 'bg-plum border-plum text-paper' : 'border-plum/40 hover:border-plum'}`}>
                    {done && <Check size={14} strokeWidth={3} />}
                  </button>
                  {editing?.id === t.id ? (
                    <Input autoFocus value={editing.label} onChange={(e) => setEditing({ ...editing, label: e.target.value })} onBlur={saveEdit} onKeyDown={(e) => e.key === 'Enter' && saveEdit()} />
                  ) : (
                    <span className={`flex-1 text-sm ${done ? 'line-through text-ink/45' : 'text-ink'}`}>{t.label}</span>
                  )}
                  <button onClick={() => setEditing({ id: t.id, label: t.label })} className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-ink/40 hover:text-plum" aria-label="Rename">
                    <Pencil size={13} />
                  </button>
                  <button onClick={() => archive(t)} className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-ink/40 hover:text-red-700" aria-label="Remove from checklist">
                    <Archive size={13} />
                  </button>
                </li>
              )
            })}
          </ul>
          <form onSubmit={addTask} className="flex gap-2 mt-4">
            <Input value={adding} onChange={(e) => setAdding(e.target.value)} placeholder="Add a capture task…" />
            <button className="btn-ghost shrink-0" type="submit">
              <Plus size={14} /> Add
            </button>
          </form>
        </section>

        <aside className="space-y-5">
          <div className="card p-5">
            <p className="label">This week so far</p>
            <p className="font-display text-3xl text-plum">{Math.round(weekPct)}%</p>
            <p className="text-xs text-ink/55">average daily capture, Monday to today</p>
          </div>
          <div className="card p-5">
            <h2 className="font-display text-lg text-plum flex items-center gap-2 mb-3">
              <Camera size={16} /> Capture history
            </h2>
            <div className="space-y-4">
              {[history.slice(0, 7), history.slice(7)].map((row, ri) => (
                <div key={ri} className="grid grid-cols-7 gap-1.5">
                  {row.map((d) => {
                    const p = pctFor(d)
                    return (
                      <button key={d} onClick={() => setDay(d)} title={`${fmtDay(d)} — ${Math.round(p)}%`} className={`text-center rounded-paper border py-1.5 transition hover:border-plum ${d === day ? 'border-plum' : 'border-plum/15'}`}>
                        <span className="block text-[9px] uppercase text-ink/45">{weekdayShort(d)}</span>
                        <span className="block mx-auto my-1 w-5 h-5 rounded-full" style={{ background: `rgba(72,13,105,${0.06 + (p / 100) * 0.85})` }} />
                        <span className="block text-[10px] tabular-nums text-ink/60">{Math.round(p)}%</span>
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
            <p className="text-xs text-ink/45 mt-3">Tap a day to view or back-fill it.</p>
          </div>
        </aside>
      </div>
    </div>
  )
}
