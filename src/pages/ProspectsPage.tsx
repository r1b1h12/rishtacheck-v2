import { useNavigate } from 'react-router-dom'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import type { Doc } from '../../convex/_generated/dataModel'

type Prospect = Doc<'prospects'>

function formatDate(ms: number): string {
  return new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

function ProspectCard({ prospect, onTap }: { prospect: Prospect; onTap: () => void }) {
  return (
    <button
      type="button"
      onClick={onTap}
      className="w-full flex items-center gap-3.5 px-4 py-3.5 bg-white rounded-2xl border border-surface-dark active:bg-surface-dim/60 transition-colors"
    >
      {prospect.photoPreview ? (
        <img
          src={prospect.photoPreview}
          alt={prospect.name ?? 'Prospect'}
          className="w-11 h-11 rounded-full object-cover shrink-0 border border-surface-dark"
        />
      ) : (
        <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
          <svg viewBox="0 0 24 24" fill="none" stroke="#9b2335" strokeWidth={1.5} className="w-5 h-5 opacity-60">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 20c0-4.418 3.582-8 8-8s8 3.582 8 8" strokeLinecap="round" />
          </svg>
        </div>
      )}

      <div className="flex-1 min-w-0 text-left">
        <p className="font-semibold text-gray-800 text-sm truncate">
          {prospect.name || 'Unnamed'}
        </p>
        <p className="text-xs text-gray-400 mt-0.5">{formatDate(prospect._creationTime)}</p>
      </div>

      <div className="flex flex-col items-end gap-0.5 shrink-0">
        {prospect.result?.overallScore != null && (
          <span className="text-sm font-bold text-primary">
            {prospect.result.overallScore.toFixed(1)}
            <span className="text-xs font-normal text-gray-400">/10</span>
          </span>
        )}
        {(prospect.conversationCount ?? 0) > 0 && (
          <span className="text-[10px] text-gray-400">
            {prospect.conversationCount} convo{prospect.conversationCount !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      <svg viewBox="0 0 24 24" fill="none" stroke="#c8972b" strokeWidth={2} className="w-4 h-4 shrink-0">
        <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}

export default function ProspectsPage() {
  const navigate = useNavigate()
  const allProspects = useQuery(api.prospects.list)
  const saved = allProspects?.filter((p) => p.isSaved && p.status === 'done') ?? []

  return (
    <div className="flex flex-col h-full bg-surface">
      <header className="px-5 pt-12 pb-4 bg-primary">
        <p className="text-accent text-xs font-semibold tracking-widest uppercase mb-1">
          Your List
        </p>
        <h1 className="text-surface text-2xl font-bold tracking-tight">My Prospects</h1>
        <p className="text-surface/60 text-sm mt-1">All the rishtay, in one place</p>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4 pb-28 space-y-2.5">
        {allProspects === undefined ? (
          <div className="flex justify-center pt-16">
            <svg className="w-8 h-8 animate-spin text-primary/40" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
        ) : saved.length === 0 ? (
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
            <p className="text-gray-400 text-sm mt-1">Run a Check to add your first rishta</p>
          </div>
        ) : (
          saved.map((p) => (
            <ProspectCard
              key={p._id}
              prospect={p}
              onTap={() => navigate(`/prospects/${p._id}`)}
            />
          ))
        )}
      </div>
    </div>
  )
}
