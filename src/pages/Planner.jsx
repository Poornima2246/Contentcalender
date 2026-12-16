import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useStore } from '../data/StoreContext'
import { useQuickAdd } from '../components/layout/AppShell'
import { PageHeader, Progress } from '../components/ui/Bits'
import { STICKER_BY_KEY } from '../lib/constants'
import { addDays, addMonths, fmtDay, fmtMonth, monthGrid, startOfMonth, todayISO, weekDays, weekdayShort } from '../lib/dates'

function Chip({ item, pillar, compact }) {
  const c = STICKER_BY_KEY[pillar?.color] || STICKER_BY_KEY.lavender
  const done = item.stage === 'published'
  return (
    <Link
      to={`/content/${item.id}`}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', item.id)
        e.dataTransfer.effectAllowed = 'move'
      }}
      title={`${item.code} · ${item.title}`}
      style={{ background: c.bg, color: c.fg }}
      className={`block rounded-[4px] px-2 ${compact ? 'py-0.5 text-[10.5px]' : 'py-1.5 text-xs'} font-semibold leading-snug truncate hover:brightness-95 ${done ? 'opacity-60 line-through' : ''}`}
    >
      {!compact && <span className="font-mono opacity-70 mr-1">{item.code}</span>}
      {item.title}
    </Link>
  )
}

