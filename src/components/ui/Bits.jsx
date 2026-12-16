import { useState } from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle, Check, Copy, Loader2, RefreshCw } from 'lucide-react'
import { STICKER_BY_KEY, PRIORITY_BY_KEY, STAGE_BY_KEY } from '../../lib/constants'
import { Squiggle } from './Doodles'

/** Sticker-style pill. `color` is a sticker key (lavender, blush …). */
export function Pill({ children, color = 'lavender', className = '', title }) {
  const c = STICKER_BY_KEY[color] || STICKER_BY_KEY.lavender
  return (
    <span
      title={title}
      style={{ background: c.bg, color: c.fg }}
      className={`inline-flex items-center gap-1 rounded-[4px] px-2 py-[3px] text-[11px] font-semibold leading-none whitespace-nowrap ${className}`}
    >
      {children}
    </span>
  )
}

export const PillarPill = ({ pillar, className }) =>
  pillar ? (
    <Pill color={pillar.color} className={className}>
      {pillar.name}
    </Pill>
  ) : null

const PRIORITY_COLOR = { high: 'blush', medium: 'butter', low: 'sage' }
export const PriorityPill = ({ priority }) => {
  const p = PRIORITY_BY_KEY[priority]
  if (!p) return null
  return (
    <Pill color={PRIORITY_COLOR[priority]}>
      <span className="inline-block w-1.5 h-1.5 rounded-full bg-current" />
      {p.label}
    </Pill>
  )
}

export const StagePill = ({ stage }) => (
  <Pill color={stage === 'published' ? 'sage' : stage === 'scheduled' ? 'sky' : 'lavender'}>{STAGE_BY_KEY[stage]?.short || stage}</Pill>
)

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-plum-soft" role="status">
      <Loader2 className="animate-spin" size={18} />
      <span className="hand text-xl">{label}</span>
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="card max-w-md mx-auto my-16 p-6 text-center">
      <AlertTriangle className="mx-auto text-red-600 mb-2" />
      <h3 className="font-display text-lg text-plum">Something went wrong</h3>
      <p className="text-sm text-ink/70 mt-1">{message}</p>
      {onRetry && (
        <button className="btn-primary mt-4" onClick={onRetry}>
          <RefreshCw size={14} /> Try again
        </button>
      )}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, hint, action }) {
  return (
    <div className="text-center py-12 px-6 border border-dashed border-plum/25 rounded-paper bg-white/50">
      {Icon && <Icon className="mx-auto text-plum-soft/60 mb-2" size={26} strokeWidth={1.5} />}
      <h3 className="font-display text-lg text-plum">{title}</h3>
      {hint && <p className="hand text-xl mt-0.5">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function PageHeader({ title, note, actions, children }) {
  return (
    <header className="mb-6 md:mb-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          {note && <p className="hand text-xl md:text-2xl leading-none mb-1">{note}</p>}
          <h1 className="page-title">{title}</h1>
          <Squiggle className="w-24 mt-1.5 opacity-60" />
        </div>
        {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
      </div>
      {children}
    </header>
  )
}

export function CopyButton({ text, label = 'Copy', className = '' }) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text || '')
    } catch {
      const t = document.createElement('textarea')
      t.value = text || ''
      document.body.appendChild(t)
      t.select()
      document.execCommand('copy')
      t.remove()
    }
    setDone(true)
    setTimeout(() => setDone(false), 1400)
  }
  return (
    <button type="button" onClick={copy} className={`inline-flex items-center gap-1 text-xs font-semibold text-plum-soft hover:text-plum ${className}`}>
      {done ? <Check size={13} /> : <Copy size={13} />}
      {done ? 'Copied' : label}
    </button>
  )
}

export function Progress({ value, className = '' }) {
  const v = Math.max(0, Math.min(100, value || 0))
  return (
    <div className={`h-2 rounded-full bg-plum/10 overflow-hidden ${className}`} role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}>
      <motion.div className="h-full bg-plum rounded-full" initial={{ width: 0 }} animate={{ width: `${v}%` }} transition={{ duration: 0.6, ease: 'easeOut' }} />
    </div>
  )
}

export function Stat({ label, value, hint, accent }) {
  return (
    <div className="card card-hover p-4">
      <p className="label !mb-1">{label}</p>
      <p className={`font-display text-3xl leading-none ${accent ? 'text-plum' : 'text-ink'}`}>{value}</p>
      {hint && <p className="text-xs text-ink/55 mt-1.5">{hint}</p>}
    </div>
  )
}
