import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react'

const ToastCtx = createContext(null)
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])

  const push = useCallback((kind, text) => {
    const id = Math.random().toString(36).slice(2)
    setItems((l) => [...l, { id, kind, text }])
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), kind === 'error' ? 6000 : 3200)
  }, [])

  const api = useMemo(
    () => ({
      success: (t) => push('success', t),
      error: (t) => push('error', t),
      info: (t) => push('info', t),
    }),
    [push],
  )

  const icon = { success: CheckCircle2, error: AlertTriangle, info: Info }
  const tone = {
    success: 'border-emerald-300 text-emerald-900',
    error: 'border-red-300 text-red-800',
    info: 'border-plum/30 text-plum',
  }

  return (
    <ToastCtx.Provider value={api}>
      {children}
      <div className="fixed bottom-20 md:bottom-6 right-4 z-[100] flex flex-col gap-2 w-[min(92vw,340px)]" role="status" aria-live="polite">
        <AnimatePresence>
          {items.map((t) => {
            const Icon = icon[t.kind]
            return (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 30 }}
                className={`card flex items-start gap-2.5 px-3.5 py-3 text-sm ${tone[t.kind]}`}
              >
                <Icon size={16} className="mt-0.5 shrink-0" />
                <span className="flex-1">{t.text}</span>
                <button onClick={() => setItems((l) => l.filter((x) => x.id !== t.id))} aria-label="Dismiss" className="opacity-50 hover:opacity-100">
                  <X size={14} />
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  )
}
