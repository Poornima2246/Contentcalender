import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { GripVertical, Plus } from 'lucide-react'
import { useStore } from '../data/StoreContext'
import { useQuickAdd } from '../components/layout/AppShell'
import { useConfirm } from '../components/ui/Confirm'
import { PageHeader, PillarPill, PriorityPill } from '../components/ui/Bits'
import { Select } from '../components/ui/Field'
import { STAGES, STAGE_BY_KEY, PRIORITY_BY_KEY } from '../lib/constants'
import { fmtDay } from '../lib/dates'

function Card({ item, pillar, onMove }) {
  const nav = useNavigate()
  const date = item.stage === 'published' ? item.published_at : item.planned_date
  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', item.id)
        e.dataTransfer.effectAllowed = 'move'
        e.currentTarget.style.opacity = 0.45
      }}
      onDragEnd={(e) => (e.currentTarget.style.opacity = 1)}
      onClick={() => nav(`/content/${item.id}`)}
      className="card card-hover p-3 cursor-pointer select-none group"
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && nav(`/content/${item.id}`)}
    >
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10.5px] text-plum-soft/80">{item.code}</span>
        <GripVertical size={14} className="text-plum/25 group-hover:text-plum/60 hidden md:block" />
      </div>
      <p className="text-sm font-medium leading-snug mt-1 text-ink line-clamp-3">{item.title}</p>
      <div className="flex flex-wrap items-center gap-1.5 mt-2">
        <PillarPill pillar={pillar} />
        <PriorityPill priority={item.priority} />
      </div>
      <div className="flex items-center justify-between mt-2.5 text-[11px] text-ink/50">
        <span>{date ? fmtDay(date) : 'No date'}</span>
        <span>{item.format}</span>
      </div>
      {/* touch-friendly move control (drag-and-drop doesn't work on phones) */}
      <select
        value={item.stage}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => onMove(item, e.target.value)}
        aria-label={`Move ${item.code} to stage`}
        className="md:hidden mt-2 w-full text-[11px] border border-plum/20 rounded px-1.5 py-1 bg-white text-plum"
      >
        {STAGES.map((s) => (
          <option key={s.key} value={s.key}>
            {s.label}
          </option>
        ))}
      </select>
    </div>
  )
}

export default function Pipeline() {
  const { items, pillars, moveStage } = useStore()
  const openForm = useQuickAdd()
  const confirm = useConfirm()
  const [over, setOver] = useState(null)
  const [pillarFilter, setPillarFilter] = useState('')

  const pillarById = Object.fromEntries(pillars.map((p) => [p.id, p]))
  const shown = useMemo(() => items.filter((i) => !pillarFilter || i.pillar_id === pillarFilter), [items, pillarFilter])

  const move = async (item, stage) => {
    if (!item || item.stage === stage) return
    if (item.stage === 'published') {
      const ok = await confirm({
        title: 'Move out of Published?',
        message: `${item.code} is already published. Moving it back to “${STAGE_BY_KEY[stage].label}” removes its publish date (your saved metrics stay safe).`,
        confirmLabel: 'Move it',
      })
      if (!ok) return
    }
    moveStage(item.id, stage)
  }

  const drop = (e, stage) => {
    e.preventDefault()
    setOver(null)
    const id = e.dataTransfer.getData('text/plain')
    move(items.find((i) => i.id === id), stage)
  }

  return (
    <div>
      <PageHeader
        note="drag cards along the board ✿"
        title="Production pipeline"
        actions={
          <>
            <Select value={pillarFilter} onChange={(e) => setPillarFilter(e.target.value)} aria-label="Filter by pillar" className="!w-auto">
              <option value="">All pillars</option>
              {pillars.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
            <button className="btn-primary" onClick={() => openForm()}>
              <Plus size={15} /> New idea
            </button>
          </>
        }
      />

      <div className="-mx-4 md:-mx-8 px-4 md:px-8 overflow-x-auto pb-4">
        <div className="flex gap-3 min-w-max">
          {STAGES.map((s) => {
            const col = shown.filter((i) => i.stage === s.key)
            const sorted = [...col].sort((a, b) => (PRIORITY_BY_KEY[b.priority]?.weight || 0) - (PRIORITY_BY_KEY[a.priority]?.weight || 0) || (a.planned_date || '9').localeCompare(b.planned_date || '9'))
            return (
              <section
                key={s.key}
                onDragOver={(e) => {
                  e.preventDefault()
                  setOver(s.key)
                }}
                onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(null)}
                onDrop={(e) => drop(e, s.key)}
                className={`w-[250px] shrink-0 rounded-paper border border-dashed border-plum/25 bg-white/55 flex flex-col max-h-[calc(100vh-260px)] min-h-[260px] transition ${over === s.key ? 'drop-active' : ''}`}
                aria-label={s.label}
              >
                <header className="px-3 py-2.5 flex items-center justify-between border-b border-dashed border-plum/20">
                  <h2 className="text-[13px] font-bold text-plum">{s.label}</h2>
                  <span className="text-[11px] font-semibold bg-plum/10 text-plum rounded px-1.5 py-0.5">{col.length}</span>
                </header>
                <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
                  {sorted.map((i) => (
                    <Card key={i.id} item={i} pillar={pillarById[i.pillar_id]} onMove={move} />
                  ))}
                  {!col.length && <p className="hand text-lg text-center text-plum-soft/50 pt-6">drop here</p>}
                </div>
              </section>
            )
          })}
        </div>
      </div>
      <p className="text-xs text-ink/45 mt-1">
        Tip: open a card for its full workspace — script, production notes and publishing. <Link to="/ideas" className="underline">Idea bank</Link>
      </p>
    </div>
  )
}
