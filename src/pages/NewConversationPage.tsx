import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAction, useQuery } from 'convex/react'
import posthog from 'posthog-js'
import { api } from '../../convex/_generated/api'
import type { Doc, Id } from '../../convex/_generated/dataModel'
import { useSpeechInput } from '../hooks/useSpeechInput'

type Q3 = 'yes' | 'no' | 'multiple'
type Q6 = 'very_fast' | 'normal' | 'slow'
type Q7 = 'yes' | 'no' | 'didnt_come_up'

interface Answers {
  q1: string; q2: string; q3: Q3 | null
  q4: string; q5: string; q6: Q6 | null
  q7: Q7 | null; q8: string; q9: string; q10: string
}

type Result = NonNullable<Doc<'prospects'>['result']>

function getDynamicPlaceholder(result: Result | undefined, name: string | undefined): string {
  if (!result) return 'Tell aunty what happened in this conversation…'
  const red = result.redFlags.join(' ').toLowerCase()
  const hasParents = red.includes('parent') || red.includes('mother') || red.includes('father') || red.includes('mama') || red.includes('papa') || red.includes('ammi') || red.includes('amma')
  const hasFinance = red.includes('financ') || red.includes('money') || red.includes('salary') || red.includes('income') || red.includes('wealth')
  const n = name ? `him` : 'him'
  if (hasParents) return `Did he bring up his parents again? What was different this time?`
  if (hasFinance) return `Did he open up about money or finances this time?`
  if (result.overallScore !== null && result.overallScore < 5) return `Did ${n} give more specifics this time? Aunty needs more to work with.`
  if (result.greenFlags.length >= 2) return `What new did you discover about ${n}?`
  return `Tell aunty what happened in this conversation…`
}

function MicButton({ isActive, onClick }: { isActive: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={isActive ? 'Stop recording' : 'Start recording'}
      onClick={onClick}
      className={[
        'w-11 h-11 rounded-full flex items-center justify-center transition-all shrink-0 relative',
        isActive ? 'bg-primary shadow-lg' : 'bg-primary/10 active:scale-95',
      ].join(' ')}
    >
      {isActive && (
        <span className="absolute inset-0 rounded-full bg-primary/50 animate-ping" />
      )}
      {isActive ? (
        <span className="relative w-3.5 h-3.5 rounded-sm bg-surface" />
      ) : (
        <svg viewBox="0 0 24 24" fill="none" stroke="#9b2335" strokeWidth={2} className="w-5 h-5">
          <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" strokeLinecap="round" />
          <path d="M12 19v4" strokeLinecap="round" />
        </svg>
      )}
    </button>
  )
}

