import { useRef, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAction } from 'convex/react'
import posthog from 'posthog-js'
import { api } from '../../convex/_generated/api'
import { useState } from 'react'
import { useSpeechInput } from '../hooks/useSpeechInput'

type Q3Option = 'yes' | 'no' | 'multiple'
type Q6Option = 'very_fast' | 'normal' | 'slow'
type Q7Option = 'yes' | 'no' | 'didnt_come_up'

interface FormState {
  prospectName: string
  photoPreview: string | null
  q1: string
  q2: string
  q3: Q3Option | null
  q4: string
  q5: string
  q6: Q6Option | null
  q7: Q7Option | null
  q8: string
  q9: string
  q10: string
}

function MicButton({ isActive, onClick }: { isActive: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={isActive ? 'Stop recording' : 'Start recording'}
      onClick={onClick}
      className={[
        'w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 shrink-0 mt-1 relative',
        isActive ? 'bg-primary shadow-md' : 'bg-primary/10 active:scale-95',
      ].join(' ')}
    >
      {isActive && (
        <span className="absolute inset-0 rounded-full bg-primary/50 animate-ping" />
      )}
      {isActive ? (
        <span className="relative w-3 h-3 rounded-sm bg-surface" />
      ) : (
        <svg viewBox="0 0 24 24" fill="none" stroke="#9b2335" strokeWidth={2} className="w-4 h-4">
          <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" strokeLinecap="round" />
          <path d="M12 19v4" strokeLinecap="round" />
        </svg>
      )}
    </button>
  )
}

interface RadioGroupProps<T extends string> {
  value: T | null
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}

function RadioGroup<T extends string>({ value, options, onChange }: RadioGroupProps<T>) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={[
            'px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 border',
            value === opt.value
              ? 'bg-primary text-surface border-primary shadow-sm'
              : 'bg-white text-gray-600 border-surface-dark active:bg-surface-dim',
          ].join(' ')}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

function QCard({ num, label, children }: { num: number; label: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-surface-dark overflow-hidden">
      <div className="flex items-start gap-3 px-4 pt-4 pb-3">
        <span className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-[10px] font-bold text-surface shrink-0 mt-0.5">
          {num}
        </span>
        <p className="text-sm font-semibold text-gray-800 leading-snug">{label}</p>
      </div>
      <div className="px-4 pb-4">{children}</div>
    </div>
  )
}

function TextQ({
  value,
  onChange,
  placeholder,
  isRecording,
  micSupported,
  onMicToggle,
}: {
  value: string
  onChange: (v: string) => void
  placeholder: string
  isRecording: boolean
  micSupported: boolean
  onMicToggle: () => void
}) {
  return (
    <div className="flex items-start gap-2">
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={3}
        className="flex-1 resize-none rounded-xl border border-surface-dark bg-surface-dim/40 px-3 py-2.5 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/40 transition-all"
      />
      {micSupported && (
        <MicButton isActive={isRecording} onClick={onMicToggle} />
      )}
    </div>
  )
}

const DRAFT_KEY = 'rishtacheck_check_form_draft'

