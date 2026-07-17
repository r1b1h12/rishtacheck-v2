import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'

function ScoreRing({ score }: { score: number }) {
  const pct = score / 10
  const r = 42
  const circ = 2 * Math.PI * r
  const dash = pct * circ
  const color = score >= 7.5 ? '#22a567' : score >= 5 ? '#c8972b' : '#9b2335'

  return (
    <div className="relative w-28 h-28 flex items-center justify-center">
      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#e5e0d8" strokeWidth="8" />
        <circle
          cx="50" cy="50" r={r} fill="none"
          stroke={color} strokeWidth="8"
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 0.8s ease' }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-3xl font-extrabold text-gray-800 leading-none">{score.toFixed(1)}</span>
        <span className="text-[10px] text-gray-400 font-medium mt-0.5">/ 10</span>
      </div>
    </div>
  )
}

function ScoreBar({ score, label, comment }: { score: number; label: string; comment: string }) {
  const pct = (score / 10) * 100
  const color = score >= 7.5 ? 'bg-emerald-500' : score >= 5 ? 'bg-accent' : 'bg-primary'
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-700">{label}</span>
        <span className="text-sm font-bold text-gray-800">{score}/10</span>
      </div>
      <div className="h-2 rounded-full bg-surface-dim overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all duration-700`} style={{ width: `${pct}%` }} />
      </div>
      {comment && <p className="text-xs text-gray-400 leading-relaxed">{comment}</p>}
    </div>
  )
}

type SaveState = 'idle' | 'saving' | 'saved'

