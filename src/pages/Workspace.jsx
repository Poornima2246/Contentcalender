import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Clapperboard, Cloud, ExternalLink, FileText, Loader2, Pencil, Plus, Send, Trash2, TrendingUp, Wand2 } from 'lucide-react'
import { useStore } from '../data/StoreContext'
import { useQuickAdd } from '../components/layout/AppShell'
import { useConfirm } from '../components/ui/Confirm'
import { useToast } from '../components/ui/Toast'
import { CopyButton, EmptyState, PillarPill, PriorityPill } from '../components/ui/Bits'
import { Field, Input, Select, Textarea } from '../components/ui/Field'
import Tape from '../components/ui/Tape'
import { METRIC_FIELDS, STAGES } from '../lib/constants'
import { uid } from '../data/seed'
import { todayISO } from '../lib/dates'

/** Debounced autosave of a patch to one content item. */
function useAutosave(item, update) {
  const [draft, setDraft] = useState(item)
  const [state, setState] = useState('saved') // saved | saving
  const pending = useRef({})
  const timer = useRef(null)
  const idRef = useRef(item?.id)

  const flush = useCallback(async () => {
    clearTimeout(timer.current)
    const p = pending.current
    if (!Object.keys(p).length) return
    pending.current = {}
    await update('content_items', idRef.current, p)
    if (!Object.keys(pending.current).length) setState('saved')
  }, [update])

  useEffect(() => {
    idRef.current = item?.id
    setDraft(item)
    pending.current = {}
    setState('saved')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id])

  useEffect(() => {
    const onUnload = () => flush()
    window.addEventListener('beforeunload', onUnload)
    return () => {
      window.removeEventListener('beforeunload', onUnload)
      flush() // save anything pending when leaving the page
    }
  }, [flush])

  const patch = useCallback(
    (obj) => {
      setDraft((d) => ({ ...d, ...obj }))
      pending.current = { ...pending.current, ...obj }
      setState('saving')
      clearTimeout(timer.current)
      timer.current = setTimeout(flush, 700)
    },
    [flush],
  )

  return { draft, patch, state, flush }
}

const words = (s) => (s || '').trim().split(/\s+/).filter(Boolean).length

function Section({ title, hint, text, children, copy = true }) {
  return (
    <div>
      <Field
        label={title}
        hint={hint}
        action={copy ? <CopyButton text={text} /> : null}
      >
        {children}
      </Field>
    </div>
  )
}

const TABS = [
  { key: 'script', label: 'Script', icon: FileText },
  { key: 'production', label: 'Production', icon: Clapperboard },
  { key: 'publishing', label: 'Publishing', icon: Send },
  { key: 'performance', label: 'Performance', icon: TrendingUp },
]

export default function Workspace() {
  const { id } = useParams()
  const nav = useNavigate()
  const { items, pillars, topics, projects, metricsByContent, update, remove, saveMetrics } = useStore()
  const item = items.find((i) => i.id === id)
  const openForm = useQuickAdd()
  const confirm = useConfirm()
  const toast = useToast()
  const [tab, setTab] = useState('script')

  if (!item) {
    return <EmptyState title="This piece isn't here" hint="maybe it was deleted" action={<Link to="/pipeline" className="btn-primary">Back to pipeline</Link>} />
  }
  return <WorkspaceBody key={item.id} {...{ item, nav, pillars, topics, projects, metricsByContent, update, remove, saveMetrics, openForm, confirm, toast, tab, setTab }} />
}

