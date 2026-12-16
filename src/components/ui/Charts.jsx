import { motion } from 'framer-motion'
import { fmtNum } from '../../lib/analytics'

const PLUM = '#480D69'
const SOFT = '#673147'

/** Horizontal bars: rows = [{ label, value, sub?, color? }] */
export function HBars({ rows, empty = 'No data yet', format = fmtNum }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  if (!rows.length) return <p className="hand text-lg">{empty}</p>
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-ink/85">{r.label}</span>
            <span className="font-semibold tabular-nums text-plum">{format(r.value)}</span>
          </div>
          <div className="mt-1 h-2.5 bg-plum/8 rounded-[3px] overflow-hidden" style={{ background: 'rgba(72,13,105,0.07)' }}>
            <motion.div
              className="h-full rounded-[3px]"
              style={{ background: r.color || PLUM }}
              initial={{ width: 0 }}
              animate={{ width: `${(r.value / max) * 100}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            />
          </div>
          {r.sub && <p className="text-[11px] text-ink/50 mt-0.5">{r.sub}</p>}
        </li>
      ))}
    </ul>
  )
}

/** Column chart: data = [{ label, value }] */
export function Columns({ data, height = 150, format = fmtNum, highlightLast = false }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div className="flex items-end gap-2" style={{ height }} role="img" aria-label="Column chart">
      {data.map((d, i) => {
        const h = Math.max(2, (d.value / max) * (height - 44))
        const last = highlightLast && i === data.length - 1
        return (
          <div key={d.label + i} className="flex-1 flex flex-col items-center justify-end gap-1 min-w-0">
            <span className="text-[11px] font-semibold tabular-nums text-plum">{d.value ? format(d.value) : ''}</span>
            <motion.div
              className="w-full rounded-t-[3px]"
              style={{ background: last ? SOFT : PLUM, opacity: d.value ? 1 : 0.15 }}
              initial={{ height: 0 }}
              animate={{ height: h }}
              transition={{ duration: 0.55, delay: i * 0.04, ease: 'easeOut' }}
            />
            <span className="text-[10px] text-ink/55 truncate w-full text-center">{d.label}</span>
          </div>
        )
      })}
    </div>
  )
}

/** Small line chart: data = [{ label, value }] */
export function Line({ data, height = 140, format = fmtNum }) {
  const W = 320
  const H = height
  const pad = { l: 8, r: 8, t: 14, b: 22 }
  const max = Math.max(1, ...data.map((d) => d.value))
  const step = data.length > 1 ? (W - pad.l - pad.r) / (data.length - 1) : 0
  const pts = data.map((d, i) => [pad.l + i * step, pad.t + (1 - d.value / max) * (H - pad.t - pad.b)])
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Line chart">
      {[0.25, 0.5, 0.75, 1].map((g) => (
        <line key={g} x1={pad.l} x2={W - pad.r} y1={pad.t + (1 - g) * (H - pad.t - pad.b)} y2={pad.t + (1 - g) * (H - pad.t - pad.b)} stroke="rgba(72,13,105,0.1)" strokeDasharray="3 4" />
      ))}
      <motion.path d={path} fill="none" stroke={PLUM} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8 }} />
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={p[0]} cy={p[1]} r="3.5" fill="#FEFBEA" stroke={PLUM} strokeWidth="2" />
          <text x={p[0]} y={H - 6} textAnchor="middle" fontSize="9" fill="rgba(43,42,46,.55)">
            {data[i].label}
          </text>
          {data[i].value > 0 && (
            <text x={p[0]} y={p[1] - 8} textAnchor="middle" fontSize="9.5" fontWeight="600" fill={PLUM}>
              {format(data[i].value)}
            </text>
          )}
        </g>
      ))}
    </svg>
  )
}

/** Circular progress */
export function Ring({ value, size = 84, label }) {
  const r = (size - 10) / 2
  const c = 2 * Math.PI * r
  const v = Math.max(0, Math.min(100, value || 0))
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${Math.round(v)} percent`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(72,13,105,0.1)" strokeWidth="7" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={PLUM} strokeWidth="7" strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c - (c * v) / 100 }} transition={{ duration: 0.8, ease: 'easeOut' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-xl text-plum leading-none">{Math.round(v)}%</span>
        {label && <span className="text-[9px] uppercase tracking-wider text-ink/50 mt-0.5">{label}</span>}
      </div>
    </div>
  )
}
