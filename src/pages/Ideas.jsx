import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Lightbulb, PenLine, Pencil, Play, Search, Trash2, X } from 'lucide-react'
import { useStore } from '../data/StoreContext'
import { useQuickAdd } from '../components/layout/AppShell'
import { useConfirm } from '../components/ui/Confirm'
import { useToast } from '../components/ui/Toast'
import { EmptyState, PageHeader, Pill, PillarPill, PriorityPill, StagePill } from '../components/ui/Bits'
import { Input, Select } from '../components/ui/Field'
import Tape from '../components/ui/Tape'
import { FORMATS, PRIORITY_BY_KEY, STAGES } from '../lib/constants'
import { fmtDay } from '../lib/dates'

const SORTS = [
  { key: 'priority', label: 'Priority' },
  { key: 'date', label: 'Planned date' },
  { key: 'pillar', label: 'Pillar' },
  { key: 'newest', label: 'Newest first' },
]

export default function Ideas() {
  const { items, pillars, topics, projects, settings, moveStage, remove } = useStore()
  const openForm = useQuickAdd()
  const confirm = useConfirm()
  const toast = useToast()

  const [scope, setScope] = useState('bank') // bank | all
  const [q, setQ] = useState('')
  const [f, setF] = useState({ pillar: '', format: '', objective: '', priority: '', stage: '', project: '' })
  const [sort, setSort] = useState('priority')

  const pillarById = Object.fromEntries(pillars.map((p) => [p.id, p]))
  const topicById = Object.fromEntries(topics.map((t) => [t.id, t]))
  const projectById = Object.fromEntries(projects.map((p) => [p.id, p]))
  const setFilter = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  const activeFilters = Object.values(f).some(Boolean) || q

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    let r = items.filter((i) => (scope === 'bank' ? i.stage === 'idea' : true))
    if (needle) {
      r = r.filter((i) => [i.code, i.title, i.hook, i.description, i.audience, i.notes, topicById[i.topic_id]?.name].some((x) => (x || '').toLowerCase().includes(needle)))
    }
    if (f.pillar) r = r.filter((i) => i.pillar_id === f.pillar)
    if (f.format) r = r.filter((i) => i.format === f.format)
    if (f.objective) r = r.filter((i) => i.objective === f.objective)
    if (f.priority) r = r.filter((i) => i.priority === f.priority)
    if (f.stage) r = r.filter((i) => i.stage === f.stage)
    if (f.project) r = r.filter((i) => i.project_id === f.project)
    const cmp = {
      priority: (a, b) => (PRIORITY_BY_KEY[b.priority]?.weight || 0) - (PRIORITY_BY_KEY[a.priority]?.weight || 0),
      date: (a, b) => (a.planned_date || '9999').localeCompare(b.planned_date || '9999'),
      pillar: (a, b) => (pillarById[a.pillar_id]?.position ?? 99) - (pillarById[b.pillar_id]?.position ?? 99),
      newest: (a, b) => (b.created_at || '').localeCompare(a.created_at || ''),
    }[sort]
    return [...r].sort((a, b) => cmp(a, b) || (b.created_at || '').localeCompare(a.created_at || ''))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, scope, q, f, sort, topics, pillars])

  const del = async (i) => {
    if (i.stage === 'published') return toast.info('Published posts stay in your content history, so they can’t be deleted.')
    const ok = await confirm({
      title: `Delete ${i.code}?`,
      message: `“${i.title}” and its script, production notes and caption will be permanently removed. This can’t be undone.`,
      confirmLabel: 'Delete idea',
      danger: true,
    })
    if (ok) {
      await remove('content_items', i.id)
      toast.success('Idea deleted')
    }
  }

  const bankCount = items.filter((i) => i.stage === 'idea').length

  return (
    <div>
      <PageHeader
        note="every great reel starts as a scribble"
        title={scope === 'bank' ? 'Idea bank' : 'All content'}
        actions={
          <button className="btn-primary" onClick={() => openForm()}>
            <Lightbulb size={15} /> New idea
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="inline-flex border border-plum/20 rounded-paper overflow-hidden bg-white text-sm font-semibold">
          {[
            ['bank', `Unused ideas (${bankCount})`],
            ['all', `Everything (${items.length})`],
          ].map(([k, l]) => (
            <button key={k} onClick={() => setScope(k)} className={`px-3 py-1.5 ${scope === k ? 'bg-plum text-paper' : 'text-plum hover:bg-plum/5'}`}>
              {l}
            </button>
          ))}
        </div>
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-plum-soft/60" />
          <Input className="pl-9" placeholder="Search title, hook, notes, ID…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search ideas" />
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-2 mb-5">
        <Select value={f.pillar} onChange={setFilter('pillar')} aria-label="Filter by pillar">
          <option value="">All pillars</option>
          {pillars.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
        <Select value={f.format} onChange={setFilter('format')} aria-label="Filter by format">
          <option value="">All formats</option>
          {FORMATS.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </Select>
        <Select value={f.objective} onChange={setFilter('objective')} aria-label="Filter by objective">
          <option value="">All objectives</option>
          {settings.objectives.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </Select>
        <Select value={f.priority} onChange={setFilter('priority')} aria-label="Filter by priority">
          <option value="">Any priority</option>
          {['high', 'medium', 'low'].map((x) => (
            <option key={x} value={x}>
              {PRIORITY_BY_KEY[x].label}
            </option>
          ))}
        </Select>
        {scope === 'all' && (
          <Select value={f.stage} onChange={setFilter('stage')} aria-label="Filter by status">
            <option value="">Any status</option>
            {STAGES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </Select>
        )}
        <Select value={f.project} onChange={setFilter('project')} aria-label="Filter by project">
          <option value="">Any project</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
        <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
          {SORTS.map((s) => (
            <option key={s.key} value={s.key}>
              Sort: {s.label}
            </option>
          ))}
        </Select>
      </div>

      {activeFilters && (
        <button
          className="btn-quiet mb-4 -mt-2"
          onClick={() => {
            setQ('')
            setF({ pillar: '', format: '', objective: '', priority: '', stage: '', project: '' })
          }}
        >
          <X size={14} /> Clear filters
        </button>
      )}

      {list.length === 0 ? (
        <EmptyState
          icon={PenLine}
          title={items.length ? 'No ideas match' : 'No ideas yet'}
          hint={items.length ? 'try loosening the filters' : 'start with one — even a half-baked one counts'}
          action={
            !items.length && (
              <button className="btn-primary" onClick={() => openForm()}>
                Add an idea
              </button>
            )
          }
        />
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {list.map((i, idx) => (
            <article key={i.id} className="card card-hover p-4 pt-5 flex flex-col group">
              {idx % 3 === 0 && <Tape className="right-6" tone={idx % 2 ? 'blush' : ''} />}
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-plum-soft/80">{i.code}</span>
                <div className="flex items-center gap-1.5">
                  {scope === 'all' && <StagePill stage={i.stage} />}
                  <PriorityPill priority={i.priority} />
                </div>
              </div>
              <Link to={`/content/${i.id}`} className="font-display text-[17px] leading-snug text-plum mt-2 hover:underline decoration-plum/30 underline-offset-2">
                {i.title}
              </Link>
              {i.hook && <p className="text-sm text-ink/65 italic mt-1.5 line-clamp-2">“{i.hook}”</p>}
              <div className="flex flex-wrap gap-1.5 mt-3">
                <PillarPill pillar={pillarById[i.pillar_id]} />
                {topicById[i.topic_id] && <Pill color="sky">{topicById[i.topic_id].name}</Pill>}
                <Pill color="peach">{i.format}</Pill>
                <Pill color="butter">{i.objective}</Pill>
              </div>
              <div className="text-xs text-ink/50 mt-3 flex flex-wrap gap-x-3 gap-y-0.5">
                {i.planned_date && <span>Planned {fmtDay(i.planned_date)}</span>}
                {i.source && <span>{i.source}</span>}
                {projectById[i.project_id] && <span>↳ {projectById[i.project_id].name}</span>}
              </div>
              <div className="mt-auto pt-4 flex items-center gap-1.5">
                {i.stage === 'idea' ? (
                  <button className="btn-primary !py-1.5 !px-2.5 text-xs" onClick={() => moveStage(i.id, 'selected')} title="Move to production pipeline">
                    <Play size={12} /> Start producing
                  </button>
                ) : (
                  <Link to={`/content/${i.id}`} className="btn-ghost !py-1.5 !px-2.5 text-xs">
                    Open workspace
                  </Link>
                )}
                <button className="btn-quiet !py-1.5 ml-auto" onClick={() => openForm({ item: i })} aria-label={`Edit ${i.code}`}>
                  <Pencil size={14} />
                </button>
                <button className="btn-quiet !py-1.5 hover:!text-red-700" onClick={() => del(i)} aria-label={`Delete ${i.code}`}>
                  <Trash2 size={14} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
