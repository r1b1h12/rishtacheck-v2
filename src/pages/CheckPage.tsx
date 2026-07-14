import { useNavigate } from 'react-router-dom'

export default function CheckPage() {
  const navigate = useNavigate()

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

        {/* Divider */}
        <div className="flex items-center gap-3 py-2">
          <div className="flex-1 h-px bg-surface-dark" />
          <span className="text-xs text-gray-400 font-medium">recent checks</span>
          <div className="flex-1 h-px bg-surface-dark" />
        </div>

        {/* Empty state */}
        <div className="text-center py-10">
          <div className="w-16 h-16 rounded-full bg-surface-dim flex items-center justify-center mx-auto mb-4">
            <svg viewBox="0 0 24 24" fill="none" stroke="#c8972b" strokeWidth={1.5} className="w-8 h-8 opacity-60">
              <circle cx="11" cy="11" r="7" />
              <path d="m16.5 16.5 3.5 3.5" strokeLinecap="round" />
            </svg>
          </div>
          <p className="text-gray-500 text-sm">No checks yet</p>
          <p className="text-gray-400 text-xs mt-1">Your recent scorecards will appear here</p>
        </div>
      </div>
    </div>
  )
}
