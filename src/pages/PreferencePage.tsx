import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'

const CATEGORY_CONFIG = {
  values: {
    title: 'Your Values',
    chips: ['Honest', 'Ambitious', 'Family-first', 'Independent', 'Emotionally mature', 'Humble'],
  },
  lifestyle: {
    title: 'Your Lifestyle',
    chips: ['Homebody', 'Social butterfly', 'Fitness-focused', 'Foodie', 'Traveller', 'Simple living'],
  },
  career: {
    title: 'Career Outlook',
    chips: ['Highly ambitious', 'Stable job preferred', 'Business-minded', 'Work-life balance', "Doesn't matter"],
  },
  family: {
    title: 'Family Outlook',
    chips: ['Close-knit family', 'Nuclear setup', 'In-laws not involved daily', 'Open to joint family', 'Wants kids early', 'Wants kids later'],
  },
} as const

type CategoryKey = keyof typeof CATEGORY_CONFIG

export default function PreferencePage() {
  const { category } = useParams<{ category: string }>()
  const navigate = useNavigate()
  const config = CATEGORY_CONFIG[category as CategoryKey]

  const preferences = useQuery(api.preferences.getPreferences)
  const upsert = useMutation(api.preferences.upsertPreference)

  const [initialized, setInitialized] = useState(false)
  const [selectedChips, setSelectedChips] = useState<string[]>([])
  const [freeText, setFreeText] = useState('')
  const [isNegotiable, setIsNegotiable] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState(false)

  useEffect(() => {
    if (preferences !== undefined && !initialized) {
      const existing = preferences.find((p) => p.category === category)
      if (existing) {
        setSelectedChips(existing.selectedChips)
        setFreeText(existing.freeText ?? '')
        setIsNegotiable(existing.isNegotiable)
      }
      setInitialized(true)
    }
  }, [preferences, initialized, category])

  if (!config) {
    navigate('/profile', { replace: true })
    return null
  }

  function toggleChip(chip: string) {
    setSelectedChips((prev) =>
      prev.includes(chip) ? prev.filter((c) => c !== chip) : [...prev, chip]
    )
  }

  async function handleSave() {
    setSaving(true)
    setSaveError(false)
    try {
      await upsert({
        category: category!,
        selectedChips,
        freeText: freeText.trim() || undefined,
        isNegotiable,
      })
      setSaved(true)
      setTimeout(() => navigate('/profile'), 2000)
    } catch (err) {
      console.error('[PreferencePage] save failed:', err)
      setSaveError(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col h-full bg-surface">
      {/* Header */}
      <header className="px-5 pt-12 pb-5 bg-primary shrink-0">
        <button
          onClick={() => navigate('/profile')}
          className="flex items-center gap-2 text-surface/70 mb-4 active:text-surface transition-colors"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
            <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="text-sm">My Profile</span>
        </button>
        <p className="text-accent text-xs font-semibold tracking-widest uppercase mb-1">
          My Preferences
        </p>
        <h1 className="text-surface text-2xl font-bold tracking-tight">{config.title}</h1>
      </header>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-5 py-5 pb-32 space-y-5">
        {/* Chips */}
        <div className="rounded-2xl bg-white border border-surface-dark overflow-hidden">
          <div className="px-4 pt-4 pb-2">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">
              Quick picks — select all that apply
            </p>
            <div className="flex flex-wrap gap-2 pb-2">
              {config.chips.map((chip) => {
                const active = selectedChips.includes(chip)
                return (
                  <button
                    key={chip}
                    onClick={() => toggleChip(chip)}
                    className={[
                      'px-4 py-2 rounded-full border text-sm font-medium transition-all active:scale-95',
                      active
                        ? 'border-accent bg-accent/10 text-accent'
                        : 'border-gray-200 bg-white text-gray-600',
                    ].join(' ')}
                  >
                    {chip}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Free text */}
        <div className="rounded-2xl bg-white border border-surface-dark overflow-hidden">
          <div className="px-4 pt-4 pb-4">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">
              In your own words
            </p>
            <textarea
              value={freeText}
              onChange={(e) => setFreeText(e.target.value)}
              placeholder="Anything else? Describe in your own words…"
              rows={3}
              className="w-full resize-none text-sm text-gray-700 placeholder-gray-400 outline-none leading-relaxed"
            />
          </div>
        </div>

        {/* Deal breaker toggle */}
        <div className="rounded-2xl bg-white border border-surface-dark overflow-hidden">
          <div className="px-4 pt-4 pb-4">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">
              This is a deal breaker
            </p>
            <div className="flex rounded-xl overflow-hidden border border-surface-dark">
              <button
                onClick={() => setIsNegotiable(false)}
                className={[
                  'flex-1 py-3 text-sm font-semibold transition-colors',
                  !isNegotiable
                    ? 'bg-primary text-surface'
                    : 'bg-white text-gray-500 active:bg-surface-dim',
                ].join(' ')}
              >
                Non-negotiable
              </button>
              <div className="w-px bg-surface-dark" />
              <button
                onClick={() => setIsNegotiable(true)}
                className={[
                  'flex-1 py-3 text-sm font-semibold transition-colors',
                  isNegotiable
                    ? 'bg-primary text-surface'
                    : 'bg-white text-gray-500 active:bg-surface-dim',
                ].join(' ')}
              >
                Negotiable
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Save button — fixed */}
      <div
        className="absolute bottom-0 left-0 right-0 px-5 pb-8 pt-4 bg-surface border-t border-surface-dark space-y-3"
        style={{ paddingBottom: 'max(2rem, env(safe-area-inset-bottom))' }}
      >
        {saved && (
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-accent/10 border border-accent/30">
            <svg viewBox="0 0 24 24" fill="#c8972b" className="w-4 h-4 shrink-0">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14l-4-4 1.41-1.41L11 13.17l6.59-6.59L19 8l-8 8z" />
            </svg>
            <p className="text-sm font-medium text-accent leading-snug">
              Preferences saved — updating your prospect scores in the background 🌸
            </p>
          </div>
        )}
        {saveError && (
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-primary/5 border border-primary/20">
            <svg viewBox="0 0 24 24" fill="#9b2335" className="w-4 h-4 shrink-0">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 13h-2v-2h2v2zm0-4h-2V7h2v4z" />
            </svg>
            <p className="text-sm font-medium text-primary leading-snug">
              Something went wrong. Please try again.
            </p>
          </div>
        )}
        <button
          onClick={handleSave}
          disabled={saving || saved || selectedChips.length === 0}
          className={[
            'w-full py-4 rounded-2xl font-bold text-base transition-all',
            saving || saved || selectedChips.length === 0
              ? 'bg-gray-200 text-gray-400'
              : 'bg-primary text-surface active:scale-[0.98]',
          ].join(' ')}
        >
          {saving ? 'Saving…' : saved ? 'Saved ✓' : saveError ? 'Try again' : 'Save preferences'}
        </button>
      </div>
    </div>
  )
}