function WorkspaceBody({ item, nav, pillars, topics, projects, metricsByContent, update, remove, saveMetrics, openForm, confirm, toast, tab, setTab }) {
  const { draft, patch, state } = useAutosave(item, update)
  const pillar = pillars.find((p) => p.id === draft.pillar_id)
  const topic = topics.find((t) => t.id === draft.topic_id)
  const project = projects.find((p) => p.id === draft.project_id)
  const script = draft.script || {}
  const prod = { broll: [], ...(draft.production || {}) }
  const setScript = (k) => (e) => patch({ script: { ...script, [k]: e.target.value } })
  const setProd = (k) => (e) => patch({ production: { ...prod, [k]: e.target.value } })
  const isPublished = draft.stage === 'published'
  const tabs = TABS.filter((t) => t.key !== 'performance' || isPublished)
  const activeTab = tabs.some((t) => t.key === tab) ? tab : 'script'

  const fullText = script.full || ''
  const assembled = useMemo(
    () => [draft.hook, script.intro, script.story, script.takeaway, script.cta].filter((x) => (x || '').trim()).join('\n\n'),
    [draft.hook, script.intro, script.story, script.takeaway, script.cta],
  )
  const buildFull = async () => {
    if (!assembled) return toast.info('Write a few sections first')
    if (fullText.trim() && fullText.trim() !== assembled.trim()) {
      const ok = await confirm({ title: 'Replace the full script?', message: 'Your current full script will be replaced with the sections stitched together.', confirmLabel: 'Replace' })
      if (!ok) return
    }
    patch({ script: { ...script, full: assembled } })
  }

  // b-roll checklist
  const [newBroll, setNewBroll] = useState('')
  const addBroll = () => {
    if (!newBroll.trim()) return
    patch({ production: { ...prod, broll: [...prod.broll, { id: uid(), text: newBroll.trim(), done: false }] } })
    setNewBroll('')
  }
  const toggleBroll = (bid) => patch({ production: { ...prod, broll: prod.broll.map((b) => (b.id === bid ? { ...b, done: !b.done } : b)) } })
  const delBroll = (bid) => patch({ production: { ...prod, broll: prod.broll.filter((b) => b.id !== bid) } })

  const del = async () => {
    if (isPublished) return toast.info('Published posts stay in your content history, so they can’t be deleted.')
    const ok = await confirm({ title: `Delete ${item.code}?`, message: 'The script, production notes and caption will be permanently removed.', confirmLabel: 'Delete', danger: true })
    if (ok) {
      await remove('content_items', item.id)
      nav('/pipeline')
    }
  }

  const applyStage = (stage) => {
    const p = { stage }
    if (stage === 'published') p.published_at = draft.published_at || todayISO()
    if (draft.stage === 'published' && stage !== 'published') p.published_at = null
    patch(p)
    if (stage === 'published') toast.success(`${item.code} published — add its numbers in the Performance tab`)
  }
  const changeStage = async (e) => {
    const stage = e.target.value
    if (draft.stage === 'published' && stage !== 'published') {
      const ok = await confirm({ title: 'Move out of Published?', message: 'This removes the publish date. Saved metrics are kept.', confirmLabel: 'Move it' })
      if (!ok) return
    }
    applyStage(stage)
  }

  return (
    <div>
      <Link to="/pipeline" className="inline-flex items-center gap-1 text-sm font-semibold text-plum-soft hover:text-plum mb-3">
        <ArrowLeft size={15} /> Pipeline
      </Link>

      {/* header */}
      <div className="card p-5 md:p-6 mb-6 relative">
        <Tape className="left-8" tone="blush" />
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="font-mono text-xs text-plum-soft">{item.code}</span>
              <PillarPill pillar={pillar} />
              {topic && <span className="text-xs text-ink/55">· {topic.name}</span>}
              <PriorityPill priority={draft.priority} />
            </div>
            <input
              value={draft.title || ''}
              onChange={(e) => patch({ title: e.target.value })}
              aria-label="Title"
              className="w-full bg-transparent font-display text-2xl md:text-3xl text-plum leading-tight focus:outline-none focus:bg-sticker-butter/30 rounded px-1 -mx-1"
            />
            {project && <p className="text-xs text-ink/55 mt-1.5">From client project: <Link to="/projects" className="font-semibold text-plum-soft hover:underline">{project.name}</Link></p>}
          </div>
          <div className="flex items-center gap-2 text-xs text-ink/50" aria-live="polite">
            {state === 'saving' ? (
              <>
                <Loader2 size={13} className="animate-spin" /> saving…
              </>
            ) : (
              <>
                <Cloud size={13} /> <Check size={12} className="-ml-1" /> saved
              </>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-4">
          <Select value={draft.stage} onChange={changeStage} className="!w-auto font-semibold" aria-label="Stage">
            {STAGES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </Select>
          <button className="btn-ghost" onClick={() => openForm({ item })}>
            <Pencil size={14} /> Details
          </button>
          <button className="btn-quiet hover:!text-red-700 ml-auto" onClick={del}>
            <Trash2 size={14} /> Delete
          </button>
        </div>
        {(draft.description || draft.audience) && (
          <p className="text-sm text-ink/65 mt-4 border-t border-dashed border-plum/20 pt-3">
            {draft.description}
            {draft.audience && <span className="block text-xs text-ink/50 mt-1">For: {draft.audience}</span>}
          </p>
        )}
      </div>

      {/* tabs */}
      <div className="flex gap-1 border-b border-dashed border-plum/25 mb-6 overflow-x-auto" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={activeTab === t.key}
            onClick={() => setTab(t.key)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px whitespace-nowrap ${activeTab === t.key ? 'border-plum text-plum' : 'border-transparent text-ink/50 hover:text-plum'}`}
          >
            <t.icon size={15} /> {t.label}
          </button>
        ))}
      </div>

      <div className="card p-5 md:p-7 space-y-6">
        {activeTab === 'script' && (
          <>
            <Section title="Hook" hint="The first 2 seconds. Make someone stop scrolling." text={draft.hook}>
              <Textarea ruled value={draft.hook} onChange={(e) => patch({ hook: e.target.value })} minRows={2} placeholder="e.g. I broke a client's website… on launch day." />
            </Section>
            <Section title="Introduction" text={script.intro}>
              <Textarea ruled value={script.intro} onChange={setScript('intro')} minRows={2} />
            </Section>
            <Section title="Main storytelling" text={script.story}>
              <Textarea ruled value={script.story} onChange={setScript('story')} minRows={5} />
            </Section>
            <div className="grid md:grid-cols-2 gap-6">
              <Section title="Key takeaway" text={script.takeaway}>
                <Textarea ruled value={script.takeaway} onChange={setScript('takeaway')} minRows={3} />
              </Section>
              <Section title="CTA" text={script.cta}>
                <Textarea ruled value={script.cta} onChange={setScript('cta')} minRows={3} placeholder="Follow for more · DM 'SITE' · Link in bio…" />
              </Section>
            </div>
            <div className="border-t border-dashed border-plum/25 pt-6">
              <Section
                title="Full script"
                hint={fullText.trim() ? `${words(fullText)} words · about ${Math.max(1, Math.round(words(fullText) / 2.2))} seconds spoken` : 'Stitch your sections together, then polish here.'}
                text={fullText}
              >
                <Textarea ruled value={fullText} onChange={setScript('full')} minRows={8} />
              </Section>
              <button className="btn-ghost mt-3" onClick={buildFull}>
                <Wand2 size={14} /> Build from sections
              </button>
            </div>
          </>
        )}

        {activeTab === 'production' && (
          <>
            <Section title="Shooting instructions" text={prod.shooting}>
              <Textarea ruled value={prod.shooting} onChange={setProd('shooting')} minRows={4} placeholder="Location, lighting, angles, outfit…" />
            </Section>
            <Field label="B-roll checklist" action={<CopyButton text={prod.broll.map((b) => `${b.done ? '[x]' : '[ ]'} ${b.text}`).join('\n')} />}>
              <ul className="space-y-1.5 mb-2">
                {prod.broll.map((b) => (
                  <li key={b.id} className="flex items-center gap-2.5 group">
                    <input type="checkbox" checked={b.done} onChange={() => toggleBroll(b.id)} className="w-4 h-4 accent-plum" aria-label={b.text} />
                    <span className={`flex-1 text-sm ${b.done ? 'line-through text-ink/40' : ''}`}>{b.text}</span>
                    <button onClick={() => delBroll(b.id)} aria-label="Remove" className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-ink/40 hover:text-red-700">
                      <Trash2 size={13} />
                    </button>
                  </li>
                ))}
                {!prod.broll.length && <li className="hand text-lg text-ink/45">no shots listed yet</li>}
              </ul>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  addBroll()
                }}
                className="flex gap-2"
              >
                <Input value={newBroll} onChange={(e) => setNewBroll(e.target.value)} placeholder="Add a shot — e.g. close-up of the code editor" />
                <button className="btn-ghost shrink-0" type="submit">
                  <Plus size={14} /> Add
                </button>
              </form>
            </Field>
            <div className="grid md:grid-cols-2 gap-6">
              <Section title="Voice-over notes" text={prod.voiceover}>
                <Textarea ruled value={prod.voiceover} onChange={setProd('voiceover')} minRows={4} />
              </Section>
              <Section title="Screen recording requirements" text={prod.screen}>
                <Textarea ruled value={prod.screen} onChange={setProd('screen')} minRows={4} />
              </Section>
              <Section title="Editing notes" text={prod.editing}>
                <Textarea ruled value={prod.editing} onChange={setProd('editing')} minRows={4} placeholder="Cuts, captions, music, transitions…" />
              </Section>
              <Section title="Thumbnail / cover notes" text={prod.cover}>
                <Textarea ruled value={prod.cover} onChange={setProd('cover')} minRows={4} />
              </Section>
            </div>
          </>
        )}

        {activeTab === 'publishing' && (
          <>
            <Section title="Instagram caption" text={draft.caption} hint={`${(draft.caption || '').length} / 2200 characters`}>
              <Textarea ruled value={draft.caption} onChange={(e) => patch({ caption: e.target.value })} minRows={6} />
            </Section>
            <Section title="Hashtags" text={draft.hashtags}>
              <Textarea value={draft.hashtags} onChange={(e) => patch({ hashtags: e.target.value })} minRows={2} placeholder="#webdeveloper #reactjs #smallbusiness" />
            </Section>
            <CopyButton text={[draft.caption, draft.hashtags].filter(Boolean).join('\n\n')} label="Copy caption + hashtags together" className="!text-sm" />
            <div className="grid md:grid-cols-2 gap-6">
              <Section title="SEO keywords" text={draft.seo_keywords}>
                <Input value={draft.seo_keywords || ''} onChange={(e) => patch({ seo_keywords: e.target.value })} placeholder="website for bakery, web developer chennai" />
              </Section>
              <Section title="Cover title" text={draft.cover_title}>
                <Input value={draft.cover_title || ''} onChange={(e) => patch({ cover_title: e.target.value })} />
              </Section>
              <Field label="Scheduled date">
                <Input type="date" value={draft.planned_date || ''} onChange={(e) => patch({ planned_date: e.target.value || null })} />
              </Field>
              {isPublished && (
                <Field label="Published on">
                  <Input type="date" value={draft.published_at || ''} onChange={(e) => patch({ published_at: e.target.value || null })} />
                </Field>
              )}
              <Section title="Published URL" text={draft.published_url} copy={!!draft.published_url}>
                <div className="flex gap-2">
                  <Input type="url" value={draft.published_url || ''} onChange={(e) => patch({ published_url: e.target.value })} placeholder="https://www.instagram.com/reel/…" />
                  {draft.published_url && (
                    <a href={draft.published_url} target="_blank" rel="noreferrer" className="btn-ghost shrink-0" aria-label="Open post">
                      <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              </Section>
            </div>
          </>
        )}

        {activeTab === 'performance' && <Performance item={item} metrics={metricsByContent[item.id]} saveMetrics={saveMetrics} />}
      </div>
    </div>
  )
}

export function Performance({ item, metrics, saveMetrics }) {
  const [vals, setVals] = useState(() => Object.fromEntries(METRIC_FIELDS.map((f) => [f.key, metrics?.[f.key] ?? ''])))
  const [saved, setSaved] = useState(true)
  const timer = useRef(null)
  const change = (k, v) => {
    const next = { ...vals, [k]: v }
    setVals(next)
    setSaved(false)
    clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      await saveMetrics(item.id, next)
      setSaved(true)
    }, 700)
  }
  return (
    <div>
      <p className="hand text-xl">type in the numbers from Instagram Insights</p>
      <p className="text-xs text-ink/50 mb-5">Entered manually. Nothing here is fetched or estimated — {metrics ? 'last saved values shown.' : 'no numbers saved yet.'} {saved ? '' : 'Saving…'}</p>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {METRIC_FIELDS.map((f) => (
          <Field key={f.key} label={f.label}>
            <Input type="number" min="0" inputMode="numeric" value={vals[f.key]} onChange={(e) => change(f.key, e.target.value)} placeholder="0" />
          </Field>
        ))}
      </div>
    </div>
  )
}
