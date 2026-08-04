import { useNavigate } from 'react-router-dom'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-base font-bold text-primary mb-3">{title}</h2>
      <div className="space-y-2">{children}</div>
    </section>
  )
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-gray-600 leading-relaxed">{children}</p>
}

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-accent shrink-0" />
      <p className="text-sm text-gray-600 leading-relaxed">{children}</p>
    </div>
  )
}

export default function PrivacyPage() {
  const navigate = useNavigate()

  return (
    <div className="flex flex-col h-full bg-surface">
      <header className="flex items-center gap-3 px-4 pt-12 pb-4 bg-primary shrink-0">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center active:bg-white/20 transition-colors shrink-0"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="#faf8f3" strokeWidth={2.5} className="w-4 h-4">
            <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div>
          <p className="text-accent text-xs font-semibold tracking-widest uppercase">Legal</p>
          <h1 className="text-surface text-lg font-bold leading-tight">Privacy Policy</h1>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-6 pb-16 space-y-7">
        <P>
          RishtaCheck is built for you, not for advertisers. Here's a plain-English explanation of
          what data we collect and how we use it.
        </P>

        <div className="h-px bg-surface-dark" />

        <Section title="What we collect">
          <Bullet>
            <strong>Google account info</strong> — your name, email address, and profile photo,
            collected when you sign in with Google. Used only to identify your account.
          </Bullet>
          <Bullet>
            <strong>Prospect data</strong> — names, photos, and conversation answers you enter when
            checking a rishta. This data is yours and stays private.
          </Bullet>
          <Bullet>
            <strong>Preferences</strong> — the partner preferences you set (values, lifestyle,
            career, family). Used to personalise your AI analysis.
          </Bullet>
          <Bullet>
            <strong>Usage analytics</strong> — anonymous behavioural data via PostHog (e.g. which
            features you use, how often you open the app). No personally identifiable information is
            sent to PostHog.
          </Bullet>
        </Section>

        <div className="h-px bg-surface-dark" />

        <Section title="How we use it">
          <Bullet>
            To generate your AI-powered rishta analysis and scorecard.
          </Bullet>
          <Bullet>
            To save and display your prospects and score history across sessions.
          </Bullet>
          <Bullet>
            To personalise analysis based on your stated preferences.
          </Bullet>
          <Bullet>
            To understand how people use RishtaCheck so we can improve it.
          </Bullet>
        </Section>

        <div className="h-px bg-surface-dark" />

        <Section title="Your privacy">
          <Bullet>
            All prospect data is <strong>private</strong> — only you can see it when logged in.
          </Bullet>
          <Bullet>
            We <strong>never sell or share</strong> your personal data with third parties for
            advertising or any other commercial purpose.
          </Bullet>
          <Bullet>
            Data is stored securely on{' '}
            <strong>Convex cloud infrastructure</strong>, with encryption in transit and at rest.
          </Bullet>
          <Bullet>
            AI analysis is powered by Anthropic's Claude. Prospect details are sent to Anthropic's
            API to generate the scorecard and are not used to train their models.
          </Bullet>
        </Section>

        <div className="h-px bg-surface-dark" />

        <Section title="Deleting your data">
          <P>
            You can delete individual prospects directly from the app — open the prospect and tap
            "Delete prospect" at the bottom.
          </P>
          <P>
            To delete your account and all associated data, email us at{' '}
            <a
              href="mailto:buildwithrhea@gmail.com"
              className="text-primary font-medium underline underline-offset-2"
            >
              buildwithrhea@gmail.com
            </a>
            . We'll process your request within 7 days.
          </P>
        </Section>

        <div className="h-px bg-surface-dark" />

        <Section title="Contact">
          <P>Questions about privacy? Reach out:</P>
          <div className="mt-2 rounded-2xl bg-white border border-surface-dark px-4 py-4 space-y-2">
            <div className="flex items-center gap-2.5">
              <svg viewBox="0 0 24 24" fill="none" stroke="#9b2335" strokeWidth={1.5} className="w-4 h-4 shrink-0">
                <path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <a
                href="mailto:buildwithrhea@gmail.com"
                className="text-sm text-primary font-medium"
              >
                buildwithrhea@gmail.com
              </a>
            </div>
            <div className="flex items-center gap-2.5">
              <svg viewBox="0 0 24 24" fill="none" stroke="#9b2335" strokeWidth={1.5} className="w-4 h-4 shrink-0">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" />
                <path d="M12 6v6l4 2" strokeLinecap="round" />
              </svg>
              <span className="text-sm text-gray-600">rishtacheck-v2.vercel.app</span>
            </div>
          </div>
        </Section>

        <p className="text-xs text-gray-400 text-center pt-2">
          Last updated July 2026
        </p>
      </div>
    </div>
  )
}
