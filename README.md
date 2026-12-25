# VoxMentor AI: Web app

The React frontend for **VoxMentor AI**, a real-time voice tutor for language learning, IELTS Speaking practice and interview coaching, powered by Agora RTC, RTM and the Conversational AI Engine.

The backend, and the product and architecture docs, live in [VOXMentorAPI](https://github.com/yusbash03/VOXMentorAPI) (see `docs/`).

## Stack
React 19 · Vite 8 · TypeScript (strict) · Tailwind CSS v4 with shadcn-style components · Lucide · React Router · TanStack Query · Zustand · React Hook Form + Zod · Recharts · `agora-rtc-sdk-ng` · `agora-rtm` · `agora-agent-client-toolkit` · Vitest + React Testing Library.

## Getting started
```bash
npm install
cp .env.example .env.local      # VITE_API_BASE_URL=http://localhost:5080
npm run dev                     # http://localhost:5173
```
The API must be running (see the API README). The frontend needs **no secrets**: the Agora App ID and short-lived tokens are issued by the API for each session.

| Script | What it does |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | Typecheck (`tsc -b`) + production build to `dist/` |
| `npm test` | Vitest suite (no network, no Agora or Gemini needed) |
| `npm run lint` | oxlint |

## Structure
```
src/
  app/            providers, router
  components/     ui primitives (button, card, input, feedback, tabs, toast), brand, charts, shared bits
  layouts/        AppLayout (sidebar), PublicLayout, AuthLayout, route guards
  features/
    landing/ authentication/ onboarding/ dashboard/
    practice/            mode selection + configuration (shared form, zod schema)
    language-learning/ ielts/ interviews/   mode-specific configuration sections
    session/             live room: VoiceSessionController (RTC + RTM + toolkit), transcript, orb, live tips
    assessments/         completion page, assessment report
    analytics/           progress, session history
    subscriptions/ settings/ institutions/ administration/
  hooks/ services/ (http client, typed API) stores/ (auth, ui, live session) types/ utils/
```

## Pages
Landing · Login · Register · Forgot / Reset password · Verify email · Onboarding · Dashboard · Practice mode selection · Practice configuration · Live conversation room · Session completion · Assessment report · Learning progress · Session history · Subscription & billing · Profile & settings · Institution dashboard · Administration dashboard · Privacy.

## How the live room works
`src/features/session/voice-session.ts` is a framework-free controller exposed to React through `useSyncExternalStore`:

1. It reads the join payload from `POST /api/sessions` (or, after a reload, fetches the session and a fresh token).
2. It opens the microphone with echo cancellation, noise suppression and auto gain, then logs into RTM and subscribes to the channel.
3. It initialises `AgoraVoiceAI` (toolkit) for transcripts and agent state, joins RTC and publishes the microphone.
4. It shows the conversation as **live only once the agent's audio track is published**. If the agent never arrives, or leaves, it asks the API for the agent's status and shows a clear error. It never pretends the AI is there.
5. Only **finalised** turns are saved, batched every 4 s; partial transcripts are displayed but never sent. Pending lines are flushed with `keepalive` if the tab closes.
6. Tokens renew automatically for RTC and RTM. Interruption goes over RTM, with a REST fallback.

## Deploy to Vercel
1. Import the repository in Vercel. The framework preset is Vite, and `vercel.json` provides SPA rewrites and security headers.
2. Set the environment variable `VITE_API_BASE_URL=https://<your-api>.azurewebsites.net`.
3. Add the Vercel URL to the API's `Cors__AllowedOrigins__0` and `App__FrontendBaseUrl`.

Microphone access requires HTTPS, which Vercel provides (`localhost` is also allowed during development).

A Docker image is also available (`Dockerfile`, nginx), and it is used by the full-stack `docker-compose.yml` in [VOXMentorAPI](https://github.com/yusbash03/VOXMentorAPI#full-stack-with-docker-compose).
