import { useEffect, useRef } from 'react'

export function Field({ label, hint, children, className = '', action }) {
  return (
    <div className={className}>
      {label && (
        <div className="flex items-center justify-between">
          <span className="label">{label}</span>
          {action}
        </div>
      )}
      {children}
      {hint && <p className="text-xs text-ink/50 mt-1">{hint}</p>}
    </div>
  )
}

export const Input = ({ className = '', ...p }) => <input className={`input ${className}`} {...p} />

export const Select = ({ className = '', children, ...p }) => (
  <select className={`input pr-8 ${className}`} {...p}>
    {children}
  </select>
)

/** Auto-growing textarea. `ruled` gives it notebook lines. */
export function Textarea({ className = '', ruled = false, minRows = 3, value, ...p }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.max(el.scrollHeight, minRows * (ruled ? 28 : 22) + 20) + 'px'
  }, [value, minRows, ruled])
  return <textarea ref={ref} rows={minRows} value={value ?? ''} className={`input resize-none ${ruled ? 'ruled' : ''} ${className}`} {...p} />
}
