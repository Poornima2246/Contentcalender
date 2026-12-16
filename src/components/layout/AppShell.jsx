import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  BarChart3,
  BookHeart,
  CalendarDays,
  Camera,
  FolderKanban,
  Kanban,
  Layers,
  Lightbulb,
  LogOut,
  Menu,
  Plus,
  Settings,
  Sparkles,
  X,
} from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import IdeaForm from '../ideas/IdeaForm'
import { useAuth } from '../../data/AuthContext'
import { useStore } from '../../data/StoreContext'
import { isLocalMode } from '../../data/repo'
import { Spinner, ErrorState } from '../ui/Bits'
import { fmtLong } from '../../lib/dates'
import { Sparkle } from '../ui/Doodles'

const NAV = [
  { to: '/', label: "Today's page", icon: BookHeart, end: true },
  { to: '/ideas', label: 'Idea bank', icon: Lightbulb },
  { to: '/pipeline', label: 'Pipeline', icon: Kanban },
  { to: '/planner', label: 'Planner', icon: CalendarDays },
  { to: '/projects', label: 'Project engine', icon: FolderKanban },
  { to: '/broll', label: 'Daily b-roll', icon: Camera },
  { to: '/published', label: 'Published', icon: BarChart3 },
  { to: '/intelligence', label: 'Intelligence', icon: Sparkles },
  { to: '/pillars', label: 'Pillars', icon: Layers },
  { to: '/settings', label: 'Settings', icon: Settings },
]
const MOBILE_NAV = [NAV[0], NAV[1], NAV[2], NAV[3]]

const QuickAddCtx = createContext(null)
export const useQuickAdd = () => useContext(QuickAddCtx)

function Brand({ settings }) {
  return (
    <div className="px-5 pt-6 pb-5">
      <div className="flex items-center gap-2">
        <span className="w-8 h-8 rounded-[6px] bg-plum text-paper grid place-items-center font-mono text-sm shadow-[2px_2px_0_rgba(103,49,71,.35)]">{'</>'}</span>
        <div className="leading-tight">
          <p className="font-display text-[17px] text-plum">{settings.brand_name}</p>
          <p className="hand text-[17px] leading-none">content journal</p>
        </div>
      </div>
    </div>
  )
}