export default function Planner() {
  const { items, pillars, settings, update } = useStore()
  const openForm = useQuickAdd()
  const [view, setView] = useState('week')
  const [anchor, setAnchor] = useState(todayISO())
  const [over, setOver] = useState(null)
  const today = todayISO()

  const pillarById = Object.fromEntries(pillars.map((p) => [p.id, p]))
  const byDate = useMemo(() => {
    const m = {}
    items.forEach((i) => {
      const d = i.stage === 'published' ? i.published_at || i.planned_date : i.planned_date
      if (d) (m[d] = m[d] || []).push(i)
    })
    return m
  }, [items])
  const tray = items.filter((i) => !i.planned_date && i.stage !== 'published' && i.stage !== 'idea')
  const ideasTray = items.filter((i) => !i.planned_date && i.stage === 'idea').slice(0, 8)

  const days = view === 'week' ? weekDays(anchor) : monthGrid(anchor)
  const step = (dir) => setAnchor((a) => (view === 'week' ? addDays(a, 7 * dir) : addMonths(startOfMonth(a), dir)))

  // weekly completion (for the week containing `anchor`)
  const wk = weekDays(anchor)
  const inWeek = items.filter((i) => {
    const d = i.stage === 'published' ? i.published_at : i.planned_date
    return d && d >= wk[0] && d <= wk[6] && i.stage !== 'idea'
  })
  const pubInWeek = inWeek.filter((i) => i.stage === 'published').length
  const pct = inWeek.length ? (pubInWeek / inWeek.length) * 100 : 0

  const drop = (e, iso) => {
    e.preventDefault()
    setOver(null)
    const id = e.dataTransfer.getData('text/plain')
    const it = items.find((i) => i.id === id)
    if (!it || it.planned_date === iso) return
    const patch = { planned_date: iso }
    if (it.stage === 'idea') patch.stage = 'selected' // scheduling an idea selects it
    update('content_items', id, patch)
  }

  const workflowFor = (iso) => settings.workflow.filter((w) => w.dow === new Date(iso + 'T00:00').getDay())
  const title = view === 'week' ? `${fmtDay(wk[0])} – ${fmtDay(wk[6])}` : fmtMonth(anchor)

  const renderDay = (iso) => {
    const its = byDate[iso] || []
    const inMonth = view === 'week' || iso.slice(0, 7) === anchor.slice(0, 7)
    const wf = workflowFor(iso)
    return (
      <div
        key={iso}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(iso)
        }}
        onDragLeave={() => setOver(null)}
        onDrop={(e) => drop(e, iso)}
        className={`group relative bg-white/70 border border-plum/12 ${view === 'week' ? 'min-h-[150px] md:min-h-[300px] p-2.5' : 'min-h-[92px] p-1.5'} ${!inMonth ? 'opacity-40' : ''} ${iso === today ? 'bg-sticker-butter/50 border-plum/40' : ''} ${over === iso ? 'drop-active' : ''}`}
      >
        <div className="flex items-start justify-between">
          <div>
            <p className={`text-[11px] font-bold uppercase tracking-wide ${iso === today ? 'text-plum' : 'text-ink/50'}`}>
              {view === 'week' && weekdayShort(iso)} <span className="tabular-nums">{view === 'week' ? fmtDay(iso) : Number(iso.slice(8))}</span>
            </p>
            {view === 'week' && wf.map((w) => (
              <p key={w.label} className="hand text-[17px] leading-tight mt-0.5">
                {w.label}
              </p>
            ))}
          </div>
          <button
            onClick={() => openForm({ defaults: { planned_date: iso } })}
            aria-label={`Add idea on ${iso}`}
            className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-plum-soft hover:text-plum p-0.5"
          >
            <Plus size={14} />
          </button>
        </div>
        <div className={`mt-1.5 ${view === 'week' ? 'space-y-1.5' : 'space-y-1'}`}>
          {(view === 'month' ? its.slice(0, 3) : its).map((i) => (
            <Chip key={i.id} item={i} pillar={pillarById[i.pillar_id]} compact={view === 'month'} />
          ))}
          {view === 'month' && its.length > 3 && <p className="text-[10px] text-ink/50">+{its.length - 3} more</p>}
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        note="plan the week, then follow the plan"
        title="Content planner"
        actions={
          <div className="inline-flex border border-plum/20 rounded-paper overflow-hidden bg-white text-sm font-semibold">
            {['week', 'month'].map((v) => (
              <button key={v} onClick={() => setView(v)} className={`px-3.5 py-1.5 capitalize ${view === v ? 'bg-plum text-paper' : 'text-plum hover:bg-plum/5'}`}>
                {v}
              </button>
            ))}
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex items-center gap-1">
          <button className="btn-ghost !px-2" onClick={() => step(-1)} aria-label="Previous">
            <ChevronLeft size={16} />
          </button>
          <button className="btn-ghost" onClick={() => setAnchor(today)}>
            Today
          </button>
          <button className="btn-ghost !px-2" onClick={() => step(1)} aria-label="Next">
            <ChevronRight size={16} />
          </button>
        </div>
        <h2 className="font-display text-xl text-plum">{title}</h2>
        <div className="ml-auto w-full sm:w-64">
          <div className="flex justify-between text-xs text-ink/60 mb-1">
            <span>Week completion</span>
            <span className="font-semibold text-plum">
              {pubInWeek}/{inWeek.length} published · target {settings.weekly_target}
            </span>
          </div>
          <Progress value={pct} />
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_230px] gap-5">
        <div>
          {view === 'month' && (
            <div className="grid grid-cols-7 text-[11px] font-bold uppercase text-ink/50 text-center mb-1">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
          )}
          <div className={view === 'week' ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-px bg-plum/10 border border-plum/12' : 'grid grid-cols-7 gap-px bg-plum/10 border border-plum/12'}>
            {days.map((d) => renderDay(d))}
          </div>
          <p className="text-xs text-ink/45 mt-2">Drag a piece onto another day to reschedule. Hover a day and tap + to add an idea for it.</p>
        </div>

        <aside className="card p-4 h-fit">
          <h3 className="font-display text-base text-plum">Unscheduled</h3>
          <p className="hand text-lg leading-none mb-3">drag onto a day</p>
          <div className="space-y-1.5">
            {tray.map((i) => (
              <Chip key={i.id} item={i} pillar={pillarById[i.pillar_id]} />
            ))}
            {ideasTray.length > 0 && <p className="text-[10px] uppercase tracking-wider text-ink/40 pt-2">From the idea bank</p>}
            {ideasTray.map((i) => (
              <Chip key={i.id} item={i} pillar={pillarById[i.pillar_id]} />
            ))}
            {!tray.length && !ideasTray.length && <p className="text-sm text-ink/45">Everything has a date 🎉</p>}
          </div>
        </aside>
      </div>
    </div>
  )
}
