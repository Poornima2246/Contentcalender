import { createContext, useCallback, useContext, useRef, useState } from 'react'
import Modal from './Modal'

const Ctx = createContext(null)
export const useConfirm = () => useContext(Ctx)

export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null)
  const resolver = useRef(null)

  const confirm = useCallback(
    (opts) =>
      new Promise((resolve) => {
        resolver.current = resolve
        setState({ title: 'Are you sure?', confirmLabel: 'Confirm', danger: false, ...opts })
      }),
    [],
  )
  const close = (v) => {
    resolver.current?.(v)
    setState(null)
  }

  return (
    <Ctx.Provider value={confirm}>
      {children}
      <Modal
        open={!!state}
        onClose={() => close(false)}
        title={state?.title}
        width="max-w-md"
        footer={
          <>
            <button className="btn-ghost" onClick={() => close(false)}>
              Cancel
            </button>
            <button className={state?.danger ? 'btn-danger' : 'btn-primary'} onClick={() => close(true)}>
              {state?.confirmLabel}
            </button>
          </>
        }
      >
        <p className="text-sm text-ink/80 leading-relaxed">{state?.message}</p>
      </Modal>
    </Ctx.Provider>
  )
}