function NavList({ onNavigate }) {
  return (
    <nav className="px-3 space-y-0.5" aria-label="Main">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2 rounded-paper text-sm font-medium transition ${
              isActive ? 'bg-plum text-paper shadow-[2px_2px_0_rgba(103,49,71,.3)]' : 'text-ink/75 hover:bg-plum/8 hover:text-plum'
            }`
          }
        >
          <Icon size={16} strokeWidth={1.8} />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}

export default function AppShell() {
  const { settings, status, error, reload } = useStore()
  const { signOut, user, localMode } = useAuth()
  const [drawer, setDrawer] = useState(false)
  const [form, setForm] = useState({ open: false, item: null, defaults: null, onSaved: null })
  const loc = useLocation()

  const open = useCallback((opts = {}) => setForm({ open: true, item: opts.item || null, defaults: opts.defaults || null, onSaved: opts.onSaved || null }), [])
  const close = () => setForm((f) => ({ ...f, open: false }))

  useEffect(() => setDrawer(false), [loc.pathname])

  // "n" opens a new idea from anywhere (when not typing)
  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target.tagName || '').toLowerCase()
      if (e.key === 'n' && !e.metaKey && !e.ctrlKey && !['input', 'textarea', 'select'].includes(tag) && !e.target.isContentEditable) {
        e.preventDefault()
        open()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <QuickAddCtx.Provider value={open}>
      <div className="min-h-full flex">
        {/* desktop sidebar */}
        <aside className="hidden md:flex w-64 shrink-0 flex-col stitch bg-paper sticky top-0 h-screen">
          <Brand settings={settings} />
          <div className="px-4 pb-4">
            <button className="btn-primary w-full" onClick={() => open()}>
              <Plus size={16} /> New idea <kbd className="ml-1 text-[10px] opacity-70 border border-paper/30 rounded px-1">N</kbd>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <NavList />
          </div>
          <div className="p-4 border-t border-dashed border-plum/20 text-xs text-ink/60">
            <p className="hand text-lg leading-none text-plum-soft">{settings.tagline}</p>
            <p className="mt-1">{settings.primary_handle}</p>
            {localMode ? (
              <p className="mt-2 text-[11px] bg-sticker-butter/70 rounded px-2 py-1">Local mode · saved in this browser</p>
            ) : (
              <button onClick={signOut} className="mt-2 flex items-center gap-1.5 text-plum-soft hover:text-plum font-semibold">
                <LogOut size={12} /> Sign out <span className="font-normal text-ink/45 truncate">{user?.email}</span>
              </button>
            )}
          </div>
        </aside>

        <div className="flex-1 min-w-0 flex flex-col">
          {/* mobile top bar */}
          <div className="md:hidden sticky top-0 z-30 bg-paper/95 backdrop-blur border-b border-dashed border-plum/25 px-4 py-2.5 flex items-center justify-between">
            <button onClick={() => setDrawer(true)} aria-label="Open menu" className="p-1.5 -ml-1.5 text-plum">
              <Menu size={20} />
            </button>
            <p className="font-display text-plum">{settings.brand_name}</p>
            <button onClick={() => open()} aria-label="New idea" className="p-1.5 -mr-1.5 text-plum">
              <Plus size={20} />
            </button>
          </div>

          <main className="flex-1 dotted">
            <div className="max-w-[1180px] mx-auto px-4 md:px-8 py-6 md:py-9 pb-28 md:pb-12">
              <p className="hand text-lg md:text-xl text-plum-soft/80 mb-3 flex items-center gap-1.5">
                <Sparkle size={13} /> {fmtLong()}
              </p>
              {status === 'loading' && <Spinner label="opening your journal…" />}
              {status === 'error' && <ErrorState message={error} onRetry={reload} />}
              {status === 'ready' && (
                <motion.div key={loc.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
                  <Outlet />
                </motion.div>
              )}
            </div>
          </main>
        </div>

        {/* mobile bottom tabs */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-paper border-t border-dashed border-plum/30 grid grid-cols-5" aria-label="Quick navigation">
          {MOBILE_NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[10px] font-semibold ${isActive ? 'text-plum' : 'text-ink/50'}`}>
              <Icon size={19} strokeWidth={1.8} />
              {label.replace("Today's page", 'Today').replace('Idea bank', 'Ideas')}
            </NavLink>
          ))}
          <button onClick={() => setDrawer(true)} className="flex flex-col items-center gap-0.5 py-2 text-[10px] font-semibold text-ink/50">
            <Menu size={19} strokeWidth={1.8} />
            More
          </button>
        </nav>

        {/* mobile drawer */}
        <AnimatePresence>
          {drawer && (
            <div className="md:hidden fixed inset-0 z-50">
              <motion.div className="absolute inset-0 bg-plum/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
              <motion.div className="absolute left-0 top-0 bottom-0 w-72 bg-paper stitch overflow-y-auto" initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }} transition={{ type: 'tween', duration: 0.22 }}>
                <button onClick={() => setDrawer(false)} aria-label="Close menu" className="absolute right-3 top-4 p-1 text-plum-soft">
                  <X size={18} />
                </button>
                <Brand settings={settings} />
                <NavList onNavigate={() => setDrawer(false)} />
                <div className="p-4 mt-4 text-xs text-ink/60">
                  {localMode ? (
                    <p className="bg-sticker-butter/70 rounded px-2 py-1">Local mode · saved in this browser</p>
                  ) : (
                    <button onClick={signOut} className="flex items-center gap-1.5 text-plum-soft font-semibold">
                      <LogOut size={12} /> Sign out
                    </button>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {status === 'ready' && <IdeaForm open={form.open} onClose={close} item={form.item} defaults={form.defaults} onSaved={form.onSaved} />}
      </div>
    </QuickAddCtx.Provider>
  )
}
