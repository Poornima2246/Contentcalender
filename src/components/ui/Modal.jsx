import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import Tape from './Tape'

export default function Modal({ open, onClose, title, subtitle, children, footer, width = 'max-w-xl' }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <motion.div
            className="absolute inset-0 bg-plum/30 backdrop-blur-[1px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`card relative w-full ${width} max-h-[92vh] flex flex-col bg-paper rounded-b-none sm:rounded-b-paper`}
            initial={{ opacity: 0, y: 24, rotate: -0.4 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          >
            <Tape className="left-8" />
            <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-3">
              <div>
                <h2 className="font-display text-xl text-plum">{title}</h2>
                {subtitle && <p className="hand text-lg leading-none mt-0.5">{subtitle}</p>}
              </div>
              <button onClick={onClose} aria-label="Close" className="p-1 rounded text-plum-soft hover:bg-plum/10">
                <X size={18} />
              </button>
            </div>
            <div className="px-5 pb-4 overflow-y-auto flex-1">{children}</div>
            {footer && <div className="px-5 py-3 border-t border-dashed border-plum/20 flex items-center justify-end gap-2 bg-white/60">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
