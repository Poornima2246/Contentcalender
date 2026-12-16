import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, ExternalLink, PenLine } from 'lucide-react'
import { useStore } from '../data/StoreContext'
import { EmptyState, PageHeader, PillarPill, Pill } from '../components/ui/Bits'
import { Input, Select } from '../components/ui/Field'
import Modal from '../components/ui/Modal'
import { Columns, HBars } from '../components/ui/Charts'
import { Performance } from './Workspace'
import { byObjective, byPillar, fmtNum, monthly, publishedWithMetrics, topBy, totals } from '../lib/analytics'
import { FORMATS, METRIC_FIELDS, STICKER_BY_KEY } from '../lib/constants'
import { fmtDay, fmtMonthShort } from '../lib/dates'

const SORTS = [
  { key: 'published_at', label: 'Newest' },
  ...METRIC_FIELDS.map((m) => ({ key: m.key, label: m.label })),
]

function TopList({ title, rows, metric, unit }) {
  return (
    <div className="card p-4">
      <p className="label">{title}</p>
      {rows.length ? (
        <ol className="space-y-2">
          {rows.map((r, i) => (
            <li key={r.id} className="flex items-baseline gap-2">
              <span className="font-display text-plum/50 w-4">{i + 1}</span>
              <Link to={`/content/${r.id}`} className="flex-1 min-w-0 text-sm text-ink truncate hover:text-plum" title={r.title}>
                {r.title}
              </Link>
              <span className="font-semibold text-plum text-sm tabular-nums">
                {fmtNum(r.metrics[metric])}
                <span className="text-[10px] text-ink/45 font-normal"> {unit}</span>
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="hand text-lg text-ink/45">no numbers entered yet</p>
      )}
    </div>
  )
}

export default function Published() {
  const { items, pillars, settings, metricsByContent, saveMetrics } = useStore()
  const [f, setF] = useState({ pillar: '', objective: '', format: '', month: '' })
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('published_at')
  const [editing, setEditing] = useState(null)

  const all = useMemo(() => publishedWithMetrics(items, metricsByContent), [items, metricsByContent])
  const months = [...new Set(all.map((p) => (p.published_at || '').slice(0, 7)).filter(Boolean))].sort().reverse()
  const pillarById = Object.fromEntries(pillars.map((p) => [p.id, p]))

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    let r = all.filter(
      (p) =>
        (!f.pillar || p.pillar_id === f.pillar) &&
        (!f.objective || p.objective === f.objective) &&
        (!f.format || p.format === f.format) &&
        (!f.month || (p.published_at || '').startsWith(f.month)) &&
        (!needle || `${p.code} ${p.title} ${p.hook || ''}`.toLowerCase().includes(needle)),
    )
    if (sort !== 'published_at') r = [...r].sort((a, b) => b.metrics[sort] - a.metrics[sort])
    return r
  }, [all, f, q, sort])

  const t = totals(rows)
  const withData = rows.filter((r) => r.hasMetrics).length
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  const pillarStats = byPillar(rows, pillars).filter((p) => p.posts)
  const objStats = byObjective(rows, settings.objectives).filter((o) => o.posts)
  const monthStats = monthly(rows, 6)

  if (!all.length) {
    return (
      <div>
        <PageHeader note="your content history" title="Published" />
        <EmptyState icon={BarChart3} title="Nothing published yet" hint="move a card to ‘Published’ and it lands here, forever" action={<Link to="/pipeline" className="btn-primary">Go to pipeline</Link>} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader note="every post stays here, forever" title="Published library" />

      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-2">
        <Select value={f.pillar} onChange={set('pillar')} aria-label="Pillar">
          <option value="">All pillars</option>
          {pillars.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
        <Select value={f.objective} onChange={set('objective')} aria-label="Objective">
          <option value="">All objectives</option>
          {settings.objectives.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </Select>
        <Select value={f.format} onChange={set('format')} aria-label="Format">
          <option value="">All formats</option>
          {FORMATS.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </Select>
        <Select value={f.month} onChange={set('month')} aria-label="Month">
          <option value="">All time</option>
          {months.map((m) => (
            <option key={m} value={m}>
              {fmtMonthShort(m)}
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
        <Input className="col-span-2" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
      </div>

      {/* totals */}
      <div className="card p-4">
        <p className="text-xs text-ink/55 mb-3">
          Showing {rows.length} post{rows.length === 1 ? '' : 's'}
          {withData < rows.length && ` · ${rows.length - withData} without numbers yet (not counted in averages)`}
        </p>
        <div className="grid grid-cols-3 md:grid-cols-5 xl:grid-cols-9 gap-3">
          {METRIC_FIELDS.map((m) => (
            <div key={m.key}>
              <p className="text-[10px] uppercase tracking-wider text-ink/50">{m.label}</p>
              <p className="font-display text-xl text-plum">{fmtNum(t[m.key])}</p>
            </div>
          ))}
        </div>
      </div>

      {/* leaderboards */}
      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
        <TopList title="Best performing (views)" rows={topBy(rows, 'views')} metric="views" unit="views" />
        <TopList title="Most followers gained" rows={topBy(rows, 'followers_gained')} metric="followers_gained" unit="new" />
        <TopList title="Most saved" rows={topBy(rows, 'saves')} metric="saves" unit="saves" />
        <TopList title="Most shared" rows={topBy(rows, 'shares')} metric="shares" unit="shares" />
      </div>

      {/* charts */}
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="card p-5">
          <h3 className="font-display text-base text-plum mb-3">Views by pillar</h3>
          <HBars rows={pillarStats.map((p) => ({ label: p.pillar.name, value: p.views, sub: `${p.posts} post${p.posts === 1 ? '' : 's'} · avg ${fmtNum(p.avgViews)}`, color: STICKER_BY_KEY[p.pillar.color]?.fg }))} />
        </div>
        <div className="card p-5">
          <h3 className="font-display text-base text-plum mb-3">Views by objective</h3>
          <HBars rows={objStats.map((o) => ({ label: o.objective, value: o.views, sub: `${o.posts} post${o.posts === 1 ? '' : 's'} · ${fmtNum(o.followers_gained)} followers · ${fmtNum(o.enquiries)} enquiries` }))} />
        </div>
        <div className="card p-5">
          <h3 className="font-display text-base text-plum mb-3">Monthly views</h3>
          <Columns data={monthStats.map((m) => ({ label: fmtMonthShort(m.key), value: m.views }))} highlightLast />
          <p className="text-xs text-ink/50 mt-2">Followers gained: {monthStats.map((m) => `${fmtMonthShort(m.key)} ${fmtNum(m.followers_gained)}`).join(' · ')}</p>
        </div>
      </div>

      {/* table */}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm min-w-[820px]">
          <thead>
            <tr className="text-left border-b border-dashed border-plum/25">
              <th className="label !mb-0 p-3">Post</th>
              <th className="label !mb-0 p-3">Date</th>
              {['views', 'reach', 'likes', 'comments', 'shares', 'saves', 'profile_visits', 'followers_gained', 'enquiries'].map((k) => (
                <th key={k} className="label !mb-0 p-3 text-right whitespace-nowrap">
                  {METRIC_FIELDS.find((m) => m.key === k).label.replace('Followers gained', 'Followers').replace('Profile visits', 'Visits')}
                </th>
              ))}
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-b border-plum/8 hover:bg-plum/[0.03]">
                <td className="p-3 max-w-[260px]">
                  <Link to={`/content/${p.id}`} className="font-medium text-ink hover:text-plum line-clamp-2">
                    {p.title}
                  </Link>
                  <span className="flex items-center gap-1.5 mt-1">
                    <span className="font-mono text-[10px] text-plum-soft">{p.code}</span>
                    <PillarPill pillar={pillarById[p.pillar_id]} />
                    {!p.hasMetrics && <Pill color="butter">no numbers</Pill>}
                  </span>
                </td>
                <td className="p-3 whitespace-nowrap text-ink/60">{fmtDay(p.published_at)}</td>
                {['views', 'reach', 'likes', 'comments', 'shares', 'saves', 'profile_visits', 'followers_gained', 'enquiries'].map((k) => (
                  <td key={k} className="p-3 text-right tabular-nums text-ink/80">
                    {p.hasMetrics ? fmtNum(p.metrics[k]) : <span className="text-ink/25">—</span>}
                  </td>
                ))}
                <td className="p-3 whitespace-nowrap text-right">
                  {p.published_url && (
                    <a href={p.published_url} target="_blank" rel="noreferrer" className="inline-block p-1 text-ink/40 hover:text-plum" aria-label="Open on Instagram">
                      <ExternalLink size={14} />
                    </a>
                  )}
                  <button onClick={() => setEditing(p)} className="inline-block p-1 text-plum-soft hover:text-plum" aria-label={`Edit numbers for ${p.code}`}>
                    <PenLine size={14} />
                  </button>
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={12} className="p-8 text-center hand text-xl text-ink/45">
                  no posts match these filters
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing ? `${editing.code} · numbers` : ''} subtitle="from Instagram Insights" width="max-w-2xl">
        {editing && <Performance item={editing} metrics={metricsByContent[editing.id]} saveMetrics={saveMetrics} />}
      </Modal>
    </div>
  )
}
