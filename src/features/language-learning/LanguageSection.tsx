import { Coffee, Briefcase, Plane, GraduationCap, Presentation, BookA, SpellCheck, AudioLines, type LucideIcon } from 'lucide-react'
import type { UseFormReturn } from 'react-hook-form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, Input } from '@/components/ui/input'
import type { ConfigValues } from '@/features/practice/config-schema'
import { OptionCard } from '@/features/practice/OptionCard'
import type { LanguageScenario } from '@/types/api'
import { scenarioLabels } from '@/utils/labels'

const icons: Record<LanguageScenario, LucideIcon> = {
  Casual: Coffee, Business: Briefcase, Travel: Plane, Academic: GraduationCap, PublicSpeaking: Presentation,
  Vocabulary: BookA, Grammar: SpellCheck, Pronunciation: AudioLines,
}

export function LanguageSection({ form }: { form: UseFormReturn<ConfigValues> }) {
  const scenario = form.watch('scenario')
  return (
    <Card>
      <CardHeader>
        <CardTitle>Scenario</CardTitle>
        <CardDescription>Your tutor will role-play this situation and keep the conversation going.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {(Object.keys(scenarioLabels) as LanguageScenario[]).map((s) => {
            const Icon = icons[s]
            return (
              <OptionCard key={s} selected={scenario === s} onSelect={() => form.setValue('scenario', s, { shouldDirty: true })}
                icon={<Icon className="size-4 text-primary" />} title={scenarioLabels[s].label} description={scenarioLabels[s].description} />
            )
          })}
        </div>
        {scenario === 'Pronunciation' && (
          <p className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">
            Note: VoxMentor works from speech-to-text, so it cannot measure pronunciation accuracy or phonetics. In this mode the tutor focuses on clarity — it tells you when words were not understood and asks you to repeat them.
          </p>
        )}
        <Field label="Specific topic" optional hint="For example: “ordering at a restaurant in Lagos” or “talking about my new job”.">
          {(p) => <Input {...p} placeholder="Leave blank to let your tutor choose" {...form.register('topic')} />}
        </Field>
      </CardContent>
    </Card>
  )
}
