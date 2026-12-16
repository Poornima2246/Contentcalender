import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Flame, Lightbulb, PenLine } from 'lucide-react'
import { useStore } from '../data/StoreContext'
import { useQuickAdd } from '../components/layout/AppShell'
import { EmptyState, PageHeader, Pill, Stat } from '../components/ui/Bits'
import { Columns, Ring } from '../components/ui/Charts'
import Tape from '../components/ui/Tape'
import ItemLine from '../components/ideas/ItemLine'
import { fmtNum, publishedWithMetrics, recommendNext, totals, weeklyConsistency } from '../lib/analytics'
import { addDays, fmtDay, fmtMonthShort, greeting, relativeDay, todayISO, weekDays, weekdayShort } from '../lib/dates'
import { STAGES } from '../lib/constants'

export default function Dashboard() {
  const { items, pillars, settings, metricsByContent, moveStage } = useStore()
  const openForm = useQuickAdd()
  const nav = useNavigate()
  const today = todayISO()

  const published = useMemo(() => publishedWithMetrics(items, metricsByContent), [items, metricsByContent])
  const t = useMemo(() => totals(published), [published])
  const count = (...stages) => items.filter((i) => stages.includes(i.stage)).length
  const rec = useMemo(() => recommendNext(items, pillars), [items, pillars])
  const cons = useMemo(() => weeklyConsistency(items, settings.weekly_target), [items, settings.weekly_target])

  const week = weekDays(today)
  const workflowFor = (iso) => settings.workflow.filter((w) => w.dow === new Date(iso + 'T00:00').getDay())
  const itemsOn = (iso) => items.filter((i) => i.planned_date === iso && i.stage !== 'idea')
  const upcoming = items
    .filter((i) => ['ready_to_publish', 'scheduled'].includes(i.stage) || (i.planned_date && i.planned_date >= today && !['published', 'idea'].includes(i.stage)))
    .filter((i) => i.stage !== 'published' && i.planned_date)
    .sort((a, b) => a.planned_date.localeCompare(b.planned_date))
    .slice(0, 5)
  const recent = published.slice(0, 4)

  const stats = [
    { label: 'Content ideas', value: items.length, hint: `${count('idea')} still in the bank` },
    { label: 'Ready to create', value: count('selected'), hint: 'selected, waiting for a script' },
    { label: 'Scripts in progress', value: count('script') },
    { label: 'Awaiting editing', value: count('editing'), hint: `${count('shooting')} being shot` },
    { label: 'Scheduled', value: count('scheduled') },
    { label: 'Published', value: published.length },
    { label: 'Total views', value: fmtNum(t.views), hint: published.some((p) => !p.hasMetrics) ? 'some posts have no numbers yet' : 'from your entries' },
    { label: 'Followers gained', value: fmtNum(t.followers_gained) },
    { label: 'Saves + shares', value: fmtNum(t.saves + t.shares), hint: `${fmtNum(t.saves)} saves · ${fmtNum(t.shares)} shares` },
    { label: 'Enquiries', value: fmtNum(t.enquiries), hint: 'for Weepek' },
  ]

  const startRec = async () => {
    if (rec.item.stage === 'idea') await moveStage(rec.item.id, 'selected')
    nav(`/content/${rec.item.id}`)
  }

  const cur = cons.current
  const pct = Math.min(100, (cur.published / (settings.weekly_target || 1)) * 100)

  return (
    <div className="space-y-8">
      <PageHeader
        note={`${greeting()}, ${settings.founder.split(' ')[0]} ✿`}
        title="What shall we make today?"
        actions={
          <button className="btn-primary" onClick={() => openForm()}>
            <Lightbulb size={15} /> Quick idea
          </button>
        }
      />

      {/* next up + consistency */}
      <section className="grid lg:grid-cols-3 gap-5">
        <div className="card p-6 lg:col-span-2 bg-white relative">
          <Tape className="left-6" tone="butter" />
          <p className="hand text-xl leading-none">next up</p>
          {rec ? (
            <>
              <h2 className="font-display text-2xl md:text-[28px] text-plum mt-1 leading-snug">{rec.item.title}</h2>
              {rec.item.hook && <p className="text-ink/70 mt-2 italic">“{rec.item.hook}”</p>}
              <div className="flex flex-wrap gap-1.5 mt-3">
                <Pill color={pillars.find((p) => p.id === rec.item.pillar_id)?.color}>{pillars.find((p) => p.id === rec.item.pillar_id)?.name || 'No pillar'}</Pill>
                <Pill color="sky">{rec.item.format}</Pill>
                <Pill color="butter">{rec.item.code}</Pill>
              </div>
              {rec.reasons.length > 0 && (
                <ul className="mt-4 text-sm text-ink/65 space-y-1">
                  {rec.reasons.slice(0, 3).map((r) => (
                    <li key={r}>· {r}</li>
                  ))}
                </ul>
              )}
              <div className="mt-5 flex gap-2">
                <button className="btn-primary" onClick={startRec}>
                  {rec.item.stage === 'idea' ? 'Start this one' : 'Open workspace'} <ArrowRight size={15} />
                </button>
                <Link to="/ideas" className="btn-ghost">
                  See idea bank
                </Link>
              </div>
            </>
          ) : (
            <div className="mt-2">
              <h2 className="font-display text-2xl text-plum">Your idea bank is empty</h2>
              <p className="text-ink/65 mt-1">Add a few ideas — or pull some from a client project — and I'll suggest what to create next.</p>
              <div className="flex gap-2 mt-4">
                <button className="btn-primary" onClick={() => openForm()}>
                  <PenLine size={15} /> Add an idea
                </button>
                <Link to="/projects" className="btn-ghost">
                  From a project
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="card p-6">
          <p className="label">Weekly consistency</p>
          <div className="flex items-center gap-4">
            <Ring value={pct} label="this week" />
            <div className="text-sm">
              <p className="font-display text-2xl text-plum leading-none">
                {cur.published}
                <span className="text-ink/40 text-base"> / {settings.weekly_target}</span>
              </p>
              <p className="text-ink/60 mt-1">posts published</p>
              {cons.streak > 0 && (
                <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-plum-soft">
                  <Flame size={13} /> {cons.streak}-week streak
                </p>
              )}
            </div>
          </div>
          <div className="mt-4">
            <Columns data={cons.rows.map((r) => ({ label: fmtDay(r.start), value: r.published }))} height={96} highlightLast />
          </div>
        </div>
      </section>

      {/* stats */}
      <section>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {stats.map((s) => (
            <Stat key={s.label} {...s} />
          ))}
        </div>
      </section>

      {/* pipeline overview */}
      <section className="card p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-lg text-plum">Pipeline</h2>
          <Link to="/pipeline" className="text-xs font-semibold text-plum-soft hover:text-plum inline-flex items-center gap-1">
            Open board <ArrowRight size={12} />
          </Link>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
          {STAGES.map((s) => {
            const n = count(s.key)
            return (
              <Link key={s.key} to="/pipeline" className={`rounded-paper border px-2.5 py-2 transition hover:border-plum/40 ${n ? 'bg-sticker-lavender/40 border-plum/20' : 'border-dashed border-plum/15'}`}>
                <p className="font-display text-2xl text-plum leading-none">{n}</p>
                <p className="text-[10.5px] text-ink/60 mt-1 leading-tight">{s.label}</p>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="grid lg:grid-cols-2 gap-5">
        {/* this week */}
        <div className="card p-5">
          <h2 className="font-display text-lg text-plum mb-3">This week</h2>
          <ul className="divide-y divide-dashed divide-plum/15">
            {week.map((d) => {
              const wf = workflowFor(d)
              const its = itemsOn(d)
              return (
                <li key={d} className={`py-2.5 flex gap-3 ${d === today ? 'bg-sticker-butter/40 -mx-2 px-2 rounded' : ''}`}>
                  <div className="w-12 shrink-0">
                    <p className={`text-xs font-bold uppercase tracking-wide ${d === today ? 'text-plum' : 'text-ink/55'}`}>{weekdayShort(d)}</p>
                    <p className="text-[11px] text-ink/45">{fmtDay(d)}</p>
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    {wf.map((w) => (
                      <p key={w.label} className="hand text-lg leading-none">
                        {w.label}
                      </p>
                    ))}
                    {its.map((i) => (
                      <ItemLine key={i.id} item={i} showDate={false} />
                    ))}
                    {!wf.length && !its.length && <p className="text-xs text-ink/35">free day</p>}
                  </div>
                </li>
              )
            })}
          </ul>
        </div>

        <div className="space-y-5">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-display text-lg text-plum">Upcoming schedule</h2>
              <Link to="/planner" className="text-xs font-semibold text-plum-soft hover:text-plum">
                Planner
              </Link>
            </div>
            {upcoming.length ? (
              <div className="divide-y divide-dashed divide-plum/15">
                {upcoming.map((i) => (
                  <ItemLine key={i.id} item={i} right={<span className="text-[11px] font-semibold text-plum-soft">{relativeDay(i.planned_date)}</span>} showDate={false} />
                ))}
              </div>
            ) : (
              <p className="hand text-lg py-3">Nothing scheduled yet — give a piece a publishing date.</p>
            )}
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-display text-lg text-plum">Recently published</h2>
              <Link to="/published" className="text-xs font-semibold text-plum-soft hover:text-plum">
                Library
              </Link>
            </div>
            {recent.length ? (
              <div className="divide-y divide-dashed divide-plum/15">
                {recent.map((i) => (
                  <ItemLine
                    key={i.id}
                    item={i}
                    showStage={false}
                    right={<span className="text-[11px] text-ink/50 tabular-nums">{i.hasMetrics ? `${fmtNum(i.metrics.views)} views` : 'add numbers'}</span>}
                  />
                ))}
              </div>
            ) : (
              <p className="hand text-lg py-3">Your first published post will show up here.</p>
            )}
          </div>
        </div>
      </section>

      {!items.length && (
        <EmptyState icon={Lightbulb} title="A fresh page" hint="press N anywhere to add your first idea" action={<button className="btn-primary" onClick={() => openForm()}>Add first idea</button>} />
      )}
    </div>
  )
}
