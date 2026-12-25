import { Link } from 'react-router-dom'

const sections: { title: string; body: string[] }[] = [
  {
    title: 'What happens during a session',
    body: [
      'Voice sessions run over Agora’s real-time audio network. Your speech is transcribed in real time so the AI partner can respond.',
      'VoxMentor does not record or store your audio. If you turn on your camera, the video is shown only to you and is not sent to the AI or stored.',
      'We ask for your explicit consent before your first session. Without it, voice sessions cannot start.',
    ],
  },
  {
    title: 'What we store',
    body: [
      'Your account details (name, email) and learning preferences.',
      'Final transcripts of your sessions, your assessment reports, scores, goals and recommendations, stored in our PostgreSQL database.',
      'Usage records (for example session counts and duration) used to apply plan limits.',
    ],
  },
  {
    title: 'How transcripts are used',
    body: [
      'Transcripts are sent to Google Gemini to generate your feedback report and short corrections. They are used to provide the service to you; VoxMentor never uses them for advertising.',
      'Reports quote only what you said. We do not infer emotions or personality, and we do not score pronunciation from text.',
    ],
  },
  {
    title: 'Your controls',
    body: [
      'Delete all of your sessions, transcripts and reports at any time from Settings → Privacy.',
      'You can also delete your account, which removes your learning data and anonymises your account record.',
      'You can withdraw transcript consent at any time; new sessions will then be blocked until you consent again.',
    ],
  },
  {
    title: 'Security',
    body: [
      'Passwords are stored only as salted hashes. Sign-in uses short-lived access tokens with rotating refresh tokens.',
      'Secret keys for Agora and the AI provider are kept on our servers and never sent to your browser.',
      'Each session and its transcript are only accessible to the account that created it.',
    ],
  },
]

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">Privacy</p>
      <h1 className="mt-2 text-3xl font-bold">How VoxMentor handles your data</h1>
      <p className="mt-3 text-muted-foreground">
        A plain-language summary of what we collect and why. It describes how the product works today; it is not legal advice and is not a substitute for a full privacy policy.
      </p>
      <div className="mt-10 space-y-10">
        {sections.map((s) => (
          <section key={s.title} className="space-y-3">
            <h2 className="text-xl font-semibold">{s.title}</h2>
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
              {s.body.map((b) => <li key={b}>{b}</li>)}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-12 text-sm text-muted-foreground">
        Questions? Manage your data from <Link to="/settings?tab=privacy" className="font-semibold text-primary hover:underline">Settings → Privacy</Link> once signed in.
      </p>
    </div>
  )
}