export default function CheckNewPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const isVoiceMode = searchParams.get('voice') === 'true'
  const fileInputRef = useRef<HTMLInputElement>(null)
  const generateCard = useAction(api.ai.generateCard)
  const [isGenerating, setIsGenerating] = useState(false)
  const speech = useSpeechInput()

  const [form, setForm] = useState<FormState>(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY)
      console.log('[CheckNewPage] localStorage read:', saved ? 'draft found' : 'no draft')
      if (saved) {
        const draft = JSON.parse(saved) as Partial<FormState>
        console.log('[CheckNewPage] restoring draft:', draft)
        return {
          prospectName: draft.prospectName ?? '',
          photoPreview: null,
          q1: draft.q1 ?? '', q2: draft.q2 ?? '', q3: draft.q3 ?? null,
          q4: draft.q4 ?? '', q5: draft.q5 ?? '', q6: draft.q6 ?? null,
          q7: draft.q7 ?? null, q8: draft.q8 ?? '', q9: draft.q9 ?? '', q10: draft.q10 ?? '',
        }
      }
    } catch (e) {
      console.error('[CheckNewPage] localStorage read error:', e)
    }
    return {
      prospectName: '',
      photoPreview: null,
      q1: '', q2: '', q3: null,
      q4: '', q5: '', q6: null,
      q7: null, q8: '', q9: '', q10: '',
    }
  })

  useEffect(() => {
    posthog.capture('form_started')
  }, [])

  useEffect(() => {
    try {
      const { photoPreview: _, ...draft } = form
      void _
      console.log('[CheckNewPage] saving draft to localStorage:', draft)
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
    } catch (e) {
      console.error('[CheckNewPage] localStorage write error:', e)
    }
  }, [form])

  const handleGenerate = async () => {
    setIsGenerating(true)
    posthog.capture('form_submitted', { hasName: !!form.prospectName })
    try {
      const { prospectId } = await generateCard({
        name: form.prospectName || undefined,
        photoPreview: form.photoPreview || undefined,
        formData: {
          q1: form.q1, q2: form.q2, q3: form.q3 ?? undefined,
          q4: form.q4, q5: form.q5, q6: form.q6 ?? undefined,
          q7: form.q7 ?? undefined, q8: form.q8, q9: form.q9, q10: form.q10,
        },
      })
      localStorage.removeItem(DRAFT_KEY)
      navigate(`/result/${prospectId}`)
    } catch {
      alert('Something went wrong. Please try again.')
      setIsGenerating(false)
    }
  }

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => set('photoPreview', (ev.target?.result as string) ?? null)
    reader.readAsDataURL(file)
  }

  return (
    <div className="flex flex-col h-full bg-surface">
      {/* Header */}
      <header className="flex items-center gap-3 px-4 pt-12 pb-4 bg-primary shrink-0">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center active:bg-white/20 transition-colors shrink-0"
          aria-label="Go back"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="#faf8f3" strokeWidth={2.5} className="w-4 h-4">
            <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-surface text-lg font-bold leading-tight">New Check</h1>
          {isVoiceMode && (
            <p className="text-accent text-xs font-medium mt-0.5">Voice mode — tap mic to record</p>
          )}
        </div>
      </header>

      {/* Voice mode banner */}
      {isVoiceMode && (
        <div className="bg-accent/10 border-b border-accent/20 px-5 py-2.5 flex items-center gap-2 shrink-0">
          <svg viewBox="0 0 24 24" fill="none" stroke="#c8972b" strokeWidth={2} className="w-4 h-4 shrink-0">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" strokeLinecap="round" />
          </svg>
          <p className="text-sm text-accent-dark font-medium">
            Answer what you can — all questions are optional
          </p>
        </div>
      )}

      {/* Scrollable form */}
      <div className="flex-1 overflow-y-auto px-4 py-5 space-y-3">
        {/* Who did you meet? */}
        <div className="bg-white rounded-2xl border border-surface-dark overflow-hidden">
          <div className="px-4 py-3 border-b border-surface-dark">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Who did you meet?</p>
          </div>
          <div className="px-4 py-4 space-y-3">
            <input
              type="text"
              value={form.prospectName}
              onChange={(e) => set('prospectName', e.target.value)}
              placeholder="Their name or nickname"
              className="w-full rounded-xl border border-surface-dark bg-surface-dim/40 px-3 py-2.5 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/40 transition-all"
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhoto}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2.5 text-sm text-gray-500 active:text-gray-700 transition-colors"
            >
              {form.photoPreview ? (
                <img
                  src={form.photoPreview}
                  alt="Prospect"
                  className="w-10 h-10 rounded-full object-cover border-2 border-accent/30"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-surface-dim border border-dashed border-surface-dark flex items-center justify-center">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth={1.5} className="w-4 h-4">
                    <path d="M12 5v14M5 12h14" strokeLinecap="round" />
                  </svg>
                </div>
              )}
              <span>{form.photoPreview ? 'Change photo' : 'Add a photo (optional)'}</span>
            </button>
          </div>
        </div>

        {/* Q1 */}
        <QCard num={1} label="What is their job or profession?">
          <TextQ
            value={form.q1}
            onChange={(v) => set('q1', v)}
            placeholder="e.g. software engineer at a fintech startup in Dubai..."
            isRecording={speech.listening === 'q1'}
            micSupported={speech.supported}
            onMicToggle={() => speech.toggle('q1', form.q1, (v) => set('q1', v))}
          />
        </QCard>

        {/* Q2 */}
        <QCard num={2} label="How did they describe their ideal partner?">
          <TextQ
            value={form.q2}
            onChange={(v) => set('q2', v)}
            placeholder="e.g. they want someone family-oriented and career-driven..."
            isRecording={speech.listening === 'q2'}
            micSupported={speech.supported}
            onMicToggle={() => speech.toggle('q2', form.q2, (v) => set('q2', v))}
          />
        </QCard>

        {/* Q3 — radio */}
        <QCard num={3} label="Did they mention their parents more than twice?">
          <RadioGroup<Q3Option>
            value={form.q3}
            options={[
              { value: 'yes', label: 'Yes' },
              { value: 'no', label: 'No' },
              { value: 'multiple', label: 'Multiple times' },
            ]}
            onChange={(v) => set('q3', v)}
          />
        </QCard>

        {/* Q4 */}
        <QCard num={4} label="What did they say about your career?">
          <TextQ
            value={form.q4}
            onChange={(v) => set('q4', v)}
            placeholder="e.g. they seemed supportive, asked thoughtful questions..."
            isRecording={speech.listening === 'q4'}
            micSupported={speech.supported}
            onMicToggle={() => speech.toggle('q4', form.q4, (v) => set('q4', v))}
          />
        </QCard>

        {/* Q5 */}
        <QCard num={5} label="Any conditions or expectations mentioned?">
          <TextQ
            value={form.q5}
            onChange={(v) => set('q5', v)}
            placeholder="e.g. must relocate, live with in-laws, stop working after marriage..."
            isRecording={speech.listening === 'q5'}
            micSupported={speech.supported}
            onMicToggle={() => speech.toggle('q5', form.q5, (v) => set('q5', v))}
          />
        </QCard>

        {/* Q6 — radio */}
        <QCard num={6} label="How quickly did they want to meet or decide?">
          <RadioGroup<Q6Option>
            value={form.q6}
            options={[
              { value: 'very_fast', label: 'Very fast' },
              { value: 'normal', label: 'Normal' },
              { value: 'slow', label: 'Taking it slow' },
            ]}
            onChange={(v) => set('q6', v)}
          />
        </QCard>

        {/* Q7 — radio */}
        <QCard num={7} label="Did they share financial details openly?">
          <RadioGroup<Q7Option>
            value={form.q7}
            options={[
              { value: 'yes', label: 'Yes' },
              { value: 'no', label: 'No' },
              { value: 'didnt_come_up', label: "Didn't come up" },
            ]}
            onChange={(v) => set('q7', v)}
          />
        </QCard>

        {/* Q8 */}
        <QCard num={8} label="How did they talk about past relationships?">
          <TextQ
            value={form.q8}
            onChange={(v) => set('q8', v)}
            placeholder="e.g. briefly mentioned an ex, seemed mature and unbothered..."
            isRecording={speech.listening === 'q8'}
            micSupported={speech.supported}
            onMicToggle={() => speech.toggle('q8', form.q8, (v) => set('q8', v))}
          />
        </QCard>

        {/* Q9 */}
        <QCard num={9} label="What are their hobbies and interests?">
          <TextQ
            value={form.q9}
            onChange={(v) => set('q9', v)}
            placeholder="e.g. into travel, cooking, cricket, reads a lot..."
            isRecording={speech.listening === 'q9'}
            micSupported={speech.supported}
            onMicToggle={() => speech.toggle('q9', form.q9, (v) => set('q9', v))}
          />
        </QCard>

        {/* Q10 */}
        <QCard num={10} label="What was your gut feeling after talking to them?">
          <TextQ
            value={form.q10}
            onChange={(v) => set('q10', v)}
            placeholder="e.g. conversation flowed naturally, felt comfortable, something felt off..."
            isRecording={speech.listening === 'q10'}
            micSupported={speech.supported}
            onMicToggle={() => speech.toggle('q10', form.q10, (v) => set('q10', v))}
          />
        </QCard>

        {/* Generate button */}
        <div className="pt-2 pb-8">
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
                Aunty Ji is deliberating…
              </>
            ) : (
              <>
                Generate My Card
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="w-5 h-5">
                  <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </>
            )}
          </button>
          <p className="text-center text-xs text-gray-400 mt-2.5">
            None of the above is mandatory — answer what you know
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
