import { z } from 'zod'
import type { CreateSessionRequest, PracticeMode } from '@/types/api'

export const configSchema = z.object({
  scenario: z.enum(['Casual', 'Business', 'Travel', 'Academic', 'PublicSpeaking', 'Vocabulary', 'Grammar', 'Pronunciation']),
  language: z.string().min(2),
  level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
  topic: z.string().max(200, 'Keep the topic under 200 characters.').optional(),
  personality: z.enum(['Friendly', 'Professional', 'Encouraging', 'Challenging', 'Humorous']),
  correctionIntensity: z.enum(['Gentle', 'Balanced', 'Detailed']),
  durationMinutes: z.number().int().min(2).max(60),
  videoEnabled: z.boolean(),
  interviewType: z.enum(['Hr', 'Behavioral', 'Technical', 'Leadership', 'Graduate', 'Internship', 'General']),
  jobTitle: z.string().max(120, 'Keep the job title under 120 characters.'),
  industry: z.string().max(120).optional(),
  experienceLevel: z.enum(['Student', 'Entry', 'Mid', 'Senior', 'Lead']),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  skills: z.string().optional(),
  jobDescription: z.string().max(6000, 'Job descriptions are limited to 6,000 characters.').optional(),
})

export type ConfigValues = z.infer<typeof configSchema>

export function schemaFor(mode: PracticeMode) {
  return configSchema.superRefine((v, ctx) => {
    if (mode === 'Interview' && !v.jobTitle.trim()) ctx.addIssue({ code: 'custom', path: ['jobTitle'], message: 'Enter the role you are interviewing for.' })
    if (mode === 'Ielts' && !v.language.toLowerCase().startsWith('en')) ctx.addIssue({ code: 'custom', path: ['language'], message: 'IELTS is only available in English.' })
  })
}

export function toRequest(mode: PracticeMode, v: ConfigValues): CreateSessionRequest {
  return {
    mode,
    scenario: mode === 'Language' ? v.scenario : null,
    interview: mode === 'Interview' ? {
      type: v.interviewType,
      jobTitle: v.jobTitle.trim(),
      industry: v.industry?.trim() || null,
      experienceLevel: v.experienceLevel,
      difficulty: v.difficulty,
      skills: (v.skills ?? '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 12),
      jobDescription: v.jobDescription?.trim() || null,
    } : null,
    language: v.language,
    level: v.level,
    topic: v.topic?.trim() || null,
    personality: v.personality,
    correctionIntensity: v.correctionIntensity,
    durationMinutes: v.durationMinutes,
    videoEnabled: v.videoEnabled,
  }
}
