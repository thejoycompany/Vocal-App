import { midiToFrequency } from './musicUtils'

let ctx: AudioContext | null = null

function getCtx(): AudioContext {
  if (!ctx) ctx = new AudioContext()
  return ctx
}

/**
 * Play a single pitch for `durationSec` seconds with an ADSR-like envelope.
 * Optionally accepts a waveform type.
 */
export function playNote(
  midiOrFreq: number,
  durationSec = 1.0,
  volume      = 0.5,
  wave: OscillatorType = 'sine',
): void {
  const ac   = getCtx()
  const freq  = midiOrFreq > 20 && midiOrFreq < 130 ? midiToFrequency(midiOrFreq) : midiOrFreq

  const osc  = ac.createOscillator()
  const gain = ac.createGain()

  osc.connect(gain)
  gain.connect(ac.destination)

  osc.type      = wave
  osc.frequency.setValueAtTime(freq, ac.currentTime)

  // ADSR
  const attack  = 0.05
  const release = 0.15
  gain.gain.setValueAtTime(0, ac.currentTime)
  gain.gain.linearRampToValueAtTime(volume, ac.currentTime + attack)
  gain.gain.setValueAtTime(volume, ac.currentTime + durationSec - release)
  gain.gain.linearRampToValueAtTime(0, ac.currentTime + durationSec)

  osc.start(ac.currentTime)
  osc.stop(ac.currentTime + durationSec + 0.05)
}

/**
 * Play a sequence of MIDI notes at a given BPM.
 * Pass rest = -1 for a silence.
 */
export function playSequence(
  midiNotes: number[],
  bpm       = 80,
  volume    = 0.4,
  wave: OscillatorType = 'sine',
): void {
  const ac        = getCtx()
  const beatSec   = 60 / bpm
  const noteSec   = beatSec * 0.85  // slight staccato

  midiNotes.forEach((m, i) => {
    if (m < 0) return // rest
    const freq = midiToFrequency(m)
    const t0   = ac.currentTime + i * beatSec

    const osc  = ac.createOscillator()
    const gain = ac.createGain()
    osc.connect(gain)
    gain.connect(ac.destination)

    osc.type = wave
    osc.frequency.setValueAtTime(freq, t0)

    gain.gain.setValueAtTime(0, t0)
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.04)
    gain.gain.setValueAtTime(volume, t0 + noteSec - 0.1)
    gain.gain.linearRampToValueAtTime(0, t0 + noteSec)

    osc.start(t0)
    osc.stop(t0 + noteSec + 0.05)
  })
}

/** Play a metronome tick */
export function playClick(strong = false): void {
  const ac   = getCtx()
  const osc  = ac.createOscillator()
  const gain = ac.createGain()
  osc.connect(gain)
  gain.connect(ac.destination)
  osc.frequency.setValueAtTime(strong ? 1200 : 900, ac.currentTime)
  gain.gain.setValueAtTime(0.3, ac.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.06)
  osc.start(ac.currentTime)
  osc.stop(ac.currentTime + 0.07)
}

/** Resume AudioContext after user gesture */
export async function resumeAudio(): Promise<void> {
  if (ctx) await ctx.resume()
}
