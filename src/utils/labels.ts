import type { AiPersonality, CorrectionIntensity, ExperienceLevel, InterviewDifficulty, InterviewType, LanguageScenario, PracticeMode, ProficiencyLevel } from '@/types/api'

export const modeLabels: Record<PracticeMode, string> = {
  Language: 'Everyday language',
  Ielts: 'IELTS Speaking',
  Interview: 'Interview practice',
}

export const scenarioLabels: Record<LanguageScenario, { label: string; description: string }> = {
  Casual: { label: 'Casual conversation', description: 'Chat about your day, hobbies, food and plans.' },
  Business: { label: 'Business communication', description: 'Meetings, updates, negotiations and small talk at work.' },
  Travel: { label: 'Travel', description: 'Airports, hotels, directions, restaurants and emergencies.' },
  Academic: { label: 'Academic discussion', description: 'Discuss ideas, defend opinions and summarise topics.' },
  PublicSpeaking: { label: 'Public speaking', description: 'Structure and deliver a short talk, then take questions.' },
  Vocabulary: { label: 'Vocabulary builder', description: 'Learn and use new words in context.' },
  Grammar: { label: 'Grammar focus', description: 'Practise specific structures through guided conversation.' },
  Pronunciation: { label: 'Clear speaking', description: 'Speak clearly and naturally; the tutor flags words it could not understand.' },
}

export const interviewTypeLabels: Record<InterviewType, { label: string; description: string }> = {
  Hr: { label: 'HR screening', description: 'Motivation, background, salary expectations and fit.' },
  Behavioral: { label: 'Behavioural', description: 'Past situations answered with the STAR method.' },
  Technical: { label: 'Technical', description: 'Role-specific knowledge and problem solving.' },
  Leadership: { label: 'Leadership', description: 'Leading teams, conflict, decisions and strategy.' },
  Graduate: { label: 'Graduate scheme', description: 'Potential, studies, projects and ambitions.' },
  Internship: { label: 'Internship', description: 'Eagerness to learn, coursework and teamwork.' },
  General: { label: 'General interview', description: 'A balanced mix of common questions.' },
}

export const levelLabels: Record<ProficiencyLevel, string> = {
  A1: 'A1 · Beginner',
  A2: 'A2 · Elementary',
  B1: 'B1 · Intermediate',
  B2: 'B2 · Upper intermediate',
  C1: 'C1 · Advanced',
  C2: 'C2 · Proficient',
}

export const personalityLabels: Record<AiPersonality, string> = {
  Friendly: 'Friendly',
  Professional: 'Professional',
  Encouraging: 'Encouraging',
  Challenging: 'Challenging',
  Humorous: 'Light-hearted',
}

export const correctionLabels: Record<CorrectionIntensity, { label: string; description: string }> = {
  Gentle: { label: 'Gentle', description: 'Only corrects mistakes that block understanding.' },
  Balanced: { label: 'Balanced', description: 'Corrects important mistakes without interrupting the flow.' },
  Detailed: { label: 'Detailed', description: 'Corrects most mistakes and explains why.' },
}

export const difficultyLabels: Record<InterviewDifficulty, string> = { Easy: 'Easy', Medium: 'Medium', Hard: 'Hard' }
export const experienceLabels: Record<ExperienceLevel, string> = {
  Student: 'Student', Entry: 'Entry level', Mid: 'Mid level', Senior: 'Senior', Lead: 'Lead / manager',
}

export const skillLabels: Record<string, string> = {
  fluency: 'Fluency',
  grammar: 'Grammar',
  vocabulary: 'Vocabulary',
  coherence: 'Coherence',
  pronunciation: 'Pronunciation',
  communication: 'Communication',
  relevance: 'Relevance',
  clarity: 'Clarity',
  confidence_indicators: 'Confidence indicators',
  technical_knowledge: 'Technical knowledge',
  star_structure: 'STAR structure',
  overall: 'Overall',
}

export const skillLabel = (key: string) => skillLabels[key] ?? key.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
