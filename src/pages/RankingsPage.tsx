import { useState, Component, type ReactNode, type ErrorInfo } from 'react'
import { useQuery, useMutation, useAction } from 'convex/react'
import posthog from 'posthog-js'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'

// ─── Error boundary ───────────────────────────────────────────────────────────

class RankingsErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode }) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true }
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[RankingsPage] render error:', error, info)
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center px-8 text-center gap-4">
          <p className="text-3xl">😬</p>
          <p className="font-semibold text-primary">Something went wrong loading Rankings</p>
          <button
            onClick={() => this.setState({ hasError: false })}
            className="text-sm text-accent underline"
          >
            Try again
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface RankedProspect {
  _id: Id<'prospects'>
  name?: string
  photoPreview?: string
  result?: {
    overallScore: number | null
    verdict: string
    categories: Array<{ name: string; score: number; comment: string }>
    greenFlags: string[]
    redFlags: string[]
    auntysNote: string
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function gutScore(p: RankedProspect) {
  return p.result?.categories.find((c) => c.name === 'Gut Feeling')?.score ?? null
}

function initials(name?: string) {
  if (!name) return '?'
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

const MEDAL = ['🥇', '🥈', '🥉']

// ─── Avatar ───────────────────────────────────────────────────────────────────

function Avatar({ prospect, size = 'md' }: { prospect: RankedProspect; size?: 'sm' | 'md' }) {
  const sz = size === 'sm' ? 'w-9 h-9 text-xs' : 'w-11 h-11 text-sm'
  if (prospect.photoPreview) {
    return (
      <img
        src={prospect.photoPreview}
        alt={prospect.name}
        className={`${sz} rounded-full object-cover flex-shrink-0`}
      />
    )
  }
  return (
    <div
      className={`${sz} rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center font-bold text-primary flex-shrink-0`}
    >
      {initials(prospect.name)}
    </div>
  )
}

// ─── Locked paywall ───────────────────────────────────────────────────────────

function LockedState({ onUnlock }: { onUnlock: () => void }) {
  const placeholders = ['Rishta A', 'Rishta B', 'Rishta C']

  return (
    <div className="flex-1 overflow-y-auto pb-28">
      {/* Blurred preview */}
      <div className="relative mx-5 mt-5">
        <div className="space-y-3 blur-sm pointer-events-none select-none" aria-hidden>
          {placeholders.map((_label, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl px-4 py-3 flex items-center gap-3 shadow-sm border border-surface-dark"
            >
              <span className="text-lg w-7 text-center">{MEDAL[i] ?? `#${i + 1}`}</span>
              <div className="w-11 h-11 rounded-full bg-surface-dark/40 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="h-3.5 bg-surface-dark/50 rounded w-24 mb-2" />
                <div className="h-2.5 bg-surface-dark/30 rounded w-16" />
              </div>
              <div className="text-right">
                <div className="h-5 bg-accent/20 rounded w-10 mb-1" />
                <div className="h-2.5 bg-surface-dark/30 rounded w-8" />
              </div>
            </div>
          ))}
        </div>

        {/* Lock overlay */}
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-surface/60 backdrop-blur-[2px] rounded-2xl px-6">
          {/* Gold lock icon */}
          <div className="w-16 h-16 rounded-full bg-accent/10 border-2 border-accent/40 flex items-center justify-center">
            <svg viewBox="0 0 24 24" fill="none" className="w-8 h-8" stroke="#c8972b" strokeWidth={1.8}>
              <rect x="3" y="11" width="18" height="11" rx="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" strokeLinecap="round" />
            </svg>
          </div>

          <div className="text-center">
            <h2 className="text-lg font-bold text-primary mb-1">See how your rishtas rank 🏆</h2>
            <p className="text-sm text-gray-500 leading-snug">
              Unlock to see all your prospects ranked by aunty's score
            </p>
          </div>

          <div className="bg-accent/10 border border-accent/30 rounded-xl px-4 py-2">
            <p className="text-accent font-bold text-base">₹299 one-time unlock</p>
          </div>

          <button
            onClick={onUnlock}
            className="w-full max-w-xs bg-accent text-white font-bold py-4 rounded-2xl shadow-lg active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
              <rect x="3" y="11" width="18" height="11" rx="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" strokeLinecap="round" />
            </svg>
            Unlock Rankings
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Comparison modal ─────────────────────────────────────────────────────────

function ComparisonModal({
  prospects,
  onClose,
}: {
  prospects: RankedProspect[]
  onClose: () => void
}) {
  const ROWS = [
    { label: 'AI Score', getValue: (p: RankedProspect) => p.result?.overallScore?.toFixed(1) ?? '—' },
    { label: 'Gut Feeling', getValue: (p: RankedProspect) => gutScore(p)?.toString() ?? '—' },
    {
      label: 'Career',
      getValue: (p: RankedProspect) =>
        p.result?.categories.find((c) => c.name === 'Career & Stability')?.score?.toString() ?? '—',
    },
    {
      label: 'Family',
      getValue: (p: RankedProspect) =>
        p.result?.categories.find((c) => c.name === 'Family Values')?.score?.toString() ?? '—',
    },
    {
      label: 'Compatibility',
      getValue: (p: RankedProspect) =>
        p.result?.categories.find((c) => c.name === 'Compatibility')?.score?.toString() ?? '—',
    },
    {
      label: 'Communication',
      getValue: (p: RankedProspect) =>
        p.result?.categories.find((c) => c.name === 'Communication')?.score?.toString() ?? '—',
    },
    {
      label: 'Green flags',
      getValue: (p: RankedProspect) => (p.result?.greenFlags?.length ?? 0).toString(),
    },
    {
      label: 'Red flags',
      getValue: (p: RankedProspect) => (p.result?.redFlags?.length ?? 0).toString(),
    },
  ]

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="mt-auto bg-surface rounded-t-3xl max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-surface-dark">
          <h3 className="font-bold text-primary text-lg">Side-by-side</h3>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="overflow-x-auto overflow-y-auto flex-1 px-4 py-4">
          <table className="w-full min-w-[300px] text-sm">
            <thead>
              <tr>
                <th className="text-left text-xs text-gray-400 font-medium pb-3 pr-3 w-28" />
                {prospects.map((p) => (
                  <th key={p._id} className="text-center pb-3 px-2">
                    <div className="flex flex-col items-center gap-1">
                      <Avatar prospect={p} size="sm" />
                      <span className="font-semibold text-primary text-xs leading-tight max-w-[70px] truncate">
                        {p.name ?? 'Unknown'}
                      </span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row, i) => (
                <tr key={row.label} className={i % 2 === 0 ? 'bg-surface-dim/40' : ''}>
                  <td className="text-gray-500 text-xs py-2.5 pr-3 font-medium">{row.label}</td>
                  {prospects.map((p) => {
                    const val = row.getValue(p)
                    const isScore = !isNaN(Number(val)) && val !== '—'
                    const num = Number(val)
                    const colorClass =
                      row.label === 'Red flags'
                        ? num > 0
                          ? 'text-red-500'
                          : 'text-green-600'
                        : row.label === 'Green flags'
                          ? num > 0
                            ? 'text-green-600'
                            : 'text-gray-400'
                          : isScore
                            ? num >= 7
                              ? 'text-green-600'
                              : num >= 5
                                ? 'text-accent'
                                : 'text-red-500'
                            : 'text-gray-600'
                    return (
                      <td key={p._id} className={`text-center py-2.5 px-2 font-semibold ${colorClass}`}>
                        {val}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ─── Recommendation modal ─────────────────────────────────────────────────────

function RecommendModal({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="mt-auto bg-surface rounded-t-3xl px-5 pt-5 pb-10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-xl">👵🏽</span>
            <h3 className="font-bold text-primary text-lg">Aunty's Verdict</h3>
          </div>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="bg-accent/5 border border-accent/20 rounded-2xl p-4">
          <p className="text-gray-700 leading-relaxed text-sm">{text}</p>
        </div>
        <button
          onClick={onClose}
          className="mt-4 w-full bg-primary text-surface font-semibold py-3.5 rounded-2xl active:scale-[0.98] transition-transform"
        >
          Got it, Aunty!
        </button>
      </div>
    </div>
  )
}

// ─── Paid leaderboard ─────────────────────────────────────────────────────────

function LeaderboardRow({
  prospect,
  rank,
  selectable,
  selected,
  onToggleSelect,
}: {
  prospect: RankedProspect
  rank: number
  selectable: boolean
  selected: boolean
  onToggleSelect: () => void
}) {
  const gut = gutScore(prospect)
  const score = prospect.result?.overallScore

  return (
    <div
      className={[
        'bg-white rounded-2xl px-4 py-3 flex items-center gap-3 shadow-sm border transition-all',
        selectable
          ? selected
            ? 'border-accent shadow-accent/20 shadow-md'
            : 'border-surface-dark active:border-accent/50'
          : 'border-surface-dark',
      ].join(' ')}
      onClick={selectable ? onToggleSelect : undefined}
    >
      {/* Rank */}
      <div className="w-7 text-center flex-shrink-0">
        {rank <= 3 ? (
          <span className="text-xl">{MEDAL[rank - 1]}</span>
        ) : (
          <span className="text-sm font-bold text-gray-400">#{rank}</span>
        )}
      </div>

      <Avatar prospect={prospect} />

      {/* Name + verdict */}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-primary truncate text-sm">
          {prospect.name ?? 'Unknown'}
        </p>
        <p className="text-xs text-gray-400 truncate">{prospect.result?.verdict ?? ''}</p>
      </div>

      {/* Scores */}
      <div className="text-right flex-shrink-0">
        <p className="font-bold text-primary text-base leading-none">
          {score != null ? score.toFixed(1) : '—'}
        </p>
        <p className="text-[10px] text-gray-400 mt-0.5">
          Gut {gut != null ? `${gut}/10` : '—'}
        </p>
      </div>

      {/* Selection checkbox */}
      {selectable && (
        <div
          className={[
            'w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all',
            selected ? 'bg-accent border-accent' : 'border-gray-300',
          ].join(' ')}
        >
          {selected && (
            <svg viewBox="0 0 12 12" fill="none" stroke="white" strokeWidth={2} className="w-3 h-3">
              <path d="M2 6l3 3 5-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </div>
      )}
    </div>
  )
}

function UnlockedState({ prospects }: { prospects: RankedProspect[] }) {
  const [compareMode, setCompareMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [showComparison, setShowComparison] = useState(false)
  const [recommendation, setRecommendation] = useState<string | null>(null)
  const [loadingRec, setLoadingRec] = useState(false)

  const recommendAction = useAction(api.ai.recommendTopProspect)

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else if (next.size < 3) {
        next.add(id)
      }
      return next
    })
  }

  function cancelCompare() {
    setCompareMode(false)
    setSelectedIds(new Set())
  }

  async function handleRecommend() {
    setLoadingRec(true)
    try {
      const text = await recommendAction({})
      setRecommendation(typeof text === 'string' ? text : "Aunty got confused beta, try again!")
    } catch {
      setRecommendation("Aunty got confused beta, try again!")
    } finally {
      setLoadingRec(false)
    }
  }

  const selectedProspects = prospects.filter((p) => selectedIds.has(p._id))

  if (prospects.length === 0) {
    return (
      <div className="flex-1 overflow-y-auto px-5 py-8 pb-28">
        <div className="text-center py-10 px-4 rounded-2xl bg-white border border-surface-dark">
          <p className="text-2xl mb-3">🔍</p>
          <p className="text-gray-600 font-medium text-sm">No ranked prospects yet</p>
          <p className="text-gray-400 text-xs mt-1">
            Save prospects and run checks to see your ranked list
          </p>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="flex-1 overflow-y-auto pb-28">
        {/* Column headers */}
        <div className="flex items-center gap-3 px-5 pt-4 pb-2">
          <div className="w-7" />
          <div className="w-11" />
          <p className="flex-1 text-[10px] font-semibold text-gray-400 uppercase tracking-widest">
            Prospect
          </p>
          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest text-right pr-1">
            Score
          </p>
        </div>

        {/* Compare mode banner */}
        {compareMode && (
          <div className="mx-5 mb-3 bg-accent/10 border border-accent/30 rounded-xl px-4 py-2.5 flex items-center justify-between">
            <p className="text-accent text-sm font-medium">
              {selectedIds.size === 0
                ? 'Tap to select up to 3'
                : `${selectedIds.size} selected`}
            </p>
            <button onClick={cancelCompare} className="text-xs text-gray-500 underline">
              Cancel
            </button>
          </div>
        )}

        {/* Rows */}
        <div className="px-5 space-y-2.5">
          {prospects.map((p, i) => (
            <LeaderboardRow
              key={p._id}
              prospect={p}
              rank={i + 1}
              selectable={compareMode}
              selected={selectedIds.has(p._id)}
              onToggleSelect={() => toggleSelect(p._id)}
            />
          ))}
        </div>
      </div>

      {/* Bottom action bar */}
      <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+64px)] left-1/2 -translate-x-1/2 w-full max-w-[430px] px-5 pb-3 flex flex-col gap-2">
        {compareMode ? (
          <button
            onClick={() => setShowComparison(true)}
            disabled={selectedIds.size < 2}
            className={[
              'w-full font-bold py-4 rounded-2xl shadow-lg active:scale-[0.98] transition-all',
              selectedIds.size >= 2
                ? 'bg-primary text-surface'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed',
            ].join(' ')}
          >
            Compare ({selectedIds.size})
          </button>
        ) : (
          <>
            <button
              onClick={handleRecommend}
              disabled={loadingRec}
              className="w-full bg-accent text-white font-bold py-4 rounded-2xl shadow-lg active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
            >
              {loadingRec ? (
                <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 5.373 0 0 12h4z" />
                </svg>
              ) : (
                <span>👵🏽</span>
              )}
              {loadingRec ? 'Aunty is thinking…' : 'Who should I pursue?'}
            </button>
            {prospects.length >= 2 && (
              <button
                onClick={() => setCompareMode(true)}
                className="w-full bg-white border border-primary/20 text-primary font-semibold py-3.5 rounded-2xl active:scale-[0.98] transition-transform"
              >
                Compare prospects
              </button>
            )}
          </>
        )}
      </div>

      {showComparison && selectedProspects.length >= 2 && (
        <ComparisonModal
          prospects={selectedProspects}
          onClose={() => {
            setShowComparison(false)
            cancelCompare()
          }}
        />
      )}

      {recommendation && (
        <RecommendModal text={recommendation} onClose={() => setRecommendation(null)} />
      )}
    </>
  )
}

// ─── Coming Soon modal ────────────────────────────────────────────────────────

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function ComingSoonModal({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const joinWaitlist = useMutation(api.waitlist.joinRankingsWaitlist)

  const isValid = EMAIL_RE.test(email)
  const showError = email.length > 0 && !isValid

  async function handleSubmit() {
    if (!isValid || submitting) return
    setSubmitting(true)
    try {
      await joinWaitlist({ email })
      posthog.capture('rankings_waitlist_joined', { email })
      setSubmitted(true)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="mt-auto bg-surface rounded-t-3xl px-5 pt-6 pb-10"
        onClick={(e) => e.stopPropagation()}
      >
        {submitted ? (
          <div className="text-center py-4">
            <p className="text-4xl mb-3">🌸</p>
            <h3 className="font-bold text-primary text-xl mb-2">You're on the list!</h3>
            <p className="text-gray-500 text-sm">We'll notify you when Rankings go live.</p>
            <button
              onClick={onClose}
              className="mt-6 w-full bg-primary text-surface font-bold py-4 rounded-2xl active:scale-[0.98] transition-transform"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <h3 className="font-bold text-primary text-xl mb-1">Rankings Unlocking Soon! 🏆</h3>
            <p className="text-gray-500 text-sm leading-relaxed mb-5">
              We're setting up payments. Drop your email and we'll notify you when Rankings go live.
            </p>

            <div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                placeholder="name@domain.com"
                className={[
                  'w-full px-4 py-3.5 rounded-xl border text-sm outline-none transition-colors',
                  showError
                    ? 'border-red-400 bg-red-50 focus:border-red-400'
                    : 'border-surface-dark bg-white focus:border-accent',
                ].join(' ')}
              />
              {showError && (
                <p className="text-red-500 text-xs mt-1.5 ml-1">
                  Please enter a valid email address
                </p>
              )}
            </div>

            <button
              onClick={handleSubmit}
              disabled={!isValid || submitting}
              className={[
                'mt-4 w-full font-bold py-4 rounded-2xl transition-all',
                isValid && !submitting
                  ? 'bg-accent text-white active:scale-[0.98]'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed',
              ].join(' ')}
            >
              {submitting ? 'Submitting…' : 'Notify Me'}
            </button>

            <button
              onClick={onClose}
              className="mt-3 w-full text-gray-400 text-sm py-2 active:text-gray-600"
            >
              Maybe later
            </button>
          </>
        )}
      </div>
    </div>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function RankingsPage() {
  const user = useQuery(api.users.getCurrentUser)
  const prospects = useQuery(api.prospects.getUserRankings) as RankedProspect[] | undefined
  const isUnlocked = user?.rankings_unlocked === true
  const [showComingSoon, setShowComingSoon] = useState(false)

  return (
    <div className="flex flex-col h-full bg-surface">
      <header className="px-5 pt-12 pb-4 bg-primary">
        <p className="text-accent text-xs font-semibold tracking-widest uppercase mb-1">
          Leaderboard
        </p>
        <h1 className="text-surface text-2xl font-bold tracking-tight">Rankings</h1>
        <p className="text-surface/60 text-sm mt-1">AI-scored, aunty-approved order</p>
      </header>

      <RankingsErrorBoundary>
        {user === undefined || prospects === undefined ? (
          <div className="flex-1 flex items-center justify-center">
            <svg className="w-8 h-8 animate-spin text-accent" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 5.373 0 0 12h4z" />
            </svg>
          </div>
        ) : isUnlocked ? (
          <UnlockedState prospects={prospects} />
        ) : (
          <LockedState onUnlock={() => setShowComingSoon(true)} />
        )}
      </RankingsErrorBoundary>

      {showComingSoon && <ComingSoonModal onClose={() => setShowComingSoon(false)} />}
    </div>
  )
}
