import { useState, useCallback, useRef } from 'react'
import { Mic, MicOff, ArrowDown, ArrowUp, CheckCircle2, RefreshCw } from 'lucide-react'
import PitchMeter from './PitchMeter'
import PianoKeyboard from './PianoKeyboard'
import { usePitchDetection } from '../hooks/usePitchDetection'
import { buildVocalRange } from '../utils/musicUtils'
import type { MusicalNote, VocalRange as VocalRangeType, Session } from '../types'

interface Props {
  currentRange: VocalRangeType
  onRangeUpdate:      (r: VocalRangeType) => void
  onSessionComplete:  (s: Session) => void
}

type Step = 'intro' | 'low' | 'high' | 'result'

const VOICE_TYPE_INFO: Record<string, { range: string; examples: string }> = {
  Bass:            { range: 'E2 – C4', examples: 'Barry White, Ray Charles' },
  Baritone:        { range: 'G2 – F4', examples: 'Elvis, Michael Bublé' },
  Tenor:           { range: 'A2 – A4', examples: 'Pavarotti, Bruno Mars' },
  'Counter-tenor': { range: 'C3 – C5', examples: 'David Daniels, Klaus Nomi' },
  Contralto:       { range: 'C3 – C5', examples: 'Nina Simone, Cher' },
  'Mezzo-soprano': { range: 'E3 – E5', examples: 'Beyoncé, Lady Gaga' },
  Soprano:         { range: 'G3 – G5', examples: 'Mariah Carey, Whitney Houston' },
  Unknown:         { range: 'Unknown', examples: 'Keep practicing!' },
}

