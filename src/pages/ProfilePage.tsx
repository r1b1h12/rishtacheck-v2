export default function ProfilePage() {
  const preferenceCategories = [
    { label: 'Values', emoji: '🌿' },
    { label: 'Lifestyle', emoji: '✨' },
    { label: 'Career', emoji: '💼' },
    { label: 'Family', emoji: '🏡' },
    { label: 'Religion', emoji: '🌙' },
    { label: 'Location', emoji: '📍' },
  ]

  return (
    <div className="flex flex-col h-full bg-surface">
      {/* Header */}
      <header className="px-5 pt-12 pb-6 bg-primary">
        <p className="text-accent text-xs font-semibold tracking-widest uppercase mb-4">
          My Profile
        </p>
        {/* Avatar */}
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-white/10 border-2 border-accent/40 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" fill="none" stroke="#faf8f3" strokeWidth={1.5} className="w-8 h-8 opacity-70">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 20c0-4.418 3.582-8 8-8s8 3.582 8 8" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <h1 className="text-surface text-xl font-bold">Your Name</h1>
            <p className="text-surface/50 text-sm mt-0.5">Set up your profile for deeper analysis</p>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-5 pb-28 space-y-5">
        {/* Profile setup card */}
        <div className="rounded-2xl bg-white border border-surface-dark overflow-hidden">
          <div className="px-4 py-3 border-b border-surface-dark">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Profile Setup</p>
          </div>
          {[
            { label: 'Name', placeholder: 'Your full name' },
            { label: 'Age', placeholder: 'Your age' },
            { label: 'City', placeholder: 'Where are you based?' },
          ].map((field) => (
            <div key={field.label} className="flex items-center px-4 py-3.5 border-b border-surface-dark/60 last:border-0">
              <span className="text-sm font-medium text-gray-700 w-20 shrink-0">{field.label}</span>
              <span className="text-sm text-gray-400 flex-1">{field.placeholder}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="#c8972b" strokeWidth={2} className="w-4 h-4 shrink-0">
                <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          ))}
        </div>

        {/* My Preferences */}
        <div className="rounded-2xl bg-white border border-surface-dark overflow-hidden">
          <div className="px-4 py-3 border-b border-surface-dark flex items-center justify-between">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">My Preferences</p>
            <button className="text-xs text-accent font-semibold">+ Add</button>
          </div>
          <div className="grid grid-cols-3 divide-x divide-y divide-surface-dark">
            {preferenceCategories.map((cat) => (
              <button
                key={cat.label}
                className="flex flex-col items-center py-4 gap-1.5 active:bg-surface-dim transition-colors"
              >
                <span className="text-xl">{cat.emoji}</span>
                <span className="text-xs font-medium text-gray-600">{cat.label}</span>
                <span className="text-[10px] text-gray-400">0 set</span>
              </button>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="rounded-2xl bg-white border border-surface-dark overflow-hidden">
          <div className="px-4 py-3 border-b border-surface-dark">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">My Stats</p>
          </div>
          <div className="grid grid-cols-3 divide-x divide-surface-dark">
            {[
              { value: '0', label: 'Prospects' },
              { value: '0', label: 'Checks Run' },
              { value: '—', label: 'Top Score' },
            ].map((stat) => (
              <div key={stat.label} className="flex flex-col items-center py-4">
                <span className="text-2xl font-bold text-primary">{stat.value}</span>
                <span className="text-xs text-gray-400 mt-0.5">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
