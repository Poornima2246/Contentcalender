import { Link } from 'react-router-dom'
import { PillarPill, StagePill } from '../ui/Bits'
import { useStore } from '../../data/StoreContext'
import { fmtDay } from '../../lib/dates'

/** Compact one-line content reference used in lists across the app. */
export default function ItemLine({ item, showStage = true, showDate = true, right }) {
  const { pillars } = useStore()
  const pillar = pillars.find((p) => p.id === item.pillar_id)
  const date = item.stage === 'published' ? item.published_at : item.planned_date
  return (
    <Link to={`/content/${item.id}`} className="group flex items-center gap-3 py-2.5 px-1 -mx-1 rounded hover:bg-plum/5 transition">
      <span className="font-mono text-[11px] text-plum-soft/80 w-12 shrink-0">{item.code}</span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-medium text-ink truncate group-hover:text-plum">{item.title}</span>
        <span className="flex items-center gap-1.5 mt-1 flex-wrap">
          <PillarPill pillar={pillar} />
          <span className="text-[11px] text-ink/50">{item.format}</span>
        </span>
      </span>
      {right}
      {showStage && <StagePill stage={item.stage} />}
      {showDate && date && <span className="text-xs text-ink/55 w-14 text-right shrink-0">{fmtDay(date)}</span>}
    </Link>
  )
}