export default function ResultPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const prospect = useQuery(api.prospects.get, { id: id as Id<'prospects'> })
  const markSaved = useMutation(api.prospects.markSaved)
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [copyState, setCopyState] = useState<'idle' | 'copied'>('idle')

  const handleSave = async () => {
    setSaveState('saving')
    await markSaved({ id: id as Id<'prospects'> })
    setSaveState('saved')
    setTimeout(() => navigate('/prospects'), 1500)
  }

  const handleShare = async () => {
    await navigator.clipboard.writeText(window.location.href)
    setCopyState('copied')
    setTimeout(() => setCopyState('idle'), 2000)
  }

  if (prospect === undefined) {
    return (
      <div className="flex flex-col h-full bg-surface items-center justify-center gap-4">
        <svg className="w-10 h-10 animate-spin text-primary" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        <p className="text-gray-500 text-sm">Aunty Ji is thinking…</p>
      </div>
    )
  }

  if (!prospect || prospect.status === 'error') {
    return (
      <div className="flex flex-col h-full bg-surface items-center justify-center gap-4 px-8 text-center">
        <p className="text-gray-700 font-semibold">Something went wrong</p>
        <p className="text-gray-400 text-sm">Aunty Ji had a moment. Please try again.</p>
        <button
          onClick={() => navigate('/check/new')}
          className="mt-2 px-6 py-2.5 bg-primary text-surface rounded-xl font-semibold text-sm"
        >
          Try Again
        </button>
      </div>
    )
  }

  if (prospect.status === 'pending' || !prospect.result) {
    return (
      <div className="flex flex-col h-full bg-surface items-center justify-center gap-4">
        <svg className="w-10 h-10 animate-spin text-primary" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        <p className="text-gray-500 text-sm">Aunty Ji is deliberating…</p>
      </div>
    )
  }

  const { result } = prospect
  const hasScore = result.overallScore !== null

  return (
    <div className="flex flex-col h-full bg-surface">
      {/* Header */}
      <header className="flex items-center gap-3 px-4 pt-12 pb-4 bg-primary shrink-0">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center active:bg-white/20 transition-colors shrink-0"
          aria-label="Go home"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="#faf8f3" strokeWidth={2.5} className="w-4 h-4">
            <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className="flex-1 min-w-0">
          <p className="text-accent text-xs font-semibold tracking-widest uppercase">Aunty's Verdict</p>
          <h1 className="text-surface text-lg font-bold leading-tight truncate">
            {prospect.name || 'Your Prospect'}
          </h1>
        </div>
        {prospect.photoPreview && (
          <img
            src={prospect.photoPreview}
            alt={prospect.name ?? 'Prospect'}
            className="w-10 h-10 rounded-full object-cover border-2 border-accent/40 shrink-0"
          />
        )}
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-5 pb-10 space-y-4">
        {/* Score card — hidden when overallScore is null */}
        {hasScore ? (
          <div className="bg-white rounded-2xl border border-surface-dark overflow-hidden">
            <div className="flex items-center gap-5 px-5 py-5">
              <ScoreRing score={result.overallScore as number} />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">Overall Score</p>
                <p className="text-gray-800 font-bold text-base leading-snug">"{result.verdict}"</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-surface-dark px-5 py-5 text-center">
            <p className="text-gray-800 font-bold text-base leading-snug">"{result.verdict}"</p>
          </div>
        )}

        {/* Aunty's note */}
        <div className="bg-primary/5 border border-primary/15 rounded-2xl px-4 py-4">
          <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-2">Aunty Ji Says</p>
          <p className="text-sm text-gray-700 leading-relaxed italic">"{result.auntysNote}"</p>
        </div>

        {/* Category scores — only when there are categories */}
        {result.categories.length > 0 && (
          <div className="bg-white rounded-2xl border border-surface-dark overflow-hidden">
            <div className="px-4 py-3 border-b border-surface-dark">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Breakdown</p>
            </div>
            <div className="px-4 py-4 space-y-4">
              {result.categories.map((cat) => (
                <ScoreBar key={cat.name} label={cat.name} score={cat.score} comment={cat.comment} />
              ))}
            </div>
          </div>
        )}

        {/* Green flags */}
        {result.greenFlags.length > 0 && (
          <div className="bg-white rounded-2xl border border-surface-dark overflow-hidden">
            <div className="px-4 py-3 border-b border-surface-dark">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Green Flags</p>
            </div>
            <div className="px-4 py-3 space-y-2">
              {result.greenFlags.map((flag, i) => (
                <div key={i} className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 mt-0.5">
                    <svg viewBox="0 0 24 24" fill="none" stroke="#22a567" strokeWidth={2.5} className="w-3 h-3">
                      <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <p className="text-sm text-gray-700">{flag}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Red flags */}
        {result.redFlags.length > 0 && (
          <div className="bg-white rounded-2xl border border-surface-dark overflow-hidden">
            <div className="px-4 py-3 border-b border-surface-dark">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Red Flags</p>
            </div>
            <div className="px-4 py-3 space-y-2">
              {result.redFlags.map((flag, i) => (
                <div key={i} className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-red-100 flex items-center justify-center shrink-0 mt-0.5">
                    <svg viewBox="0 0 24 24" fill="none" stroke="#9b2335" strokeWidth={2.5} className="w-3 h-3">
                      <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
                    </svg>
                  </span>
                  <p className="text-sm text-gray-700">{flag}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Share button */}
        <button
          type="button"
          onClick={handleShare}
          className="w-full py-4 rounded-2xl font-bold text-base flex items-center justify-center gap-2 bg-accent text-primary active:scale-[0.98] transition-transform"
        >
          {copyState === 'copied' ? (
            'Link copied! 🌸'
          ) : (
            <>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
                <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" strokeLinecap="round" strokeLinejoin="round" />
                <polyline points="16 6 12 2 8 6" />
                <line x1="12" y1="2" x2="12" y2="15" strokeLinecap="round" />
              </svg>
              Share Result
            </>
          )}
        </button>

        {/* Save / View in My Prospects */}
        {saveState !== 'idle' ? (
          <button
            type="button"
            disabled
            className="w-full py-4 rounded-2xl bg-primary text-surface font-bold text-base flex items-center justify-center gap-2 shadow-md opacity-80"
          >
            {saveState === 'saving' ? 'Saving... 🌸' : 'Saved! ✅'}
          </button>
        ) : prospect.isSaved ? (
          <button
            type="button"
            onClick={() => navigate('/prospects')}
            className="w-full py-4 rounded-2xl bg-primary text-surface font-bold text-base flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-transform"
          >
            View in My Prospects
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="w-4 h-4">
              <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSave}
            className="w-full py-4 rounded-2xl bg-primary text-surface font-bold text-base flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-transform"
          >
            Save to My Prospects
          </button>
        )}

        {/* Check another */}
        <button
          type="button"
          onClick={() => navigate('/check/new')}
          className="w-full py-3.5 rounded-2xl border-2 border-primary text-primary font-semibold text-sm flex items-center justify-center gap-2 active:bg-primary/5 transition-colors"
        >
          Check Another Prospect
        </button>
      </div>
    </div>
  )
}
