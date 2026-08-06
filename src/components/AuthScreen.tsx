import { useState, type FormEvent } from 'react'
import { useAuthActions } from '@convex-dev/auth/react'
import { Link } from 'react-router-dom'

type Mode = 'signin' | 'signup' | 'forgot'

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-5 h-5">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" strokeLinecap="round" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" strokeLinecap="round" />
      <line x1="1" y1="1" x2="23" y2="23" strokeLinecap="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-5 h-5">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

const inputCls =
  'w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3.5 text-sm text-surface placeholder:text-surface/40 focus:outline-none focus:border-accent/70 focus:bg-white/15 transition-colors'

function EmailInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input
      type="email"
      placeholder="Email address"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      autoComplete="email"
      className={inputCls}
    />
  )
}

function PasswordInput({
  value,
  onChange,
  autoComplete = 'current-password',
}: {
  value: string
  onChange: (v: string) => void
  autoComplete?: string
}) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input
        type={show ? 'text' : 'password'}
        placeholder="Password"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        className={`${inputCls} pr-12`}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-surface/40 hover:text-surface/60 transition-colors"
        tabIndex={-1}
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        <EyeIcon open={show} />
      </button>
    </div>
  )
}

export default function AuthScreen() {
  const { signIn } = useAuthActions()
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [showForgotHint, setShowForgotHint] = useState(false)
  const [loading, setLoading] = useState(false)
  const [resetSent, setResetSent] = useState(false)

  function switchMode(next: Mode) {
    setMode(next)
    setError('')
    setShowForgotHint(false)
    setResetSent(false)
  }

  function validateEmail(e: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
  }

  async function handleEmailAuth(e: FormEvent) {
    e.preventDefault()
    setError('')
    setShowForgotHint(false)
    if (!validateEmail(email)) { setError('Enter a valid email address.'); return }
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return }
    const flow: string = mode === 'signup' ? 'signUp' : 'signIn'
    setLoading(true)
    try {
      await signIn('password', { email, password, flow })
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err)
      const lower = raw.toLowerCase()
      if (mode === 'signin') {
        if (raw === 'InvalidAccountId') {
          setError('No account found with this email. Please create an account.')
        } else if (raw === 'InvalidSecret' || lower.includes('invalid credentials')) {
          setError('Incorrect password. Try again.')
          setShowForgotHint(true)
        } else {
          setError('Something went wrong. Please try again.')
        }
      } else if (mode === 'signup') {
        if (lower.includes('already exists') || lower.includes('duplicate')) {
          setError('An account already exists with this email. Please sign in.')
        } else {
          setError('Something went wrong. Please try again.')
        }
      }
    } finally {
      setLoading(false)
    }
  }

  async function handleReset(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!validateEmail(email)) { setError('Enter a valid email address.'); return }
    setLoading(true)
    try {
      await signIn('password', { email, flow: 'reset' })
      setResetSent(true)
    } catch (err) {
      // Always show the neutral success message — never reveal whether an account exists.
      // This covers both "not enabled" (reset not configured) and "InvalidAccountId" cases.
      const raw = err instanceof Error ? err.message : String(err)
      const lower = raw.toLowerCase()
      if (lower.includes('not enabled') || lower.includes('not configured') || raw === 'InvalidAccountId') {
        setResetSent(true)
      } else {
        setError('Something went wrong. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-full bg-primary">
      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto">
        <div className="flex flex-col items-center px-8 pt-12 pb-4" style={{ minHeight: '100%' }}>

          {mode === 'forgot' ? (
            /* ─── Forgot password view ─── */
            <div className="w-full max-w-xs flex flex-col flex-1">
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="flex items-center gap-1.5 text-surface/60 text-xs mb-8 -ml-0.5 self-start"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="w-4 h-4">
                  <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Back to sign in
              </button>

              <div className="text-center mb-8">
                <div className="w-12 h-12 rounded-2xl bg-white/10 border border-accent/30 flex items-center justify-center mx-auto mb-4">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#c8972b" strokeWidth={1.5} className="w-6 h-6">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                    <polyline points="22,6 12,13 2,6" />
                  </svg>
                </div>
                <h2 className="text-surface text-xl font-bold">Reset password</h2>
                <p className="text-surface/50 text-sm mt-2 leading-relaxed">
                  Enter your email and we'll send a reset link.
                </p>
              </div>

              {resetSent ? (
                <div className="bg-white/10 border border-accent/30 rounded-2xl px-5 py-5 text-center">
                  <p className="text-accent font-semibold text-sm">Check your email</p>
                  <p className="text-surface/60 text-xs mt-2 leading-relaxed">
                    If an account exists, a reset link has been sent to your email.
                  </p>
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="mt-4 text-surface/50 text-xs underline underline-offset-2"
                  >
                    Back to sign in
                  </button>
                </div>
              ) : (
                <form onSubmit={handleReset} className="space-y-3">
                  <EmailInput value={email} onChange={setEmail} />
                  {error && <p className="text-red-300 text-xs leading-relaxed px-0.5">{error}</p>}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-accent text-white rounded-xl py-4 font-semibold text-sm disabled:opacity-60 active:opacity-80 transition-opacity"
                  >
                    {loading ? 'Sending…' : 'Send reset link'}
                  </button>
                </form>
              )}
            </div>
          ) : (
            /* ─── Main auth view ─── */
            <>
              {/* Branding */}
              <div className="text-center mb-7">
                <div className="w-14 h-14 rounded-2xl bg-white/10 border border-accent/30 flex items-center justify-center mx-auto mb-5">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#c8972b" strokeWidth={1.5} className="w-7 h-7">
                    <circle cx="11" cy="11" r="7" />
                    <path d="m16.5 16.5 3.5 3.5" strokeLinecap="round" />
                    <path d="M8 11h6M11 8v6" strokeLinecap="round" />
                  </svg>
                </div>
                <p className="text-accent text-xs font-semibold tracking-widest uppercase mb-1.5">Welcome to</p>
                <h1 className="text-surface text-3xl font-extrabold tracking-tight leading-none">RishtaCheck</h1>
                <p className="text-surface/50 text-xs mt-2 leading-relaxed max-w-xs mx-auto">
                  Aunty-approved prospect analysis for smarter rishta decisions
                </p>
              </div>

              <div className="w-full max-w-xs space-y-3">
                {/* Google */}
                <button
                  type="button"
                  onClick={() => void signIn('google')}
                  className="w-full bg-white flex items-center justify-center gap-3 px-5 py-3.5 rounded-2xl font-semibold text-sm text-gray-700 shadow-lg active:scale-[0.98] transition-transform"
                >
                  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden>
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                  Continue with Google
                </button>

                {/* Divider */}
                <div className="flex items-center gap-3 py-1">
                  <div className="flex-1 h-px bg-white/15" />
                  <span className="text-surface/40 text-xs font-medium">or</span>
                  <div className="flex-1 h-px bg-white/15" />
                </div>

                {/* Sign in / Create account toggle */}
                <div className="flex bg-white/10 rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all ${
                      mode === 'signin' ? 'bg-white/20 text-surface shadow-sm' : 'text-surface/50'
                    }`}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all ${
                      mode === 'signup' ? 'bg-white/20 text-surface shadow-sm' : 'text-surface/50'
                    }`}
                  >
                    Create account
                  </button>
                </div>

                {/* Email + Password form */}
                <form onSubmit={handleEmailAuth} className="space-y-2.5">
                  <EmailInput value={email} onChange={setEmail} />
                  <PasswordInput
                    value={password}
                    onChange={setPassword}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  />
                  {error && (
                    <div className="space-y-1.5">
                      <p className="text-red-300 text-xs leading-relaxed px-0.5">{error}</p>
                      {showForgotHint && (
                        <button
                          type="button"
                          onClick={() => switchMode('forgot')}
                          className="text-surface/60 text-xs underline underline-offset-2 px-0.5"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-accent text-white rounded-xl py-4 font-semibold text-sm disabled:opacity-60 active:opacity-80 transition-opacity"
                  >
                    {loading
                      ? mode === 'signup' ? 'Creating account…' : 'Signing in…'
                      : mode === 'signup' ? 'Create Account' : 'Sign In'}
                  </button>
                </form>

                {mode === 'signin' && !showForgotHint && (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="w-full text-center text-surface/50 text-xs pt-1 hover:text-surface/70 transition-colors"
                  >
                    Forgot password?
                  </button>
                )}
              </div>

              <p className="text-surface/40 text-xs mt-8 mb-2 text-center max-w-xs leading-relaxed">
                Your data is private and only visible to you
              </p>
            </>
          )}
        </div>
      </div>

      {/* Privacy Policy — always visible at bottom */}
      <Link
        to="/privacy"
        className="flex-none text-surface/50 text-xs text-center py-5 underline underline-offset-2 bg-primary"
      >
        Privacy Policy
      </Link>
    </div>
  )
}
