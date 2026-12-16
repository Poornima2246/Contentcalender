import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Info, Plus } from 'lucide-react'
import { useStore } from '../data/StoreContext'
import { useQuickAdd } from '../components/layout/AppShell'
import { PageHeader, Pill } from '../components/ui/Bits'
import { HBars } from '../components/ui/Charts'
import { byHookStyle, byPillar, byTopic, fmtNum, publishedWithMetrics, repetitiveTopics, uncoveredTopics, unusedIdeas } from '../lib/analytics'
import { STICKER_BY_KEY } from '../lib/constants'
import { daysBetween, fmtDay, todayISO } from '../lib/dates'

const MIN = 3 // posts with numbers before we say anything comparative

function Block({ title, question, basis, children }) {
  return (
    <section className="card p-5">
      <p className="hand text-lg leading-none">{question}</p>
      <h2 className="font-display text-lg text-plum mb-1">{title}</h2>
      {basis && <p className="text-[11px] text-ink/50 mb-4">{basis}</p>}
      {children}
    </section>
  )
}
const Thin = ({ n }) => (
  <p className="text-sm text-ink/55 bg-sticker-butter/40 border border-dashed border-plum-soft/30 rounded-paper p-3">
    Not enough numbers yet. You have {n} published post{n === 1 ? '' : 's'} with metrics — comparisons start to mean something from {MIN}. Keep logging your Insights.
  </p>
)

