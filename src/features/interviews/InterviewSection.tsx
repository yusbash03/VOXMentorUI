import type { UseFormReturn } from 'react-hook-form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, Input, Select, Textarea } from '@/components/ui/input'
import type { ConfigValues } from '@/features/practice/config-schema'
import { OptionCard } from '@/features/practice/OptionCard'
import type { ExperienceLevel, InterviewDifficulty, InterviewType } from '@/types/api'
import { difficultyLabels, experienceLabels, interviewTypeLabels } from '@/utils/labels'

export function InterviewSection({ form, technicalAllowed }: { form: UseFormReturn<ConfigValues>; technicalAllowed: boolean }) {
  const type = form.watch('interviewType')
  const difficulty = form.watch('difficulty')
  const { errors } = form.formState
  return (
    <Card>
      <CardHeader>
        <CardTitle>Interview setup</CardTitle>
        <CardDescription>The interviewer tailors questions and follow-ups to the role and your experience.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {(Object.keys(interviewTypeLabels) as InterviewType[]).map((t) => {
            const locked = t === 'Technical' && !technicalAllowed
            return (
              <OptionCard key={t} selected={type === t} disabled={locked} locked={locked}
                onSelect={() => form.setValue('interviewType', t, { shouldDirty: true })}
                title={interviewTypeLabels[t].label} description={locked ? 'Available on Premium.' : interviewTypeLabels[t].description} />
            )
          })}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Job title" error={errors.jobTitle?.message}>
            {(p) => <Input {...p} placeholder="e.g. Graduate Software Engineer" {...form.register('jobTitle')} />}
          </Field>
          <Field label="Industry" optional>
            {(p) => <Input {...p} placeholder="e.g. Fintech" {...form.register('industry')} />}
          </Field>
          <Field label="Your experience">
            {(p) => (
              <Select {...p} {...form.register('experienceLevel')}>
                {(Object.keys(experienceLabels) as ExperienceLevel[]).map((e) => <option key={e} value={e}>{experienceLabels[e]}</option>)}
              </Select>
            )}
          </Field>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Difficulty</legend>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(difficultyLabels) as InterviewDifficulty[]).map((d) => (
                <OptionCard key={d} selected={difficulty === d} onSelect={() => form.setValue('difficulty', d)} title={difficultyLabels[d]} />
              ))}
            </div>
          </fieldset>
        </div>
        <Field label="Skills to probe" optional hint="Comma-separated, e.g. SQL, stakeholder management, React.">
          {(p) => <Input {...p} {...form.register('skills')} />}
        </Field>
        <Field label="Job description" optional error={errors.jobDescription?.message} hint="Paste the advert to get questions that match it. It is treated as reference material only.">
          {(p) => <Textarea {...p} rows={5} {...form.register('jobDescription')} />}
        </Field>
      </CardContent>
    </Card>
  )
}
