export default function ProspectsPage() {
  return (
    <div className="flex flex-col h-full bg-surface">
      {/* Header */}
      <header className="px-5 pt-12 pb-4 bg-primary">
        <p className="text-accent text-xs font-semibold tracking-widest uppercase mb-1">
          Your List
        </p>
        <h1 className="text-surface text-2xl font-bold tracking-tight">
          My Prospects
        </h1>
        <p className="text-surface/60 text-sm mt-1">
          All the rishtay, in one place
        </p>
      </header>

      {/* Filter pills */}
      <div className="flex gap-2 px-5 py-3 overflow-x-auto no-scrollbar border-b border-surface-dark bg-white">
        {['All', 'New', 'In Talks', 'Interested', 'Pending'].map((filter, i) => (
          <button
            key={filter}
            className={[
              'shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all',
              i === 0
                ? 'bg-primary text-surface'
                : 'bg-surface-dim text-gray-600',
            ].join(' ')}
          >
            {filter}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5 pb-28 space-y-3">
        {/* Empty state */}
        <div className="text-center py-16">
          <div className="w-20 h-20 rounded-full bg-surface-dim flex items-center justify-center mx-auto mb-5">
            <svg viewBox="0 0 24 24" fill="none" stroke="#9b2335" strokeWidth={1.5} className="w-10 h-10 opacity-40">
              <circle cx="9" cy="7" r="3" />
              <path d="M3 20c0-3.314 2.686-6 6-6s6 2.686 6 6" strokeLinecap="round" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" strokeLinecap="round" />
              <path d="M21 20c0-2.761-1.79-5.111-4.25-5.83" strokeLinecap="round" />
            </svg>
          </div>
          <p className="text-gray-600 font-medium">No prospects yet</p>
          <p className="text-gray-400 text-sm mt-1">
            Run a Check to add your first rishta
          </p>
        </div>
      </div>

      {/* FAB */}
      <button
        className="fixed bottom-24 right-5 w-14 h-14 rounded-full bg-accent shadow-lg flex items-center justify-center active:scale-95 transition-transform z-40"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
        aria-label="Add prospect"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2.5} className="w-6 h-6">
          <path d="M12 5v14M5 12h14" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  )
}
