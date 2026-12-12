import { useState } from 'react'
import { Loader2, X } from 'lucide-react'
import { apiUrl } from '../lib/api'

export interface AuthUser {
  id: string
  name: string
  email: string
}

interface AuthModalProps {
  onClose: () => void
  onAuthenticated: (user: AuthUser, token: string) => void
}

export function AuthModal({ onClose, onAuthenticated }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const endpoint = mode === 'signup' ? '/api/auth/signup' : '/api/auth/login'
      const body = mode === 'signup' ? { name, email, password } : { email, password }
      const response = await fetch(apiUrl(endpoint), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.detail || 'Unable to authenticate')
      onAuthenticated(data.user, data.token)
      onClose()
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to authenticate')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#07111F]/70 px-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-[24px] border border-[#14B8A6]/25 bg-[#121A2D] p-6 text-[#F8FAFC] shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono-num text-[12px] uppercase tracking-wider text-[#14B8A6]">BoloReader AI</p>
            <h2 className="mt-2 font-display text-[28px] font-semibold">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="mt-2 text-[14px] text-[#94A3B8]">
              Save your library and keep your documents private.
            </p>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-full p-2 text-[#94A3B8] hover:bg-[#18233A] hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === 'signup' && (
            <label className="block text-[13px] font-medium text-[#CBD5E1]">
              Name
              <input required value={name} onChange={(event) => setName(event.target.value)} className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#18233A] px-3.5 py-3 text-[14px] text-white outline-none focus:border-[#14B8A6]" />
            </label>
          )}
          <label className="block text-[13px] font-medium text-[#CBD5E1]">
            Email
            <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#18233A] px-3.5 py-3 text-[14px] text-white outline-none focus:border-[#14B8A6]" />
          </label>
          <label className="block text-[13px] font-medium text-[#CBD5E1]">
            Password
            <input required minLength={8} type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#18233A] px-3.5 py-3 text-[14px] text-white outline-none focus:border-[#14B8A6]" />
          </label>
          {error && <p className="rounded-xl border border-[#FB7185]/30 bg-[#3B1F2A] p-3 text-[13px] text-[#FDA4AF]">{error}</p>}
          <button disabled={loading} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#14B8A6] text-[14px] font-semibold text-[#07111F] transition hover:bg-[#5EEAD4] disabled:opacity-60">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <button type="button" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(null) }} className="mt-5 w-full text-center text-[13px] text-[#94A3B8] hover:text-[#5EEAD4]">
          {mode === 'login' ? 'New to BoloReader? Create an account' : 'Already have an account? Sign in'}
        </button>
      </div>
    </div>
  )
}
