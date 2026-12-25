import { Clock, Info } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const parts = [
  { n: 1, title: 'Introduction & interview', time: '4–5 min', text: 'Familiar topics: home, work or studies, hobbies.' },
  { n: 2, title: 'Long turn (cue card)', time: '3–4 min', text: '1 minute to prepare, then speak for up to 2 minutes.' },
  { n: 3, title: 'Discussion', time: '4–5 min', text: 'Abstract questions linked to the Part 2 topic.' },
]

export function IeltsSection() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>IELTS Speaking simulation</CardTitle>
        <CardDescription>The examiner follows the official three-part structure and stays neutral — no feedback until the end.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ol className="grid gap-3 sm:grid-cols-3">
          {parts.map((p) => (
            <li key={p.n} className="rounded-xl border p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="flex size-7 items-center justify-center rounded-full bg-chart-2/15 text-sm font-bold text-chart-2">{p.n}</span>
                <span className="flex items-center gap-1 text-xs text-muted-foreground"><Clock className="size-3" />{p.time}</span>
              </div>
              <p className="text-sm font-semibold">{p.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">{p.text}</p>
            </li>
          ))}
        </ol>
        <p className="flex gap-2 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          Your band is a practice estimate for Fluency & Coherence, Lexical Resource and Grammatical Range & Accuracy. Pronunciation cannot be scored from a transcript, so it is not included. This is not an official IELTS score.
        </p>
      </CardContent>
    </Card>
  )
}
