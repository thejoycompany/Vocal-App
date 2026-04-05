import type { MusicalNote, VoiceType, VocalRange } from '../types'

// ─── Note table ────────────────────────────────────────────────────────────

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

// A4 = MIDI 69 = 440 Hz
const A4_FREQ  = 440
const A4_MIDI  = 69

export function midiToFrequency(midi: number): number {
  return A4_FREQ * Math.pow(2, (midi - A4_MIDI) / 12)
}

export function frequencyToMidi(freq: number): number {
  return 12 * Math.log2(freq / A4_FREQ) + A4_MIDI
}

export function midiToNote(midi: number): MusicalNote {
  const name   = NOTE_NAMES[midi % 12]
  const octave = Math.floor(midi / 12) - 1
  return {
    name,
    octave,
    fullName:  `${name}${octave}`,
    frequency: midiToFrequency(midi),
    midi,
  }
}

export function noteNameToMidi(fullName: string): number {
  const match = fullName.match(/^([A-G]#?)(-?\d)$/)
  if (!match) throw new Error(`Invalid note: ${fullName}`)
  const noteIndex = NOTE_NAMES.indexOf(match[1])
  const octave    = parseInt(match[2])
  return (octave + 1) * 12 + noteIndex
}

export function noteNameToNote(fullName: string): MusicalNote {
  return midiToNote(noteNameToMidi(fullName))
}

export function frequencyToNote(freq: number): { note: MusicalNote; cents: number } | null {
  if (freq <= 0) return null
  const midiFloat = frequencyToMidi(freq)
  const midiRound = Math.round(midiFloat)
  if (midiRound < 0 || midiRound > 127) return null
  const cents = (midiFloat - midiRound) * 100
  return { note: midiToNote(midiRound), cents }
}

// ─── Voice type classification ─────────────────────────────────────────────

export function classifyVoiceType(range: { lowest: MusicalNote | null; highest: MusicalNote | null }): VoiceType {
  if (!range.lowest || !range.highest) return 'Unknown'
  const lo = range.lowest.midi
  const hi = range.highest.midi

  // Ranges are approximate – allow ±2 semitones flexibility
  if (lo <= 36 && hi >= 60) return 'Bass'          // E2–C4
  if (lo <= 40 && hi >= 65) return 'Baritone'      // G2–F4
  if (lo <= 45 && hi >= 69) return 'Tenor'         // A2–A4
  if (lo <= 48 && hi >= 72) return 'Counter-tenor' // C3–C5
  if (lo <= 48 && hi >= 72) return 'Contralto'     // C3–C5
  if (lo <= 52 && hi >= 76) return 'Mezzo-soprano' // E3–E5
  if (lo <= 55 && hi >= 79) return 'Soprano'       // G3–G5
  return 'Unknown'
}

export function buildVocalRange(
  lowest: MusicalNote | null,
  highest: MusicalNote | null,
): VocalRange {
  const semitones = (lowest && highest) ? highest.midi - lowest.midi : 0
  return {
    lowest,
    highest,
    voiceType: classifyVoiceType({ lowest, highest }),
    semitones,
  }
}

// ─── Scale / chord utilities ───────────────────────────────────────────────

/** Returns note names for a major scale starting on rootMidi */
export function majorScale(rootMidi: number): MusicalNote[] {
  const steps = [0, 2, 4, 5, 7, 9, 11, 12]
  return steps.map(s => midiToNote(rootMidi + s))
}

/** Chromatic notes for a given octave range */
export function chromaticRange(fromMidi: number, toMidi: number): MusicalNote[] {
  const out: MusicalNote[] = []
  for (let m = fromMidi; m <= toMidi; m++) out.push(midiToNote(m))
  return out
}

// ─── Scoring ───────────────────────────────────────────────────────────────

/** Convert cents offset to a 0-100 score */
export function centsToScore(centsOff: number): number {
  const abs = Math.abs(centsOff)
  if (abs <= 5)  return 100
  if (abs <= 15) return 90
  if (abs <= 25) return 75
  if (abs <= 35) return 60
  if (abs <= 50) return 40
  return 20
}

export function intonationLabel(cents: number): string {
  const abs = Math.abs(cents)
  if (abs <= 5)  return 'Spot On!'
  if (abs <= 15) return cents > 0 ? 'Slightly Sharp' : 'Slightly Flat'
  if (abs <= 30) return cents > 0 ? 'Sharp'           : 'Flat'
  return cents > 0 ? 'Very Sharp' : 'Very Flat'
}

export function intonationColor(cents: number): string {
  const abs = Math.abs(cents)
  if (abs <= 5)  return '#22c55e'   // green
  if (abs <= 20) return '#eab308'   // yellow
  return '#ef4444'                  // red
}
