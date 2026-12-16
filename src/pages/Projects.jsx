import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Check, FolderKanban, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import { useStore } from '../data/StoreContext'
import { useConfirm } from '../components/ui/Confirm'
import { useToast } from '../components/ui/Toast'
import Modal from '../components/ui/Modal'
import { EmptyState, PageHeader, Pill, Progress, StagePill } from '../components/ui/Bits'
import { Field, Input, Select, Textarea } from '../components/ui/Field'
import Tape from '../components/ui/Tape'
import { PROJECT_STATUSES, PROJECT_TYPES } from '../lib/constants'
import { ANGLES, angleInfo, suggestForProject } from '../lib/suggestions'

const blank = { name: '', category: '', type: 'Business website', description: '', requirements: '', features: '', problems: '', progress: 0, status: 'Planning' }
const STATUS_COLOR = { Planning: 'butter', 'In progress': 'lavender', Review: 'sky', Launched: 'sage', 'On hold': 'peach' }

function ProjectForm({ open, onClose, project }) {
  const { create, update } = useStore()
  const toast = useToast()
  const [f, setF] = useState(blank)
  useEffect(() => {
    if (open) setF(project ? { ...blank, ...Object.fromEntries(Object.entries(project).map(([k, v]) => [k, v ?? ''])) } : blank)
  }, [open, project])
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))

  const save = async (e) => {
    e.preventDefault()
    if (!f.name.trim()) return toast.error('Project name is required')
    const payload = {
      name: f.name.trim(),
      category: f.category,
      type: f.type,
      description: f.description,
      requirements: f.requirements,
      features: f.features,
      problems: f.problems,
      progress: Math.max(0, Math.min(100, Number(f.progress) || 0)),
      status: f.status,
    }
    if (project) await update('projects', project.id, payload)
    else await create('projects', payload)
    toast.success(project ? 'Project updated' : 'Project added')
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={project ? 'Edit project' : 'New client project'}
      subtitle="keep client details non-confidential ✿"
      width="max-w-2xl"
      footer={
        <>
          <button className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" form="project-form" type="submit">
            {project ? 'Save' : 'Add project'}
          </button>
        </>
      }
    >
      <form id="project-form" onSubmit={save} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Project name">
            <Input autoFocus value={f.name} onChange={set('name')} placeholder="e.g. Bakery ordering website" />
          </Field>
          <Field label="Client / business category">
            <Input value={f.category} onChange={set('category')} placeholder="e.g. bakery, clinic, boutique" />
          </Field>
          <Field label="Project type">
            <Select value={f.type} onChange={set('type')}>
              {PROJECT_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
          </Field>
          <Field label="Project status">
            <Select value={f.status} onChange={set('status')}>
              {PROJECT_STATUSES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Description">
          <Textarea value={f.description} onChange={set('description')} minRows={2} />
        </Field>
        <Field label="Client requirements" hint="One per line works best — suggestions quote the first one.">
          <Textarea value={f.requirements} onChange={set('requirements')} minRows={3} />
        </Field>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Features being developed">
            <Textarea value={f.features} onChange={set('features')} minRows={3} />
          </Field>
          <Field label="Problems solved">
            <Textarea value={f.problems} onChange={set('problems')} minRows={3} />
          </Field>
        </div>
        <Field label={`Current progress — ${f.progress}%`}>
          <input type="range" min="0" max="100" step="5" value={f.progress} onChange={set('progress')} className="w-full accent-plum" />
        </Field>
      </form>
    </Modal>
  )
}

function Detail({ project, onBack, onEdit }) {
  const { items, pillars, topics, addContent, remove, update } = useStore()
  const confirm = useConfirm()
  const toast = useToast()
  const [picked, setPicked] = useState({})
  const [angle, setAngle] = useState('')

  const linked = items.filter((i) => i.project_id === project.id)
  const added = new Set(linked.map((i) => i.angle).filter(Boolean))
  const suggestions = useMemo(() => suggestForProject(project), [project])
  const shown = suggestions.filter((s) => !angle || s.angle === angle)
  const chosen = suggestions.filter((s) => picked[s.sid] && !added.has(s.sid))

  const addSelected = async () => {
    for (const s of chosen) {
      const info = angleInfo(s.angle)
      const pillar = pillars.find((p) => p.name === info.pillar) || pillars[0]
      const topic = topics.find((t) => t.pillar_id === pillar?.id && t.name === info.topic)
      await addContent({
        title: s.title,
        hook: s.hook,
        description: s.description,
        format: s.format,
        objective: info.objective,
        pillar_id: pillar?.id || null,
        topic_id: topic?.id || null,
        source: 'Client work',
        project_id: project.id,
        angle: s.sid,
        stage: 'idea',
      })
    }
    toast.success(`${chosen.length} idea${chosen.length > 1 ? 's' : ''} added to your idea bank`)
    setPicked({})
  }

  const del = async () => {
    const ok = await confirm({
      title: 'Delete this project?',
      message: `${linked.length ? `${linked.length} linked content piece${linked.length > 1 ? 's' : ''} will be kept, but unlinked from the project.` : 'No content is linked to it.'} The project record itself is removed permanently.`,
      confirmLabel: 'Delete project',
      danger: true,
    })
    if (ok) {
      for (const i of linked) await update('content_items', i.id, { project_id: null }) // keep the content
      await remove('projects', project.id)
      onBack()
    }
  }

  return (
    <div>
      <button onClick={onBack} className="inline-flex items-center gap-1 text-sm font-semibold text-plum-soft hover:text-plum mb-3">
        <ArrowLeft size={15} /> All projects
      </button>
      <div className="card p-6 relative mb-6">
        <Tape className="left-8" />
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap gap-1.5 mb-2">
              <Pill color={STATUS_COLOR[project.status]}>{project.status}</Pill>
              <Pill color="sky">{project.type}</Pill>
              {project.category && <Pill color="blush">{project.category}</Pill>}
            </div>
            <h1 className="font-display text-3xl text-plum">{project.name}</h1>
            {project.description && <p className="text-ink/70 mt-2 max-w-2xl">{project.description}</p>}
          </div>
          <div className="flex gap-2">
            <button className="btn-ghost" onClick={onEdit}>
              <Pencil size={14} /> Edit
            </button>
            <button className="btn-quiet hover:!text-red-700" onClick={del} aria-label="Delete project">
              <Trash2 size={14} />
            </button>
          </div>
        </div>
        <div className="mt-4 max-w-sm">
          <div className="flex justify-between text-xs text-ink/60 mb-1">
            <span>Progress</span>
            <span className="font-semibold text-plum">{project.progress || 0}%</span>
          </div>
          <Progress value={project.progress} />
        </div>
        <div className="grid md:grid-cols-3 gap-5 mt-5 text-sm">
          {[
            ['Client requirements', project.requirements],
            ['Features being developed', project.features],
            ['Problems solved', project.problems],
          ].map(([l, v]) => (
            <div key={l}>
              <p className="label">{l}</p>
              <p className="whitespace-pre-line text-ink/75">{v || <span className="text-ink/35">—</span>}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
        <section className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <h2 className="font-display text-lg text-plum flex items-center gap-2">
              <Sparkles size={16} /> Content opportunities
            </h2>
            <Select value={angle} onChange={(e) => setAngle(e.target.value)} className="!w-auto text-xs" aria-label="Filter by angle">
              <option value="">All angles</option>
              {ANGLES.map((a) => (
                <option key={a.key} value={a.key}>
                  {a.label}
                </option>
              ))}
            </Select>
          </div>
          <p className="text-xs text-ink/55 mb-4">
            Starter angles built from this project’s details using templates — nothing is saved or published until you pick it. Edit freely once it’s in your idea bank.
          </p>
          <ul className="space-y-2.5">
            {shown.map((s) => {
              const isAdded = added.has(s.sid)
              return (
                <li key={s.sid}>
                  <label className={`flex gap-3 p-3 rounded-paper border transition cursor-pointer ${isAdded ? 'border-plum/10 bg-sticker-sage/30 cursor-default' : picked[s.sid] ? 'border-plum bg-sticker-lavender/40' : 'border-plum/15 hover:border-plum/35 bg-white'}`}>
                    <input type="checkbox" disabled={isAdded} checked={isAdded || !!picked[s.sid]} onChange={() => setPicked((p) => ({ ...p, [s.sid]: !p[s.sid] }))} className="mt-1 w-4 h-4 accent-plum" />
                    <span className="flex-1 min-w-0">
                      <span className="flex flex-wrap items-center gap-1.5 mb-1">
                        <Pill color="butter">{angleInfo(s.angle).label}</Pill>
                        <Pill color="sky">{s.format}</Pill>
                        {isAdded && (
                          <Pill color="sage">
                            <Check size={10} /> In idea bank
                          </Pill>
                        )}
                      </span>
                      <span className="block text-sm font-semibold text-ink">{s.title}</span>
                      <span className="block text-xs text-ink/60 italic mt-0.5">“{s.hook}”</span>
                      <span className="block text-xs text-ink/55 mt-1">{s.description}</span>
                    </span>
                  </label>
                </li>
              )
            })}
          </ul>
          <div className="sticky bottom-20 md:bottom-4 mt-4 flex justify-end">
            <button className="btn-primary shadow-lift" disabled={!chosen.length} onClick={addSelected}>
              <Plus size={15} /> Add {chosen.length || ''} selected to idea bank
            </button>
          </div>
        </section>

        <aside className="card p-5">
          <h2 className="font-display text-lg text-plum mb-3">Linked content ({linked.length})</h2>
          {linked.length ? (
            <ul className="space-y-2.5">
              {linked.map((i) => (
                <li key={i.id}>
                  <Link to={`/content/${i.id}`} className="block group">
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-plum-soft">{i.code}</span>
                      <StagePill stage={i.stage} />
                    </span>
                    <span className="block text-sm text-ink group-hover:text-plum">{i.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="hand text-lg">nothing linked yet — pick some opportunities ↙</p>
          )}
        </aside>
      </div>
    </div>
  )
}

export default function Projects() {
  const { projects, items } = useStore()
  const [selected, setSelected] = useState(null)
  const [form, setForm] = useState({ open: false, project: null })
  const current = projects.find((p) => p.id === selected)

  return (
    <div>
      {!current ? (
        <>
          <PageHeader
            note="one client project → many stories"
            title="Project content engine"
            actions={
              <button className="btn-primary" onClick={() => setForm({ open: true, project: null })}>
                <Plus size={15} /> New project
              </button>
            }
          />
          {projects.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title="No projects yet"
              hint="add a Weepek client project to mine it for content"
              action={
                <button className="btn-primary" onClick={() => setForm({ open: true, project: null })}>
                  Add your first project
                </button>
              }
            />
          ) : (
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {projects.map((p, idx) => {
                const n = items.filter((i) => i.project_id === p.id).length
                return (
                  <button key={p.id} onClick={() => setSelected(p.id)} className="card card-hover p-5 text-left relative">
                    {idx % 2 === 0 && <Tape className="right-6" tone="butter" />}
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      <Pill color={STATUS_COLOR[p.status]}>{p.status}</Pill>
                      <Pill color="sky">{p.type}</Pill>
                    </div>
                    <h3 className="font-display text-lg text-plum leading-snug">{p.name}</h3>
                    {p.category && <p className="text-xs text-ink/55">{p.category}</p>}
                    <div className="mt-4">
                      <Progress value={p.progress} />
                      <div className="flex justify-between text-[11px] text-ink/55 mt-1.5">
                        <span>{p.progress || 0}% done</span>
                        <span>{n} content idea{n === 1 ? '' : 's'}</span>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </>
      ) : (
        <Detail project={current} onBack={() => setSelected(null)} onEdit={() => setForm({ open: true, project: current })} />
      )}
      <ProjectForm open={form.open} project={form.project} onClose={() => setForm({ open: false, project: null })} />
    </div>
  )
}
