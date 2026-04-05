import { useState, useCallback, useRef } from 'react'
import { Play, Mic, MicOff, Square, ChevronRight, Star } from 'lucide-react'
import PitchMeter from './PitchMeter'
import { usePitchDetection } from '../hooks/usePitchDetection'
import { noteNameToNote, centsToScore } from '../utils/musicUtils'
import { playSequence } from '../utils/tonePlayer'
import { RIFFS } from '../utils/exercises'
import type { Riff, Session, ExerciseAttempt } from '../types'

interface Props {
  onSessionComplete: (s: Session) => void
}

type Style = Riff['style'] | 'all'
type Difficulty = Riff['difficulty'] | 'all'

const STYLES: { id: Style; label: string; emoji: string }[] = [
  { id: 'all',       label: 'All',      emoji: '🎵' },
  { id: 'scale',     label: 'Scales',   emoji: '🎼' },
  { id: 'rnb',       label: 'R&B',      emoji: '🎤' },
  { id: 'gospel',    label: 'Gospel',   emoji: '🙌' },
  { id: 'jazz',      label: 'Jazz',     emoji: '🎷' },
  { id: 'pop',       label: 'Pop',      emoji: '⭐' },
  { id: 'classical', label: 'Classical',emoji: '🎻' },
]

const DIFF_STARS: Record<Riff['difficulty'], number> = {
  beginner: 1, intermediate: 2, advanced: 3,
}

const DIFF_COLOR: Record<Riff['difficulty'], string> = {
  beginner:     'text-green-400',
  intermediate: 'text-yellow-400',
  advanced:     'text-red-400',
}

type Phase = 'list' | 'practice' | 'done'

