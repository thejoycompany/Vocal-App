// ─── Music / Pitch Types ───────────────────────────────────────────────────

export interface MusicalNote {
  name: string        // e.g. "C", "D#"
  octave: number      // 0–8
  fullName: string    // e.g. "C4", "D#4"
  frequency: number   // Hz
  midi: number        // 0–127
}

export interface PitchReading {
  frequency: number
  note: MusicalNote | null
  cents: number        // -50 to +50 cents from nearest semitone
  clarity: number      // 0–1 confidence
  timestamp: number    // ms
}

export type VoiceType =
  | 'Bass'
  | 'Baritone'
  | 'Tenor'
  | 'Counter-tenor'
  | 'Contralto'
  | 'Mezzo-soprano'
  | 'Soprano'
  | 'Unknown'

export interface VocalRange {
  lowest: MusicalNote | null
  highest: MusicalNote | null
  voiceType: VoiceType
  semitones: number
}

// ─── Session / Progress Types ──────────────────────────────────────────────

export type SessionType =
  | 'ear_training'
  | 'vocal_exercise'
  | 'range_test'
  | 'riff_run'
  | 'ai_custom'

export interface ExerciseAttempt {
  targetNote: MusicalNote
  sungFrequency: number
  centsOff: number
  score: number       // 0–100
}

export interface Session {
  id: string
  date: string        // ISO string
  type: SessionType
  label: string
  score: number       // 0–100 average
  duration: number    // seconds
  attempts: ExerciseAttempt[]
}

export interface Achievement {
  id: string
  label: string
  description: string
  icon: string
  unlockedAt: string | null
}

export interface AppState {
  sessions: Session[]
  vocalRange: VocalRange
  achievements: Achievement[]
  streak: number
  lastSessionDate: string | null
  aiConversations: AIMessage[][]
}

// ─── AI Coach Types ────────────────────────────────────────────────────────

export interface AIMessage {
  role: 'user' | 'assistant'
  content: string
  timestamp: number
}

// ─── Exercise Types ────────────────────────────────────────────────────────

export interface EarTrainingLevel {
  id: string
  label: string
  description: string
  notes: string[]       // note full names like "C4", "E4"
  intervals?: number[]  // semitones for interval training
}

export interface VocalExercise {
  id: string
  name: string
  category: 'warmup' | 'pitch' | 'agility' | 'range' | 'tone'
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  description: string
  instructions: string[]
  duration: number        // seconds
  noteSequence?: string[] // note full names to sing
  bpm?: number
}

export interface Riff {
  id: string
  name: string
  style: 'pop' | 'rnb' | 'gospel' | 'jazz' | 'classical' | 'scale'
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  description: string
  noteSequence: string[]   // note full names
  syllable: string          // "ah", "ee", "na", etc.
  bpm: number
  pattern: string           // human-readable pattern like "C D E F G"
}
