import { useState } from 'react'
import { useAuth } from '../data/AuthContext'
import { Field, Input } from '../components/ui/Field'
import Tape from '../components/ui/Tape'
import { Sparkle, Squiggle } from '../components/ui/Doodles'

export default function Login() {
  const { signIn, signUp, resetPassword } = useAuth()
  const [mode, setMode] = useState('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    const res = mode === 'in' ? await signIn(email, password) : await signUp(email, password)
    setBusy(false)
    if (res.error) return setMsg({ bad: true, text: res.error.message })
    if (mode === 'up' && !res.data.session) setMsg({ text: 'Check your email to confirm your account, then sign in.' })
  }

  const reset = async () => {
    if (!email) return setMsg({ bad: true, text: 'Enter your email first.' })
    const { error } = await resetPassword(email)
    setMsg(error ? { bad: true, text: error.message } : { text: 'Password reset link sent.' })
  }

  return (
    <div className="min-h-full dotted grid place-items-center p-4">
      <form onSubmit={submit} className="card w-full max-w-sm p-7 relative">
        <Tape className="left-1/2 -translate-x-1/2" tone="butter" />
        <div className="text-center mb-6">
          <p className="hand text-xl flex items-center justify-center gap-1">
            <Sparkle size={12} /> welcome back <Sparkle size={12} />
          </p>
          <h1 className="font-display text-3xl text-plum">CodeWithPoorni</h1>
          <Squiggle className="w-20 mx-auto mt-1 opacity-60" />
          <p className="text-sm text-ink/60 mt-2">Your private content journal</p>
        </div>
        <div className="space-y-4">
          <Field label="Email">
            <Input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Password">
            <Input type="password" required minLength={6} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {msg && <p className={`text-sm ${msg.bad ? 'text-red-700' : 'text-emerald-800'}`}>{msg.text}</p>}
          <button className="btn-primary w-full" disabled={busy}>
            {busy ? 'One moment…' : mode === 'in' ? 'Open my journal' : 'Create account'}
          </button>
          <div className="flex justify-between text-xs text-plum-soft">
            <button type="button" onClick={() => setMode(mode === 'in' ? 'up' : 'in')} className="font-semibold hover:text-plum">
              {mode === 'in' ? 'Create an account' : 'I already have an account'}
            </button>
            {mode === 'in' && (
              <button type="button" onClick={reset} className="hover:text-plum">
                Forgot password?
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  )
}