export default function VocalRange({ currentRange, onRangeUpdate, onSessionComplete }: Props) {
  const [step,     setStep]     = useState<Step>('intro')
  const [lowest,   setLowest]   = useState<MusicalNote | null>(null)
  const [highest,  setHighest]  = useState<MusicalNote | null>(null)
  const [bestLow,  setBestLow]  = useState<MusicalNote | null>(null)
  const [bestHigh, setBestHigh] = useState<MusicalNote | null>(null)
  const startRef = useRef(Date.now())

  const { reading, isListening, error, start, stop } = usePitchDetection()

  // While recording low: track the lowest note heard
  const handleStartLow = useCallback(async () => {
    setBestLow(null)
    setLowest(null)
    await start()
    setStep('low')
  }, [start])

  const handleStopLow = useCallback(() => {
    stop()
    if (bestLow) setLowest(bestLow)
  }, [bestLow, stop])

  const handleStartHigh = useCallback(async () => {
    setBestHigh(null)
    setHighest(null)
    await start()
    setStep('high')
  }, [start])

  const handleStopHigh = useCallback(() => {
    stop()
    if (bestHigh) setHighest(bestHigh)
  }, [bestHigh, stop])

  // Track extremes while recording
  if (step === 'low' && reading?.note) {
    if (!bestLow || reading.note.midi < bestLow.midi) {
      setBestLow(reading.note)
    }
  }
  if (step === 'high' && reading?.note) {
    if (!bestHigh || reading.note.midi > bestHigh.midi) {
      setBestHigh(reading.note)
    }
  }

  const buildResult = useCallback(() => {
    const lo = lowest ?? bestLow
    const hi = highest ?? bestHigh
    const range = buildVocalRange(lo, hi)
    onRangeUpdate(range)
    const session: Session = {
      id:       crypto.randomUUID(),
      date:     new Date().toISOString(),
      type:     'range_test',
      label:    `Vocal Range Test – ${range.voiceType}`,
      score:    100,
      duration: Math.round((Date.now() - startRef.current) / 1000),
      attempts: [],
    }
    onSessionComplete(session)
    setStep('result')
  }, [bestHigh, bestLow, highest, lowest, onRangeUpdate, onSessionComplete])

  const reset = useCallback(() => {
    setStep('intro')
    setLowest(null)
    setHighest(null)
    setBestLow(null)
    setBestHigh(null)
    startRef.current = Date.now()
  }, [])

  const lo      = lowest ?? bestLow
  const hi      = highest ?? bestHigh
  const result  = currentRange
  const vtInfo  = VOICE_TYPE_INFO[result.voiceType] ?? VOICE_TYPE_INFO.Unknown

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Vocal Range</h1>
        <p className="text-gray-400 text-sm mt-1">Discover your voice type and expand your range</p>
      </div>

      {/* Current range card */}
      {result.lowest && result.highest && (
        <div className="bg-gradient-to-br from-brand-900/60 to-pink-900/40 rounded-2xl p-4 border border-brand-700/40">
          <div className="text-xs text-brand-300 mb-1 font-semibold">YOUR VOCAL RANGE</div>
          <div className="text-xl font-bold text-white mb-0.5">{result.voiceType}</div>
          <div className="text-sm text-gray-300">
            {result.lowest.fullName} – {result.highest.fullName} &nbsp;({result.semitones} semitones)
          </div>
          <div className="text-xs text-gray-400 mt-1">Like: {vtInfo.examples}</div>
        </div>
      )}

      <div className="bg-surface-card rounded-2xl p-6 border border-surface-border space-y-5">

        {/* Intro */}
        {step === 'intro' && (
          <div className="space-y-4">
            <div className="text-sm text-gray-300 leading-relaxed">
              This test will determine your <strong className="text-white">vocal range and voice type</strong>.
              You'll record your lowest comfortable note, then your highest.
              <br /><br />
              <strong className="text-brand-400">Tips:</strong>
              <ul className="list-disc list-inside text-gray-400 mt-1 space-y-1 text-xs">
                <li>Warm up first with the Lip Trill exercise</li>
                <li>For your low note: descend slowly without forcing</li>
                <li>For your high note: use falsetto/head voice freely</li>
                <li>Don't strain – your comfortable range is what matters</li>
              </ul>
            </div>
            <button
              onClick={() => { startRef.current = Date.now(); setStep('low') }}
              className="w-full bg-brand-600 hover:bg-brand-500 text-white font-semibold py-3 rounded-xl transition-colors"
            >
              Start Range Test
            </button>
          </div>
        )}

        {/* Low note recording */}
        {step === 'low' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-blue-400">
              <ArrowDown size={20} />
              <span className="font-semibold">Step 1: Record Your Lowest Note</span>
            </div>
            <p className="text-sm text-gray-400">
              Press Start, then sing/hum down to the lowest note you can reach comfortably.
              Hold it for 2–3 seconds.
            </p>
            <PitchMeter reading={reading} size="lg" />
            {bestLow && (
              <div className="text-center text-sm text-blue-300">
                Lowest detected: <strong className="text-white">{bestLow.fullName}</strong>
              </div>
            )}
            {!isListening ? (
              <button onClick={handleStartLow}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3 rounded-xl transition-colors">
                <Mic size={18} /> Start Recording Low Note
              </button>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-center gap-2 text-green-400 text-sm">
                  <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                  Listening…
                </div>
                <button onClick={handleStopLow}
                  className="w-full flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-500 text-white font-semibold py-3 rounded-xl transition-colors">
                  <MicOff size={16} /> Done – Next Step
                </button>
              </div>
            )}
            {!isListening && bestLow && (
              <button onClick={() => setStep('high')}
                className="w-full text-brand-400 hover:text-white text-sm py-2 transition-colors">
                Skip to high note →
              </button>
            )}
            {error && <div className="text-red-400 text-sm text-center">{error}</div>}
          </div>
        )}

        {/* High note recording */}
        {step === 'high' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-pink-400">
              <ArrowUp size={20} />
              <span className="font-semibold">Step 2: Record Your Highest Note</span>
            </div>
            <p className="text-sm text-gray-400">
              Press Start, then sing up to the highest note you can reach comfortably.
              Feel free to use falsetto or head voice.
            </p>
            <PitchMeter reading={reading} size="lg" />
            {bestHigh && (
              <div className="text-center text-sm text-pink-300">
                Highest detected: <strong className="text-white">{bestHigh.fullName}</strong>
              </div>
            )}
            {!isListening ? (
              <button onClick={handleStartHigh}
                className="w-full flex items-center justify-center gap-2 bg-pink-600 hover:bg-pink-500 text-white font-semibold py-3 rounded-xl transition-colors">
                <Mic size={18} /> Start Recording High Note
              </button>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-center gap-2 text-green-400 text-sm">
                  <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                  Listening…
                </div>
                <button onClick={handleStopHigh}
                  className="w-full flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-500 text-white font-semibold py-3 rounded-xl transition-colors">
                  <MicOff size={16} /> Done – See Results
                </button>
              </div>
            )}
            {!isListening && bestHigh && (
              <button onClick={buildResult}
                className="w-full bg-brand-600 hover:bg-brand-500 text-white font-semibold py-3 rounded-xl transition-colors">
                Calculate My Range →
              </button>
            )}
            {error && <div className="text-red-400 text-sm text-center">{error}</div>}
          </div>
        )}

        {/* Result */}
        {step === 'result' && result.lowest && result.highest && (
          <div className="space-y-5">
            <div className="text-center">
              <CheckCircle2 size={40} className="text-green-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-white">{result.voiceType}</div>
              <div className="text-gray-400">
                {result.lowest.fullName} – {result.highest.fullName} ({result.semitones} semitones)
              </div>
              <div className="text-sm text-gray-500 mt-1">Comparable to: {vtInfo.examples}</div>
            </div>

            {/* Piano keyboard visualization */}
            <PianoKeyboard
              fromMidi={Math.max(24, (result.lowest.midi) - 2)}
              toMidi={Math.min(96, (result.highest.midi) + 2)}
              lowNote={result.lowest}
              highNote={result.highest}
            />

            <button onClick={reset}
              className="w-full flex items-center justify-center gap-2 bg-surface-elevated hover:bg-surface-border text-white py-2.5 rounded-xl transition-colors text-sm">
              <RefreshCw size={14} /> Retake Test
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
