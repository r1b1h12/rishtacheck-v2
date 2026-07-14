export default function RankingsPage() {
  return (
    <div className="flex flex-col h-full bg-surface">
      {/* Header */}
      <header className="px-5 pt-12 pb-4 bg-primary">
        <p className="text-accent text-xs font-semibold tracking-widest uppercase mb-1">
          Leaderboard
        </p>
        <h1 className="text-surface text-2xl font-bold tracking-tight">
          Rankings
        </h1>
        <p className="text-surface/60 text-sm mt-1">
          AI-scored, aunty-approved order
        </p>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-5 pb-28">
        {/* Podium placeholder */}
        <div className="flex items-end justify-center gap-3 mt-4 mb-8">
          {/* 2nd */}
          <div className="flex flex-col items-center gap-2">
            <div className="w-14 h-14 rounded-full bg-surface-dim border-2 border-surface-dark flex items-center justify-center">
              <span className="text-2xl">🥈</span>
            </div>
            <div className="w-20 h-16 rounded-t-xl bg-surface-dark/60 flex items-center justify-center">
              <span className="text-gray-400 text-xs font-bold">#2</span>
            </div>
          </div>
          {/* 1st */}
          <div className="flex flex-col items-center gap-2">
            <div className="w-16 h-16 rounded-full bg-accent/20 border-2 border-accent flex items-center justify-center">
              <span className="text-2xl">🥇</span>
            </div>
            <div className="w-20 h-24 rounded-t-xl bg-accent/20 border border-accent/30 flex items-center justify-center">
              <span className="text-accent text-xs font-bold">#1</span>
            </div>
          </div>
          {/* 3rd */}
          <div className="flex flex-col items-center gap-2">
            <div className="w-14 h-14 rounded-full bg-surface-dim border-2 border-surface-dark flex items-center justify-center">
              <span className="text-2xl">🥉</span>
            </div>
            <div className="w-20 h-12 rounded-t-xl bg-surface-dark/40 flex items-center justify-center">
              <span className="text-gray-400 text-xs font-bold">#3</span>
            </div>
          </div>
        </div>

        {/* Empty state */}
        <div className="text-center py-6 px-4 rounded-2xl bg-white border border-surface-dark">
          <p className="text-gray-600 font-medium text-sm">Rankings will appear here</p>
          <p className="text-gray-400 text-xs mt-1">
            Add prospects and run checks to see your ranked list
          </p>
        </div>
      </div>
    </div>
  )
}