function RadioGroup<T extends string>({
  value, options, onChange,
}: { value: T | null; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={[
            'px-3.5 py-2 rounded-xl text-sm font-medium transition-all border',
            value === opt.value
              ? 'bg-primary text-surface border-primary shadow-sm'
              : 'bg-white text-gray-600 border-gray-200 active:bg-gray-50',
          ].join(' ')}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

function QRow({ num, label, children }: { num: number; label: string; children: React.ReactNode }) {
  return (
    <div className="py-3.5 border-b border-gray-100 last:border-0">
      <div className="flex items-start gap-2.5 mb-2.5">
        <span className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center text-[10px] font-bold text-gray-500 shrink-0 mt-0.5">
          {num}
        </span>
        <p className="text-sm font-medium text-gray-700 leading-snug">{label}</p>
      </div>
      <div className="pl-7">{children}</div>
    </div>
  )
}

export default function NewConversationPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const generateUpdatedCard = useAction(api.ai.generateUpdatedCard)

  const prospect = useQuery(api.prospects.get, { id: id as Id<'prospects'> })
  const conversations = useQuery(api.conversations.listByProspectPublic, {
    prospectId: id as Id<'prospects'>,
  })

  const speech = useSpeechInput()
  const [freeText, setFreeText] = useState('')
  const [showOptional, setShowOptional] = useState(false)
  const [answers, setAnswers] = useState<Answers>({
    q1: '', q2: '', q3: null, q4: '', q5: '', q6: null, q7: null, q8: '', q9: '', q10: '',
  })
  const [isGenerating, setIsGenerating] = useState(false)
  const [initialized, setInitialized] = useState(false)

  useEffect(() => {
    posthog.capture('new_conversation_started', { prospectId: id })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (conversations !== undefined && !initialized) {
      setInitialized(true)
    }
  }, [conversations, initialized])

  const set = <K extends keyof Answers>(key: K, value: Answers[K]) =>
    setAnswers((prev) => ({ ...prev, [key]: value }))

  const lastResult = prospect?.result
  const prospectName = prospect?.name
  const placeholder = getDynamicPlaceholder(lastResult, prospectName)
  const convNumber = (conversations?.length ?? 0) + 1

  const anyAnswerFilled = Object.entries(answers).some(([k, v]) => {
    if (k === 'q3' || k === 'q6' || k === 'q7') return v !== null
    return typeof v === 'string' && v.trim() !== ''
  })

  const handleGenerate = async () => {
    setIsGenerating(true)
    try {
      await generateUpdatedCard({
        prospectId: id as Id<'prospects'>,
        freeTextDump: freeText.trim() || undefined,
        answers: {
          q1: answers.q1 || undefined,
          q2: answers.q2 || undefined,
          q3: answers.q3 ?? undefined,
          q4: answers.q4 || undefined,
          q5: answers.q5 || undefined,
          q6: answers.q6 ?? undefined,
          q7: answers.q7 ?? undefined,
          q8: answers.q8 || undefined,
          q9: answers.q9 || undefined,
          q10: answers.q10 || undefined,
        },
      })
      navigate(`/prospects/${id}`)
    } catch {
      alert('Something went wrong. Please try again.')
      setIsGenerating(false)
    }
  }

  return (
    <div className="flex flex-col h-full bg-surface">
      {/* Header */}
      <header className="flex items-center gap-3 px-4 pt-12 pb-4 bg-primary shrink-0">
        <button
          type="button"
          onClick={() => navigate(`/prospects/${id}`)}
          className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center active:bg-white/20 transition-colors shrink-0"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="#faf8f3" strokeWidth={2.5} className="w-4 h-4">
            <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className="flex-1 min-w-0">
          <p className="text-accent text-xs font-semibold tracking-widest uppercase">
            Conversation {convNumber}
          </p>
          <h1 className="text-surface text-lg font-bold leading-tight truncate">
            {prospectName || 'New Conversation'}
          </h1>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-5 space-y-4 pb-10">
        {/* Last verdict reminder */}
        {lastResult && (
          <div className="flex items-start gap-3 px-4 py-3.5 rounded-2xl bg-accent/10 border border-accent/25">
            <svg viewBox="0 0 24 24" fill="#c8972b" className="w-4 h-4 shrink-0 mt-0.5">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z" />
            </svg>
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-accent uppercase tracking-widest mb-0.5">
                Aunty's last take
              </p>
              <p className="text-sm font-semibold text-gray-800 leading-snug">
                "{lastResult.verdict}"
              </p>
              {lastResult.overallScore != null && (
                <p className="text-xs text-gray-500 mt-0.5">{lastResult.overallScore}/10</p>
              )}
            </div>
          </div>
        )}

        {/* Primary free-text input */}
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
          <div className="px-4 pt-4 pb-2">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">
              What happened?
            </p>
            <div className="flex items-start gap-3">
              <textarea
                value={freeText}
                onChange={(e) => setFreeText(e.target.value)}
                placeholder={placeholder}
                rows={5}
                autoFocus
                className="flex-1 resize-none rounded-xl border border-gray-200 bg-gray-50/60 px-3.5 py-3 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/25 transition-all leading-relaxed"
              />
              {speech.supported && (
                <MicButton
                  isActive={speech.listening === 'freeText'}
                  onClick={() => speech.toggle('freeText', freeText, setFreeText)}
                />
              )}
            </div>
          </div>
          <div className="px-4 pb-3">
            <p className="text-[11px] text-gray-400 leading-relaxed">
              Speak freely — just tell aunty what you observed, how it felt, what surprised you.
            </p>
          </div>
        </div>

        {/* Optional accordion */}
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowOptional((v) => !v)}
            className="w-full flex items-center justify-between px-4 py-3.5 active:bg-gray-50 transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <svg viewBox="0 0 24 24" fill="none" stroke="#9b2335" strokeWidth={2} className="w-4 h-4 shrink-0">
                <path d="M12 5v14M5 12h14" strokeLinecap="round" />
              </svg>
              <span className="text-sm font-semibold text-gray-700">
                Update specific answers
                {anyAnswerFilled && (
                  <span className="ml-2 text-[10px] bg-accent/15 text-accent font-bold px-1.5 py-0.5 rounded-full">
                    edited
                  </span>
                )}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-gray-400">optional</span>
              <svg
                viewBox="0 0 24 24" fill="none" stroke="#9b9b9b" strokeWidth={2}
                className={['w-4 h-4 transition-transform duration-200', showOptional ? 'rotate-180' : ''].join(' ')}
              >
                <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </button>

          {showOptional && (
            <div className="border-t border-gray-100 px-4">
              <p className="text-xs text-gray-400 pt-3 pb-1">
                Leave blank unless something specific changed from last time.
              </p>

              <QRow num={1} label="Job or profession">
                <textarea
                  value={answers.q1} onChange={(e) => set('q1', e.target.value)}
                  placeholder="e.g. switched jobs, got promoted…"
                  rows={2}
                  className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50/60 px-3 py-2 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                />
              </QRow>

              <QRow num={2} label="How they described their ideal partner">
                <textarea
                  value={answers.q2} onChange={(e) => set('q2', e.target.value)}
                  placeholder="e.g. said something different this time…"
                  rows={2}
                  className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50/60 px-3 py-2 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                />
              </QRow>

              <QRow num={3} label="Parents mentioned more than twice?">
                <RadioGroup<Q3>
                  value={answers.q3}
                  options={[
                    { value: 'yes', label: 'Yes' },
                    { value: 'no', label: 'No' },
                    { value: 'multiple', label: 'Multiple times' },
                  ]}
                  onChange={(v) => set('q3', v)}
                />
              </QRow>

              <QRow num={4} label="Reaction to your career">
                <textarea
                  value={answers.q4} onChange={(e) => set('q4', e.target.value)}
                  placeholder="e.g. more supportive / still unsure…"
                  rows={2}
                  className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50/60 px-3 py-2 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                />
              </QRow>

              <QRow num={5} label="Conditions or expectations">
                <textarea
                  value={answers.q5} onChange={(e) => set('q5', e.target.value)}
                  placeholder="e.g. mentioned something new…"
                  rows={2}
                  className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50/60 px-3 py-2 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                />
              </QRow>

              <QRow num={6} label="Decision pace">
                <RadioGroup<Q6>
                  value={answers.q6}
                  options={[
                    { value: 'very_fast', label: 'Very fast' },
                    { value: 'normal', label: 'Normal' },
                    { value: 'slow', label: 'Slow' },
                  ]}
                  onChange={(v) => set('q6', v)}
                />
              </QRow>

              <QRow num={7} label="Financial openness">
                <RadioGroup<Q7>
                  value={answers.q7}
                  options={[
                    { value: 'yes', label: 'Yes' },
                    { value: 'no', label: 'No' },
                    { value: 'didnt_come_up', label: "Didn't come up" },
                  ]}
                  onChange={(v) => set('q7', v)}
                />
              </QRow>

              <QRow num={8} label="Past relationships">
                <textarea
                  value={answers.q8} onChange={(e) => set('q8', e.target.value)}
                  placeholder="e.g. opened up more / avoided the topic…"
                  rows={2}
                  className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50/60 px-3 py-2 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                />
              </QRow>

              <QRow num={9} label="Hobbies and interests">
                <textarea
                  value={answers.q9} onChange={(e) => set('q9', e.target.value)}
                  placeholder="e.g. revealed new interests…"
                  rows={2}
                  className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50/60 px-3 py-2 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                />
              </QRow>

              <QRow num={10} label="Gut feeling now">
                <textarea
                  value={answers.q10} onChange={(e) => set('q10', e.target.value)}
                  placeholder="e.g. feeling more / less certain…"
                  rows={2}
                  className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50/60 px-3 py-2 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                />
              </QRow>
            </div>
          )}
        </div>

        {/* Generate button */}
        <div className="pt-1 pb-8">
          <button
            type="button"
            onClick={handleGenerate}
            disabled={isGenerating}
            className="w-full py-4 rounded-2xl bg-primary text-surface font-bold text-base flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-transform disabled:opacity-70 disabled:active:scale-100"
          >
            {isGenerating ? (
              <>
                <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Aunty Ji is re-deliberating…
              </>
            ) : (
              <>
                Generate Updated Report
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="w-5 h-5">
                  <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </>
            )}
          </button>
          <p className="text-center text-xs text-gray-400 mt-2.5 leading-relaxed px-4">
            Aunty will combine this with everything she already knows about{' '}
            {prospectName ? <span className="font-medium text-gray-500">{prospectName}</span> : 'this prospect'}
          </p>
        </div>
      </div>

      {/* Speech error toast */}
      {speech.toast && (
        <div className="fixed bottom-24 left-4 right-4 z-50 pointer-events-none">
          <div className="bg-gray-900/90 text-white text-sm font-medium px-4 py-3 rounded-2xl text-center shadow-lg">
            {speech.toast}
          </div>
        </div>
      )}
    </div>
  )
}
