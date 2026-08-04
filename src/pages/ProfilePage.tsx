import { useAuthActions } from '@convex-dev/auth/react'
import { useQuery } from 'convex/react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../convex/_generated/api'

const PREF_CATEGORIES = [
  { key: 'values', label: 'Values', emoji: '🌿' },
  { key: 'lifestyle', label: 'Lifestyle', emoji: '✨' },
  { key: 'career', label: 'Career', emoji: '💼' },
  { key: 'family', label: 'Family', emoji: '🏡' },
]

export default function ProfilePage() {
  const { signOut } = useAuthActions()
  const navigate = useNavigate()
  const user = useQuery(api.users.getCurrentUser)
  const preferences = useQuery(api.preferences.getPreferences)

  function prefCount(key: string) {
    return preferences?.find((p) => p.category === key)?.selectedChips.length ?? 0
  }

  return (
    <div className="flex flex-col h-full bg-surface">
      {/* Header */}
      <header className="px-5 pt-12 pb-6 bg-primary">
        <p className="text-accent text-xs font-semibold tracking-widest uppercase mb-4">
          My Profile
        </p>
        <div className="flex items-center gap-4">
          {user?.image ? (
            <img
              src={user.image}
              alt={user.name ?? 'Profile'}
              className="w-16 h-16 rounded-full object-cover border-2 border-accent/40 shrink-0"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-white/10 border-2 border-accent/40 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 24 24" fill="none" stroke="#faf8f3" strokeWidth={1.5} className="w-8 h-8 opacity-70">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c0-4.418 3.582-8 8-8s8 3.582 8 8" strokeLinecap="round" />
              </svg>
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-surface text-xl font-bold truncate">
              {user?.name ?? 'Loading…'}
            </h1>
            <p className="text-surface/50 text-sm mt-0.5 truncate">
              {user?.email ?? ''}
            </p>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-5 pb-28 space-y-5">
        {/* My Preferences */}
        <div className="rounded-2xl bg-white border border-surface-dark overflow-hidden">
          <div className="px-4 py-3 border-b border-surface-dark">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">My Preferences</p>
          </div>
          <div className="grid grid-cols-2 divide-x divide-y divide-surface-dark">
            {PREF_CATEGORIES.map((cat) => {
              const count = prefCount(cat.key)
              const hasPrefs = count > 0
              return (
                <button
                  key={cat.key}
                  onClick={() => navigate(`/profile/preferences/${cat.key}`)}
                  className="flex flex-col items-center py-5 gap-1.5 active:bg-surface-dim transition-colors relative"
                >
                  <span className="text-2xl">{cat.emoji}</span>
                  <span className="text-xs font-semibold text-gray-700">{cat.label}</span>
                  {hasPrefs ? (
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] font-medium text-accent">{count} set</span>
                      <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5 text-accent">
                        <circle cx="8" cy="8" r="7" fill="currentColor" fillOpacity={0.15} />
                        <path d="M5 8l2 2 4-4" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                  ) : (
                    <span className="text-[10px] text-gray-400">Tap to set</span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Account */}
        <div className="rounded-2xl bg-white border border-surface-dark overflow-hidden">
          <div className="px-4 py-3 border-b border-surface-dark">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Account</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/privacy')}
            className="w-full flex items-center px-4 py-4 gap-3 active:bg-surface-dim transition-colors border-b border-surface-dark"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="#9b2335" strokeWidth={2} className="w-5 h-5 shrink-0">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="text-sm font-medium text-gray-700">Privacy Policy</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth={2} className="w-4 h-4 ml-auto shrink-0">
              <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="w-full flex items-center px-4 py-4 gap-3 active:bg-red-50 transition-colors"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="#9b2335" strokeWidth={2} className="w-5 h-5 shrink-0">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span className="text-sm font-medium text-primary">Sign out</span>
          </button>
        </div>
      </div>
    </div>
  )
}
