import { useRef, useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery } from 'convex/react'
import posthog from 'posthog-js'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'
import html2canvas from 'html2canvas'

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

// Share card sub-components — all inline styles for html2canvas compatibility

function ShareScoreRing({ score }: { score: number }) {
  const pct = score / 10
  const r = 34
  const circ = 2 * Math.PI * r
  const dash = pct * circ
  return (
    <div style={{ position: 'relative', width: '80px', height: '80px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg viewBox="0 0 80 80" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
        <circle cx="40" cy="40" r={r} fill="none" stroke="rgba(200,151,43,0.25)" strokeWidth="6" />
        <circle cx="40" cy="40" r={r} fill="none" stroke="#c8972b" strokeWidth="6" strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" />
      </svg>
      <div style={{ position: 'absolute', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <span style={{ fontSize: '20px', fontWeight: 800, color: '#ffffff', lineHeight: 1, fontFamily: 'system-ui, -apple-system, sans-serif' }}>
          {score.toFixed(1)}
        </span>
        <span style={{ fontSize: '8px', color: 'rgba(255,255,255,0.5)', fontFamily: 'system-ui, sans-serif', marginTop: '1px' }}>/10</span>
      </div>
    </div>
  )
}

function MandalaSVG() {
  const radialLines = Array.from({ length: 24 }, (_, i) => {
    const angle = (i * Math.PI * 2) / 24
    return { x2: 100 + 92 * Math.cos(angle), y2: 100 + 92 * Math.sin(angle) }
  })
  const petals = Array.from({ length: 8 }, (_, i) => {
    const angle = (i * Math.PI * 2) / 8
    return { cx: 100 + 55 * Math.cos(angle), cy: 100 + 55 * Math.sin(angle) }
  })
  return (
    <svg
      viewBox="0 0 200 200"
      style={{ position: 'absolute', width: '230px', height: '230px', right: '-25px', bottom: '-25px', opacity: 0.09, pointerEvents: 'none' }}
    >
      <circle cx="100" cy="100" r="92" fill="none" stroke="#c8972b" strokeWidth="0.8" />
      <circle cx="100" cy="100" r="75" fill="none" stroke="#c8972b" strokeWidth="0.5" />
      <circle cx="100" cy="100" r="55" fill="none" stroke="#c8972b" strokeWidth="0.8" />
      <circle cx="100" cy="100" r="35" fill="none" stroke="#c8972b" strokeWidth="0.5" />
      <circle cx="100" cy="100" r="15" fill="none" stroke="#c8972b" strokeWidth="1" />
      {radialLines.map((l, i) => (
        <line key={i} x1="100" y1="100" x2={l.x2} y2={l.y2} stroke="#c8972b" strokeWidth="0.4" />
      ))}
      {petals.map((p, i) => (
        <circle key={i} cx={p.cx} cy={p.cy} r="18" fill="none" stroke="#c8972b" strokeWidth="0.5" />
      ))}
    </svg>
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
  const [isDownloading, setIsDownloading] = useState(false)
  const shareCardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (prospect?.result) {
      posthog.capture('report_generated', {
        overallScore: prospect.result.overallScore,
        hasScore: prospect.result.overallScore !== null,
        verdict: prospect.result.verdict,
      })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!prospect?.result])

  const handleSave = async () => {
    setSaveState('saving')
    posthog.capture('email_captured', { prospectId: id })
    await markSaved({ id: id as Id<'prospects'> })
    setSaveState('saved')
    setTimeout(() => navigate('/prospects'), 1500)
  }

  const handleDownload = async () => {
    if (!shareCardRef.current) return
    setIsDownloading(true)
    try {
      const canvas = await html2canvas(shareCardRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: null,
        logging: false,
      })
      const link = document.createElement('a')
      const slug = (prospect?.name ?? 'verdict').toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
      link.download = `rishtacheck-${slug}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
    } finally {
      setIsDownloading(false)
    }
  }

  const shareUrl = `${window.location.origin}/result/${id}`

  const handleWhatsApp = () => {
    posthog.capture('share_clicked', { method: 'whatsapp' })
    const msg = encodeURIComponent(
      `I just checked my rishta on RishtaCheck 🌸 Aunty's verdict: '${prospect?.result?.verdict ?? ''}' Check yours 👇 ${shareUrl}`
    )
    window.open(`https://wa.me/?text=${msg}`, '_blank', 'noopener')
  }

  const handleShareX = () => {
    posthog.capture('share_clicked', { method: 'x' })
    const msg = encodeURIComponent(
      `I just checked my rishta on RishtaCheck 🌸 Aunty's verdict: '${prospect?.result?.verdict ?? ''}' Check yours 👇 ${shareUrl}`
    )
    window.open(`https://twitter.com/intent/tweet?text=${msg}`, '_blank', 'noopener')
  }

  const handleCopyLink = async () => {
    posthog.capture('share_clicked', { method: 'copy_link' })
    await navigator.clipboard.writeText(shareUrl)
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
  const topFlags = [
    ...result.greenFlags.slice(0, 2).map((f) => ({ type: 'green' as const, text: f })),
    ...result.redFlags.slice(0, 2).map((f) => ({ type: 'red' as const, text: f })),
  ]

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
        {/* Score card */}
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

        {/* ── SHARE CARD ── */}
        {result.overallScore !== null && (
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3 text-center">
            Share Aunty's Verdict
          </p>

          {/* The card captured by html2canvas */}
          <div className="flex justify-center">
            <div
              ref={shareCardRef}
              style={{
                width: '340px',
                background: '#9b2335',
                borderRadius: '20px',
                overflow: 'hidden',
                position: 'relative',
                fontFamily: 'Georgia, "Times New Roman", serif',
                boxShadow: '0 8px 32px rgba(155,35,53,0.35)',
              }}
            >
              <MandalaSVG />

              {/* Top gold bar */}
              <div style={{ height: '4px', background: 'linear-gradient(90deg, #c8972b, #e8b84b, #c8972b)' }} />

              <div style={{ padding: '22px 24px 18px', position: 'relative', zIndex: 1 }}>
                {/* Logo */}
                <div style={{ textAlign: 'center', marginBottom: '14px' }}>
                  <p style={{ color: '#c8972b', fontSize: '13px', letterSpacing: '4px', textTransform: 'uppercase', fontFamily: 'system-ui, -apple-system, sans-serif', fontWeight: 700, margin: 0 }}>
                    RishtaCheck
                  </p>
                  <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '9px', letterSpacing: '2px', textTransform: 'uppercase', fontFamily: 'system-ui, sans-serif', marginTop: '3px', marginBottom: 0 }}>
                    Aunty Ji's Verdict
                  </p>
                </div>

                {/* Divider */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '18px' }}>
                  <div style={{ flex: 1, height: '1px', background: 'rgba(200,151,43,0.35)' }} />
                  <span style={{ color: '#c8972b', fontSize: '8px', lineHeight: 1 }}>◆</span>
                  <div style={{ flex: 1, height: '1px', background: 'rgba(200,151,43,0.35)' }} />
                </div>

                {/* Score + verdict */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: topFlags.length > 0 ? '16px' : '0' }}>
                  {hasScore && <ShareScoreRing score={result.overallScore as number} />}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {prospect.name && (
                      <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '9px', fontFamily: 'system-ui, sans-serif', marginBottom: '5px', letterSpacing: '1.5px', textTransform: 'uppercase', margin: '0 0 5px 0' }}>
                        {prospect.name}
                      </p>
                    )}
                    <p style={{ color: '#ffffff', fontSize: hasScore ? '13px' : '15px', fontStyle: 'italic', lineHeight: 1.45, margin: 0, fontWeight: 400 }}>
                      "{result.verdict}"
                    </p>
                  </div>
                </div>

                {/* Flags */}
                {topFlags.length > 0 && (
                  <div style={{ background: 'rgba(0,0,0,0.22)', borderRadius: '10px', padding: '10px 12px', marginBottom: '14px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    {topFlags.map((flag, i) => (
                      <p key={i} style={{ color: 'rgba(255,255,255,0.88)', fontSize: '11px', fontFamily: 'system-ui, sans-serif', lineHeight: 1.4, margin: 0 }}>
                        {flag.type === 'green' ? '🟢' : '🚩'} {flag.text}
                      </p>
                    ))}
                  </div>
                )}

                {/* Bottom divider + URL */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                  <div style={{ flex: 1, height: '1px', background: 'rgba(200,151,43,0.35)' }} />
                  <span style={{ color: '#c8972b', fontSize: '8px', lineHeight: 1 }}>◆</span>
                  <div style={{ flex: 1, height: '1px', background: 'rgba(200,151,43,0.35)' }} />
                </div>
                <p style={{ color: '#c8972b', fontSize: '9px', textAlign: 'center', fontFamily: 'system-ui, sans-serif', letterSpacing: '1.5px', margin: 0, textTransform: 'lowercase' }}>
                  rishtacheck.vercel.app
                </p>
              </div>

              {/* Bottom gold bar */}
              <div style={{ height: '4px', background: 'linear-gradient(90deg, #c8972b, #e8b84b, #c8972b)' }} />
            </div>
          </div>

          {/* Download button */}
          <button
            type="button"
            onClick={handleDownload}
            disabled={isDownloading}
            className="mt-3 w-full py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 bg-accent text-primary active:scale-[0.98] transition-transform disabled:opacity-60"
          >
            {isDownloading ? (
              <>
                <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Saving…
              </>
            ) : (
              'Save Card 📸'
            )}
          </button>

          {/* Share row */}
          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              onClick={handleWhatsApp}
              className="flex-1 py-3 rounded-2xl border-2 border-[#25D366] text-[#25D366] font-semibold text-xs flex items-center justify-center gap-1.5 active:bg-[#25D366]/10 transition-colors"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 shrink-0">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
              </svg>
              WhatsApp
            </button>
            <button
              type="button"
              onClick={handleShareX}
              className="flex-1 py-3 rounded-2xl border-2 border-gray-800 text-gray-800 font-semibold text-xs flex items-center justify-center gap-1.5 active:bg-gray-800/10 transition-colors"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5 shrink-0">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.745l7.73-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
              Share on X
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="flex-1 py-3 rounded-2xl border-2 border-primary/40 text-primary font-semibold text-xs flex items-center justify-center gap-1.5 active:bg-primary/5 transition-colors"
            >
              {copyState === 'copied' ? (
                'Copied! 🌸'
              ) : (
                <>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-3.5 h-3.5 shrink-0">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" strokeLinecap="round" />
                  </svg>
                  Copy Link
                </>
              )}
            </button>
          </div>
        </div>
        )}

        {/* Category scores */}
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