export default function Intelligence() {
  const { items, pillars, topics, projects, metricsByContent } = useStore()
  const openForm = useQuickAdd()
  const published = useMemo(() => publishedWithMetrics(items, metricsByContent), [items, metricsByContent])
  const withData = published.filter((p) => p.hasMetrics)
  const n = withData.length
  const enough = n >= MIN
  const today = todayISO()

  const pillarStats = byPillar(withData, pillars).filter((p) => p.posts)
  const topicStats = byTopic(withData, topics, pillars)
  const hooks = byHookStyle(withData)
  const enquiryPosts = withData.filter((p) => p.metrics.enquiries > 0).sort((a, b) => b.metrics.enquiries - a.metrics.enquiries)
  const uncovered = uncoveredTopics(items, topics, pillars)
  const unused = unusedIdeas(items)
  const repeat = repetitiveTopics(items, topics)

  // recommendations — each one cites the record count it comes from
  const recs = []
  const last10 = published.slice(0, 10)
  pillars.forEach((p) => {
    const c = last10.filter((i) => i.pillar_id === p.id).length
    if (published.length >= 4 && c === 0) recs.push(`Nothing from “${p.name}” in your last ${last10.length} published posts — it may be time for one.`)
  })
  if (enough && pillarStats.length > 1) {
    const best = [...pillarStats].sort((a, b) => b.avgReach - a.avgReach)[0]
    recs.push(`“${best.pillar.name}” has the highest average reach so far (${fmtNum(best.avgReach)} across ${best.withData} post${best.withData === 1 ? '' : 's'}). With this little data it's a hint, not a rule.`)
  }
  if (repeat.length) recs.push(`“${repeat[0].name}” appears in ${repeat[0].count} of your last ${repeat[0].of} posts — consider a fresh angle or a different topic.`)
  if (uncovered.length) recs.push(`${uncovered.length} topic${uncovered.length === 1 ? ' has' : 's have'} never been used. Next in line: “${uncovered[0].name}”.`)
  if (unused.length > 0) {
    const old = unused[0]
    const age = old.created_at ? daysBetween(old.created_at.slice(0, 10), today) : 0
    if (age >= 14) recs.push(`${old.code} “${old.title}” has been sitting in the idea bank for ${age} days — use it, update it, or let it go.`)
  }
  const missingNums = published.length - n
  if (missingNums > 0) recs.push(`${missingNums} published post${missingNums === 1 ? ' has' : 's have'} no numbers entered — add them to make this page more accurate.`)

  return (
    <div className="space-y-5">
      <PageHeader note="what your own records say" title="Content intelligence" />

      <div className="flex gap-2 text-xs text-ink/65 bg-white/70 border border-dashed border-plum/25 rounded-paper p-3">
        <Info size={14} className="shrink-0 mt-0.5 text-plum-soft" />
        <p>
          Everything here is calculated from content and numbers you saved — nothing is estimated or pulled from Instagram. Small samples are flagged; treat early patterns as hints. Based on {published.length} published post{published.length === 1 ? '' : 's'}, {n} with numbers.
        </p>
      </div>

      <Block title="Suggestions" question="what to do next" basis="From your saved ideas, schedule and results">
        {recs.length ? (
          <ul className="space-y-2">
            {recs.map((r, i) => (
              <li key={i} className="flex gap-2 text-sm text-ink/80">
                <span className="text-plum-soft">✿</span>
                {r}
              </li>
            ))}
          </ul>
        ) : (
          <p className="hand text-lg text-ink/50">No suggestions yet — they appear as you add content and numbers.</p>
        )}
      </Block>

      <div className="grid lg:grid-cols-2 gap-5">
        <Block title="Which pillars generate the most reach?" question="pillars" basis={`Total and average reach per post · ${n} posts with numbers`}>
          {enough ? (
            <HBars rows={pillarStats.map((p) => ({ label: p.pillar.name, value: p.avgReach, sub: `avg per post · ${fmtNum(p.reach)} total · ${p.withData} post${p.withData === 1 ? '' : 's'}`, color: STICKER_BY_KEY[p.pillar.color]?.fg })).sort((a, b) => b.value - a.value)} />
          ) : (
            <Thin n={n} />
          )}
        </Block>

        <Block title="Which topics generate followers?" question="topics" basis="Followers gained, grouped by the topic you tagged">
          {enough && topicStats.length ? (
            <HBars rows={topicStats.sort((a, b) => b.followers_gained - a.followers_gained).slice(0, 6).map((t) => ({ label: t.topic.name, value: t.followers_gained, sub: `${t.pillarName} · ${t.posts} post${t.posts === 1 ? '' : 's'}` }))} />
          ) : enough ? (
            <p className="text-sm text-ink/55">Your posts aren’t tagged with topics yet — add a topic to each idea to see this.</p>
          ) : (
            <Thin n={n} />
          )}
        </Block>

        <Block title="Which posts create business enquiries?" question="enquiries" basis="Posts where you logged at least one enquiry">
          {enquiryPosts.length ? (
            <ul className="space-y-2.5">
              {enquiryPosts.map((p) => (
                <li key={p.id} className="flex items-baseline gap-3">
                  <span className="font-display text-xl text-plum w-7">{p.metrics.enquiries}</span>
                  <Link to={`/content/${p.id}`} className="flex-1 text-sm hover:text-plum">
                    {p.title}
                    <span className="block text-[11px] text-ink/50">{pillars.find((x) => x.id === p.pillar_id)?.name} · {p.objective} · {fmtDay(p.published_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink/55">No enquiries logged on any post yet.</p>
          )}
        </Block>

        <Block title="Which hooks perform better?" question="hooks" basis="Hooks grouped by how they’re written (question, number, story…) — a description of the text, not a prediction">
          {enough && hooks.length ? (
            <HBars rows={hooks.map((h) => ({ label: h.style, value: h.avgReach, sub: `avg reach per post · ${h.withData} post${h.withData === 1 ? '' : 's'}${h.withData < MIN ? ' · small sample' : ''}` }))} />
          ) : enough ? (
            <p className="text-sm text-ink/55">Add hooks to your posts to compare styles.</p>
          ) : (
            <Thin n={n} />
          )}
        </Block>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <Block title="Topics not covered yet" question="gaps" basis={`${uncovered.length} of ${topics.length} topics have no content`}>
          {uncovered.length ? (
            <ul className="space-y-2">
              {uncovered.slice(0, 8).map((t) => (
                <li key={t.id} className="flex items-center gap-2">
                  <span className="flex-1 min-w-0">
                    <span className="text-sm block truncate">{t.name}</span>
                    {t.pillar && <Pill color={t.pillar.color}>{t.pillar.name}</Pill>}
                  </span>
                  <button className="btn-quiet !px-1.5" aria-label={`Create idea for ${t.name}`} onClick={() => openForm({ defaults: { pillar_id: t.pillar_id, topic_id: t.id } })}>
                    <Plus size={15} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink/55">Every topic has at least one piece of content. 🎉</p>
          )}
        </Block>

        <Block title="Ideas still unused" question="idea bank" basis="Oldest first">
          {unused.length ? (
            <ul className="space-y-2">
              {unused.slice(0, 6).map((i) => (
                <li key={i.id}>
                  <Link to={`/content/${i.id}`} className="text-sm hover:text-plum block truncate">
                    {i.title}
                  </Link>
                  <span className="text-[11px] text-ink/45">{i.code} · added {i.created_at ? fmtDay(i.created_at.slice(0, 10)) : '—'}</span>
                </li>
              ))}
              {unused.length > 6 && <li className="text-xs text-ink/50">+ {unused.length - 6} more in the idea bank</li>}
            </ul>
          ) : (
            <p className="text-sm text-ink/55">Idea bank is empty.</p>
          )}
        </Block>

        <Block title="Getting repetitive?" question="repetition" basis="Topics used 3+ times in your last 8 published / scheduled posts">
          {repeat.length ? (
            <ul className="space-y-2">
              {repeat.map((r) => (
                <li key={r.id} className="text-sm">
                  <span className="font-semibold text-plum">{r.name}</span> — {r.count} of last {r.of}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink/55">No topic is dominating your recent posts.</p>
          )}
        </Block>
      </div>

      {projects.length > 0 && (
        <p className="text-xs text-ink/45">
          Client projects tracked: {projects.length} · ideas linked: {items.filter((i) => i.project_id).length}
        </p>
      )}
    </div>
  )
}
