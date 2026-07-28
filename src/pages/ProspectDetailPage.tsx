import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'

function ScoreRing({ score }: { score: number }) {
  const pct = score / 10
  const r = 34
  const circ = 2 * Math.PI * r
  const color = score >= 7.5 ? '#22a567' : score >= 5 ? '#c8972b' : '#9b2335'
  return (
    <div className="relative w-20 h-20 flex items-center justify-center">
      <svg viewBox="0 0 80 80" className="w-full h-full -rotate-90">
        <circle cx="40" cy="40" r={r} fill="none" stroke="#e5e0d8" strokeWidth="7" />
        <circle
          cx="40" cy="40" r={r} fill="none"
          stroke={color} strokeWidth="7"
          strokeDasharray={`${pct * circ} ${circ}`}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-xl font-extrabold text-gray-800 leading-none">{score.toFixed(1)}</span>
        <span className="text-[9px] text-gray-400 font-medium">/10</span>
      </div>
    </div>
  )
}

function formatDate(ms: number) {
  return new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

const QUESTION_LABELS: Record<string, string> = {
  q1: 'Job / profession',
  q2: 'Ideal partner description',
  q3: 'Parents mention',
  q4: 'Reaction to your career',
  q5: 'Conditions or expectations',
  q6: 'Decision pace',
  q7: 'Financial openness',
  q8: 'Past relationships',
  q9: 'Hobbies & interests',
  q10: 'Gut feeling',
}

export default function ProspectDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const prospect = useQuery(api.prospects.get, { id: id as Id<'prospects'> })
  const conversations = useQuery(api.conversations.listByProspectPublic, {
    prospectId: id as Id<'prospects'>,
  })
  const deleteProspect = useMutation(api.prospects.deleteProspect)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  async function handleDelete() {
    setIsDeleting(true)
    try {
      await deleteProspect({ id: id as Id<'prospects'> })
      navigate('/prospects', { replace: true })
    } finally {
      setIsDeleting(false)
    }
  }

  if (prospect === undefined || conversations === undefined) {
    return (
      <div className="flex h-full items-center justify-center bg-surface">
        <svg className="w-8 h-8 animate-spin text-primary/40" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      </div>
    )
  }

  if (!prospect) {
    return (
      <div className="flex h-full items-center justify-center bg-surface px-8 text-center">
        <p className="text-gray-500">Prospect not found</p>
      </div>
    )
  }

  const scoreHistory = prospect.scoreHistory ?? []
  const timelineEntries = [
    ...scoreHistory.map((h, i) => ({ index: i + 1, score: h.score, verdict: h.verdict })),
    ...(prospect.result
      ? [{ index: scoreHistory.length + 1, score: prospect.result.overallScore, verdict: prospect.result.verdict }]
      : []),
  ]

  return (
    <div className="flex flex-col h-full bg-surface">
      <header className="flex items-center gap-3 px-4 pt-12 pb-4 bg-primary shrink-0">
        <button
          type="button"
          onClick={() => navigate('/prospects')}
          className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center active:bg-white/20 transition-colors shrink-0"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="#faf8f3" strokeWidth={2.5} className="w-4 h-4">
            <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className="flex-1 min-w-0">
          <p className="text-accent text-xs font-semibold tracking-widest uppercase">Prospect</p>
          <h1 className="text-surface text-lg font-bold leading-tight truncate">
            {prospect.name || 'Unknown'}
          </h1>
        </div>
        {prospect.photoPreview ? (
          <img
            src={prospect.photoPreview}
            alt={prospect.name ?? 'Prospect'}
            className="w-10 h-10 rounded-full object-cover border-2 border-accent/40 shrink-0"
          />
        ) : (
          <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" fill="none" stroke="#faf8f3" strokeWidth={1.5} className="w-5 h-5 opacity-60">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 20c0-4.418 3.582-8 8-8s8 3.582 8 8" strokeLinecap="round" />
            </svg>
          </div>
        )}
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-5 pb-36 space-y-4">
        {/* Current scorecard */}
        {prospect.result && (
          <div className="bg-white rounded-2xl border border-surface-dark overflow-hidden">
            <div className="px-4 py-3 border-b border-surface-dark">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Current Score</p>
            </div>
            <div className="flex items-center gap-4 px-4 py-4">
              {prospect.result.overallScore != null ? (
                <ScoreRing score={prospect.result.overallScore} />
              ) : (
                <div className="w-20 h-20 rounded-full bg-surface-dim flex items-center justify-center shrink-0">
                  <span className="text-2xl">🤔</span>
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-base font-bold text-gray-800 leading-snug">"{prospect.result.verdict}"</p>
                <p className="text-xs text-gray-400 mt-1 italic leading-relaxed line-clamp-2">
                  {prospect.result.auntysNote}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Score history timeline */}
        {timelineEntries.length > 1 && (
          <div className="bg-white rounded-2xl border border-surface-dark overflow-hidden">
            <div className="px-4 py-3 border-b border-surface-dark">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Score History</p>
            </div>
            <div className="px-4 py-4 space-y-3">
              {timelineEntries.map((entry, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="flex flex-col items-center shrink-0">
                    <div
                      className={[
                        'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold',
                        i === timelineEntries.length - 1
                          ? 'bg-primary text-surface'
                          : 'bg-gray-100 text-gray-500',
                      ].join(' ')}
                    >
                      {entry.index}
                    </div>
                    {i < timelineEntries.length - 1 && (
                      <div className="w-px h-5 bg-gray-200 mt-1" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 pb-1 pt-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-gray-800">
                        {entry.score != null ? `${entry.score}/10` : '—'}
                      </span>
                      {i === timelineEntries.length - 1 && (
                        <span className="text-[10px] bg-accent/15 text-accent font-semibold px-1.5 py-0.5 rounded-full">
                          current
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 truncate">"{entry.verdict}"</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Conversation history */}
        {conversations.length > 0 && (
          <div className="bg-white rounded-2xl border border-surface-dark overflow-hidden">
            <div className="px-4 py-3 border-b border-surface-dark">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">
                Conversations ({conversations.length})
              </p>
            </div>
            <div className="divide-y divide-gray-100">
              {conversations.map((conv, i) => {
                const answeredKeys = (Object.entries(conv.answers) as [string, string | undefined][])
                  .filter(([, v]) => v && v.trim())
                  .map(([k]) => QUESTION_LABELS[k] ?? k)
                const hasAnyData = !!conv.freeTextDump || answeredKeys.length > 0
                return (
                  <div key={conv._id} className="px-4 py-3.5">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-semibold text-gray-600">
                        Conversation {i + 1}
                      </span>
                      <span className="text-xs text-gray-400">{formatDate(conv.createdAt)}</span>
                    </div>
                    {conv.whatsNew && (
                      <p className="text-xs text-accent font-medium mb-1.5 italic">
                        "{conv.whatsNew}"
                      </p>
                    )}
                    {conv.freeTextDump && (
                      <p className="text-xs text-gray-500 mb-1.5 leading-relaxed line-clamp-2">
                        {conv.freeTextDump}
                      </p>
                    )}
                    {answeredKeys.length > 0 && (
                      <p className="text-xs text-gray-400 leading-relaxed">
                        {answeredKeys.join(' · ')}
                      </p>
                    )}
                    {!hasAnyData && (
                      <p className="text-xs text-gray-300 italic">No data recorded</p>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
        {/* Delete link */}
        <div className="pt-2 pb-2 flex justify-center">
          <button
            type="button"
            onClick={() => setShowDeleteDialog(true)}
            className="text-sm text-primary/50 underline underline-offset-2 active:text-primary transition-colors"
          >
            Delete prospect
          </button>
        </div>
      </div>

      {/* Confirmation modal */}
      {showDeleteDialog && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => !isDeleting && setShowDeleteDialog(false)}
          />
          <div className="relative bg-white rounded-t-3xl px-6 pt-5 shadow-2xl"
            style={{ paddingBottom: 'max(2rem, env(safe-area-inset-bottom))' }}>
            <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-5" />
            <h3 className="text-lg font-bold text-gray-900 mb-2">
              Delete {prospect.name || 'this prospect'}?
            </h3>
            <p className="text-sm text-gray-500 leading-relaxed mb-7">
              This will permanently remove all their data including conversations and scorecards. This cannot be undone.
            </p>
            <div className="flex flex-col gap-3 pb-2">
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="w-full py-3.5 rounded-2xl bg-primary text-surface font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-60"
              >
                {isDeleting ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Deleting…
                  </>
                ) : 'Yes, delete permanently'}
              </button>
              <button
                type="button"
                onClick={() => setShowDeleteDialog(false)}
                disabled={isDeleting}
                className="w-full py-3.5 rounded-2xl border-2 border-gray-200 text-gray-600 font-semibold text-sm active:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add New Conversation — fixed bottom */}
      <div
        className="absolute bottom-0 left-0 right-0 px-4 pt-3 pb-8 bg-surface border-t border-gray-200"
        style={{ paddingBottom: 'max(2rem, env(safe-area-inset-bottom))' }}
      >
        <button
          type="button"
          onClick={() => navigate(`/prospects/${id}/new-conversation`)}
          className="w-full py-4 rounded-2xl bg-primary text-surface font-bold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition-transform shadow-md"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="w-5 h-5">
            <path d="M12 5v14M5 12h14" strokeLinecap="round" />
          </svg>
          Add New Conversation
        </button>
      </div>
    </div>
  )
}
