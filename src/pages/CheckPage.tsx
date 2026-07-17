import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'

const PREF_CATEGORY_KEYS = ['values', 'lifestyle', 'career', 'family']

export default function CheckPage() {
  const navigate = useNavigate()
  const prospects = useQuery(api.prospects.list)
  const preferences = useQuery(api.preferences.getPreferences)
  const [nudgeDismissed, setNudgeDismissed] = useState(
    () => localStorage.getItem('nudge-prefs-dismissed') === 'true'
  )

  const savedCount = prospects?.filter((p) => p.isSaved).length ?? 0
  const doneProspects = prospects?.filter((p) => p.status === 'done') ?? []
  const allPrefsSet = PREF_CATEGORY_KEYS.every((key) =>
    preferences?.some((p) => p.category === key && p.selectedChips.length > 0)
  )
  const showNudge = savedCount >= 2 && !allPrefsSet && !nudgeDismissed

  function dismissNudge() {
    localStorage.setItem('nudge-prefs-dismissed', 'true')
    setNudgeDismissed(true)
  }

  return (
    <div className="flex flex-col h-full bg-surface">
      {/* Header */}
      <header className="px-5 pt-12 pb-4 bg-primary">
        <p className="text-accent text-xs font-semibold tracking-widest uppercase mb-1">
          RishtaCheck
        </p>
        <h1 className="text-surface text-2xl font-bold tracking-tight">
          Check a Prospect
        </h1>
        <p className="text-surface/60 text-sm mt-1">
          Add details and get your aunty-approved scorecard
        </p>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-6 pb-28 space-y-4">
        {/* Preference nudge banner */}
        {showNudge && (
          <div className="flex items-start gap-3 px-4 py-3 rounded-2xl bg-accent/10 border border-accent/30">
            <svg viewBox="0 0 24 24" fill="none" stroke="#c8972b" strokeWidth={1.8} className="w-5 h-5 shrink-0 mt-0.5">
              <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
              <path d="M12 8v4M12 16h.01" strokeLinecap="round" />
            </svg>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-accent leading-snug">
                Get more accurate analysis
              </p>
              <button
                onClick={() => navigate('/profile')}
                className="text-xs text-accent/80 underline underline-offset-2 mt-0.5 text-left"
              >
                Complete your preference profile →
              </button>
            </div>
            <button
              onClick={dismissNudge}
              className="text-accent/50 active:text-accent transition-colors shrink-0"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
                <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        )}

        {/* New prospect CTA */}
        <button
          onClick={() => navigate('/check/new')}
          className="w-full flex items-center gap-4 p-5 rounded-2xl bg-white border border-surface-dark shadow-sm active:scale-[0.98] transition-transform"
        >
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" fill="none" stroke="#9b2335" strokeWidth={2} className="w-6 h-6">
              <circle cx="11" cy="11" r="7" />
              <path d="m16.5 16.5 3.5 3.5" strokeLinecap="round" />
            </svg>
          </div>
          <div className="text-left">
            <p className="font-semibold text-gray-800 text-base">Start New Check</p>
            <p className="text-gray-500 text-sm mt-0.5">Answer what you know, get your aunty's verdict</p>
          </div>
          <svg viewBox="0 0 24 24" fill="none" stroke="#9b2335" strokeWidth={2} className="w-5 h-5 ml-auto shrink-0">
            <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* Voice check CTA */}
        <button
          onClick={() => navigate('/check/new?voice=true')}
          className="w-full flex items-center gap-4 p-5 rounded-2xl bg-primary shadow-sm active:scale-[0.98] transition-transform"
        >
          <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" fill="none" stroke="#c8972b" strokeWidth={2} className="w-6 h-6">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" strokeLinecap="round" />
              <path d="M12 19v4M8 23h8" strokeLinecap="round" />
            </svg>
          </div>
          <div className="text-left">
            <p className="font-semibold text-surface text-base">Voice Check</p>
            <p className="text-surface/60 text-sm mt-0.5">Speak your conversation, we'll analyse it</p>
          </div>
          <svg viewBox="0 0 24 24" fill="none" stroke="#c8972b" strokeWidth={2} className="w-5 h-5 ml-auto shrink-0">
            <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* Recent checks — only shown when the user has done at least one check */}
        {doneProspects.length > 0 && (
          <>
            <div className="flex items-center gap-3 py-2">
              <div className="flex-1 h-px bg-surface-dark" />
              <span className="text-xs text-gray-400 font-medium">recent checks</span>
              <div className="flex-1 h-px bg-surface-dark" />
            </div>
            {doneProspects.slice(0, 5).map((p) => (
              <button
                key={p._id}
                onClick={() => navigate(`/result/${p._id}`)}
                className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-white border border-surface-dark shadow-sm active:scale-[0.98] transition-transform"
              >
                <div className="w-9 h-9 rounded-full bg-surface-dim flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#9b2335" strokeWidth={1.8} className="w-4 h-4">
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 20c0-4.418 3.582-8 8-8s8 3.582 8 8" strokeLinecap="round" />
                  </svg>
                </div>
                <div className="flex-1 text-left min-w-0">
                  <p className="font-semibold text-gray-800 text-sm truncate">
                    {p.name || 'Unknown Prospect'}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {p.result?.overallScore != null
                      ? `${p.result.overallScore}/10 · `
                      : ''}
                    {new Date(p._creationTime).toLocaleDateString('en-GB', {
                      day: 'numeric', month: 'short',
                    })}
                  </p>
                </div>
                <svg viewBox="0 0 24 24" fill="none" stroke="#9b2335" strokeWidth={2} className="w-4 h-4 shrink-0">
                  <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            ))}
          </>
        )}
      </div>
    </div>
  )
}