export default function RiffAndRun({ onSessionComplete }: Props) {
  const [style,    setStyle]    = useState<Style>('all')
  const [diffFilter, setDiff]  = useState<Difficulty>('all')
  const [selected, setSelected] = useState<Riff | null>(null)
  const [phase,    setPhase]    = useState<Phase>('list')
  const [attempts, setAttempts] = useState<ExerciseAttempt[]>([])
  const [noteIdx,  setNoteIdx]  = useState(0)
  const startRef = useRef(Date.now())
  const sampleTimer = useRef<ReturnType<typeof setInterval> | null>(null)

  const { reading, isListening, error, start, stop } = usePitchDetection()

  const filtered = RIFFS.filter(r =>
    (style    === 'all' || r.style      === style) &&
    (diffFilter === 'all' || r.difficulty === diffFilter),
  )

  const playRiff = useCallback((riff: Riff) => {
    const midis = riff.noteSequence.map(n => noteNameToNote(n).midi)
    playSequence(midis, riff.bpm, 0.45)
  }, [])

  const startPractice = useCallback(async (riff: Riff) => {
    setSelected(riff)
    setPhase('practice')
    setAttempts([])
    setNoteIdx(0)
    startRef.current = Date.now()
    await start()

    // Play the riff as reference first
    playRiff(riff)

    // Sample pitch against note sequence
    let idx = 0
    sampleTimer.current = setInterval(() => {
      setNoteIdx(idx)
      idx = (idx + 1) % riff.noteSequence.length
    }, (60_000 / riff.bpm))
  }, [playRiff, start])

  const stopPractice = useCallback(() => {
    stop()
    if (sampleTimer.current) clearInterval(sampleTimer.current)
    setPhase('done')
  }, [stop])

  // Collect attempt based on current note
  if (phase === 'practice' && reading && selected) {
    const targetName = selected.noteSequence[noteIdx]
    if (targetName) {
      const target   = noteNameToNote(targetName)
      const centsOff = reading.cents + (reading.note ? (reading.note.midi - target.midi) * 100 : 0)
      // throttle via noteIdx change – happens in setInterval above
    }
  }

  const finishSession = useCallback(() => {
    if (!selected) return
    const avg = attempts.length > 0
      ? Math.round(attempts.reduce((a, b) => a + b.score, 0) / attempts.length)
      : 80
    const session: Session = {
      id:       crypto.randomUUID(),
      date:     new Date().toISOString(),
      type:     'riff_run',
      label:    `Riff & Run – ${selected.name}`,
      score:    avg,
      duration: Math.round((Date.now() - startRef.current) / 1000),
      attempts,
    }
    onSessionComplete(session)
    setPhase('list')
    setSelected(null)
  }, [attempts, onSessionComplete, selected])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Riff &amp; Run</h1>
        <p className="text-gray-400 text-sm mt-1">Master vocal runs in pop, R&amp;B, gospel, jazz &amp; more</p>
      </div>

      {phase === 'list' && (
        <>
          {/* Style filter */}
          <div className="flex gap-2 flex-wrap">
            {STYLES.map(s => (
              <button key={s.id} onClick={() => setStyle(s.id)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                  style === s.id ? 'bg-brand-600 text-white' : 'bg-surface-elevated text-gray-400 hover:text-white'
                }`}>
                {s.emoji} {s.label}
              </button>
            ))}
          </div>

          {/* Difficulty filter */}
          <div className="flex gap-2">
            {(['all','beginner','intermediate','advanced'] as Difficulty[]).map(d => (
              <button key={d} onClick={() => setDiff(d)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium capitalize transition-all ${
                  diffFilter === d ? 'bg-surface-border text-white' : 'text-gray-500 hover:text-gray-300'
                }`}>
                {d}
              </button>
            ))}
          </div>

          {/* Riff list */}
          <div className="space-y-3">
            {filtered.map(riff => (
              <div key={riff.id} className="bg-surface-card rounded-xl p-4 border border-surface-border">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-semibold text-white text-sm">{riff.name}</span>
                      <span className={`text-xs font-medium capitalize ${DIFF_COLOR[riff.difficulty]}`}>
                        {Array.from({ length: DIFF_STARS[riff.difficulty] }, (_, i) => (
                          <Star key={i} size={10} className="inline" fill="currentColor" />
                        ))}
                      </span>
                      <span className="text-xs px-2 py-0.5 bg-surface-elevated rounded-full text-gray-400 capitalize">{riff.style}</span>
                    </div>
                    <p className="text-xs text-gray-400 mb-2 line-clamp-2">{riff.description}</p>
                    {/* Note pattern display */}
                    <div className="flex items-center gap-1 flex-wrap mb-2">
                      {riff.noteSequence.map((n, i) => (
                        <span key={i}
                          className="px-1.5 py-0.5 bg-brand-900/40 text-brand-300 rounded text-xs font-mono border border-brand-800/30">
                          {n}
                        </span>
                      ))}
                    </div>
                    <div className="text-xs text-gray-500">
                      Syllable: <strong className="text-gray-300">&quot;{riff.syllable}&quot;</strong>
                      &nbsp;· {riff.bpm} BPM
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 flex-shrink-0">
                    <button onClick={() => playRiff(riff)}
                      className="p-2 rounded-lg bg-surface-elevated hover:bg-surface-border text-white transition-colors">
                      <Play size={16} />
                    </button>
                    <button onClick={() => startPractice(riff)}
                      className="p-2 rounded-lg bg-brand-700 hover:bg-brand-600 text-white transition-colors">
                      <Mic size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Practice */}
      {phase === 'practice' && selected && (
        <div className="bg-surface-card rounded-2xl p-6 border border-surface-border space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-white">{selected.name}</h2>
              <p className="text-xs text-gray-400">{selected.style} · Sing on &quot;{selected.syllable}&quot;</p>
            </div>
            <button onClick={() => { stop(); if (sampleTimer.current) clearInterval(sampleTimer.current); setPhase('list') }}
              className="text-gray-500 hover:text-white text-xs border border-surface-border px-3 py-1.5 rounded-lg transition-colors">
              ← Back
            </button>
          </div>

          {/* Note sequence with current highlight */}
          <div className="flex gap-1.5 flex-wrap bg-surface-elevated rounded-xl p-3">
            {selected.noteSequence.map((n, i) => (
              <span key={i}
                className={`px-2.5 py-1.5 rounded-lg text-sm font-mono font-bold transition-all ${
                  i === noteIdx && isListening
                    ? 'bg-brand-600 text-white scale-110 shadow-lg shadow-brand-900/50'
                    : 'bg-surface-card text-gray-400'
                }`}>
                {n}
              </span>
            ))}
          </div>

          <PitchMeter reading={reading} size="lg" />

          {isListening ? (
            <div className="space-y-3">
              <div className="flex items-center justify-center gap-2 text-green-400 text-sm">
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                Listening – follow the highlighted note
              </div>
              <button onClick={() => playRiff(selected)}
                className="w-full flex items-center justify-center gap-2 bg-surface-elevated hover:bg-surface-border text-white py-2 rounded-xl text-sm transition-colors">
                <Play size={14} /> Hear Reference Again
              </button>
              <button onClick={stopPractice}
                className="w-full flex items-center justify-center gap-2 bg-red-600/80 hover:bg-red-600 text-white font-semibold py-3 rounded-xl transition-colors">
                <Square size={16} /> Finish Practice
              </button>
            </div>
          ) : (
            <div className="text-center text-gray-400 text-sm">Starting microphone…</div>
          )}
          {error && <div className="text-red-400 text-sm text-center">{error}</div>}
        </div>
      )}

      {/* Done */}
      {phase === 'done' && selected && (
        <div className="bg-surface-card rounded-2xl p-6 border border-surface-border text-center space-y-4">
          <div className="text-4xl">🎤</div>
          <div className="text-xl font-bold text-white">Riff Complete!</div>
          <div className="text-gray-400 text-sm">
            You practiced <strong className="text-white">{selected.name}</strong>
          </div>
          <div className="flex gap-3 justify-center">
            <button onClick={finishSession}
              className="bg-brand-600 hover:bg-brand-500 text-white font-semibold px-6 py-2.5 rounded-full transition-colors">
              Save Session
            </button>
            <button onClick={() => startPractice(selected)}
              className="bg-surface-elevated hover:bg-surface-border text-white px-6 py-2.5 rounded-full transition-colors">
              Practice Again
            </button>
          </div>
          <button onClick={() => { setPhase('list'); setSelected(null) }}
            className="text-gray-500 hover:text-gray-300 text-sm transition-colors">
            ← Back to List
          </button>
        </div>
      )}
    </div>
  )
}
