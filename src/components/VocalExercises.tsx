import { useState, useCallback, useEffect, useRef } from 'react'
import { Play, Square, Mic, MicOff, ChevronRight, CheckCircle2, Clock } from 'lucide-react'
import PitchMeter from './PitchMeter'
import { usePitchDetection } from '../hooks/usePitchDetection'
import { noteNameToNote, centsToScore } from '../utils/musicUtils'
import { playSequence, playNote } from '../utils/tonePlayer'
import { VOCAL_EXERCISES } from '../utils/exercises'
import type { Session, VocalExercise, ExerciseAttempt } from '../types'

interface Props {
  onSessionComplete: (s: Session) => void
}

type Category = VocalExercise['category'] | 'all'
const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'all',     label: 'All'         },
  { id: 'warmup',  label: '🌅 Warmup'   },
  { id: 'pitch',   label: '🎯 Pitch'    },
  { id: 'range',   label: '📐 Range'    },
  { id: 'agility', label: '⚡ Agility'  },
  { id: 'tone',    label: '🎨 Tone'     },
]

const DIFF_COLOR: Record<VocalExercise['difficulty'], string> = {
  beginner:     'text-green-400  bg-green-900/30',
  intermediate: 'text-yellow-400 bg-yellow-900/30',
  advanced:     'text-red-400    bg-red-900/30',
}

export default function VocalExercises({ onSessionComplete }: Props) {
  const [category, setCategory]     = useState<Category>('all')
  const [selected, setSelected]     = useState<VocalExercise | null>(null)
  const [phase,    setPhase]        = useState<'idle' | 'demo' | 'practice' | 'done'>('idle')
  const [elapsed,  setElapsed]      = useState(0)
  const [attempts, setAttempts]     = useState<ExerciseAttempt[]>([])
  const [stepIdx,  setStepIdx]      = useState(0)
  const timerRef  = useRef<ReturnType<typeof setInterval> | null>(null)
  const startRef  = useRef(Date.now())

  const { reading, isListening, error, start, stop } = usePitchDetection()

  const filtered = VOCAL_EXERCISES.filter(
    e => category === 'all' || e.category === category,
  )

  const startDemo = useCallback((ex: VocalExercise) => {
    setSelected(ex)
    setPhase('demo')
    setStepIdx(0)
    setAttempts([])
    setElapsed(0)
    if (ex.noteSequence) {
      const midis = ex.noteSequence.map(n => noteNameToNote(n).midi)
      playSequence(midis, ex.bpm ?? 70, 0.4)
    }
  }, [])

  const startPractice = useCallback(async () => {
    setPhase('practice')
    startRef.current = Date.now()
    await start()
    timerRef.current = setInterval(() => setElapsed(e => e + 1), 1000)
  }, [start])

  const stopPractice = useCallback(() => {
    stop()
    if (timerRef.current) clearInterval(timerRef.current)
    setPhase('done')
  }, [stop])

  // Sample pitch every 2 seconds during practice
  useEffect(() => {
    if (phase !== 'practice' || !selected?.noteSequence) return
    const interval = setInterval(() => {
      if (reading && selected.noteSequence) {
        const targetIdx = Math.min(
          Math.floor(elapsed / 2) % selected.noteSequence.length,
          selected.noteSequence.length - 1,
        )
        const target  = noteNameToNote(selected.noteSequence[targetIdx])
        const centsOff = reading.cents + (reading.note ? (reading.note.midi - target.midi) * 100 : 0)
        setAttempts(prev => [...prev, {
          targetNote:    target,
          sungFrequency: reading.frequency,
          centsOff,
          score:         centsToScore(Math.abs(centsOff)),
        }])
      }
    }, 2000)
    return () => clearInterval(interval)
  }, [phase, reading, selected, elapsed])

  const finishSession = useCallback(() => {
    if (!selected) return
    const avg = attempts.length > 0
      ? Math.round(attempts.reduce((a, b) => a + b.score, 0) / attempts.length)
      : 85 // credit for completing even without pitch data
    const session: Session = {
      id:       crypto.randomUUID(),
      date:     new Date().toISOString(),
      type:     'vocal_exercise',
      label:    `Vocal Exercise – ${selected.name}`,
      score:    avg,
      duration: Math.round((Date.now() - startRef.current) / 1000),
      attempts,
    }
    onSessionComplete(session)
    setPhase('idle')
    setSelected(null)
  }, [attempts, onSessionComplete, selected])

  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current)
  }, [])

  const playDemo = useCallback(() => {
    if (!selected?.noteSequence) return
    const midis = selected.noteSequence.map(n => noteNameToNote(n).midi)
    playSequence(midis, selected.bpm ?? 70, 0.4)
  }, [selected])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Vocal Exercises</h1>
        <p className="text-gray-400 text-sm mt-1">Strengthen your voice with targeted exercises</p>
      </div>

      {!selected && (
        <>
          {/* Category filter */}
          <div className="flex gap-2 flex-wrap">
            {CATEGORIES.map(c => (
              <button key={c.id} onClick={() => setCategory(c.id)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                  category === c.id
                    ? 'bg-brand-600 text-white'
                    : 'bg-surface-elevated text-gray-400 hover:text-white'
                }`}>
                {c.label}
              </button>
            ))}
          </div>

          {/* Exercise list */}
          <div className="space-y-3">
            {filtered.map(ex => (
              <button key={ex.id} onClick={() => startDemo(ex)}
                className="w-full text-left bg-surface-card rounded-xl p-4 border border-surface-border hover:border-brand-500/50 transition-all group">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="font-semibold text-white text-sm">{ex.name}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${DIFF_COLOR[ex.difficulty]}`}>
                        {ex.difficulty}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 line-clamp-2">{ex.description}</p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                      <span className="flex items-center gap-1"><Clock size={11} /> {ex.duration}s</span>
                      {ex.bpm && <span>♩ {ex.bpm} BPM</span>}
                    </div>
                  </div>
                  <ChevronRight size={18} className="text-gray-600 group-hover:text-brand-400 flex-shrink-0 mt-1 transition-colors" />
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      {/* Exercise detail */}
      {selected && (
        <div className="bg-surface-card rounded-2xl p-6 border border-surface-border space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white">{selected.name}</h2>
              <p className="text-sm text-gray-400">{selected.description}</p>
            </div>
            <button onClick={() => { stop(); setPhase('idle'); setSelected(null) }}
              className="text-gray-500 hover:text-white text-xs border border-surface-border px-3 py-1.5 rounded-lg transition-colors flex-shrink-0">
              ← Back
            </button>
          </div>

          {/* Demo phase */}
          {phase === 'demo' && (
            <div className="space-y-4">
              <div className="bg-surface-elevated rounded-xl p-4">
                <div className="text-xs font-semibold text-brand-400 uppercase mb-2">Instructions</div>
                <ol className="space-y-1.5">
                  {selected.instructions.map((ins, i) => (
                    <li key={i} className="text-sm text-gray-300 flex gap-2">
                      <span className="text-brand-500 font-bold flex-shrink-0">{i + 1}.</span>
                      {ins}
                    </li>
                  ))}
                </ol>
              </div>

              {selected.noteSequence && (
                <div className="bg-surface-elevated rounded-xl p-4">
                  <div className="text-xs font-semibold text-brand-400 uppercase mb-2">Note Pattern</div>
                  <div className="flex flex-wrap gap-2">
                    {selected.noteSequence.map((n, i) => (
                      <button key={i} onClick={() => playNote(noteNameToNote(n).midi, 0.6)}
                        className="px-2.5 py-1 bg-brand-800/50 text-brand-300 rounded-lg text-sm font-mono hover:bg-brand-700/60 transition-colors">
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                {selected.noteSequence && (
                  <button onClick={playDemo}
                    className="flex items-center gap-2 bg-surface-elevated hover:bg-surface-border text-white px-4 py-2.5 rounded-full text-sm transition-colors">
                    <Play size={14} /> Play Pattern
                  </button>
                )}
                <button onClick={startPractice}
                  className="flex-1 flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-500 text-white font-semibold py-2.5 rounded-full transition-colors">
                  <Mic size={16} /> Start Practice
                </button>
              </div>
            </div>
          )}

          {/* Practice phase */}
          {phase === 'practice' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5 text-green-400">
                  <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                  Recording
                </span>
                <span className="text-gray-400 flex items-center gap-1">
                  <Clock size={14} />
                  {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')} / {Math.floor(selected.duration / 60)}:{String(selected.duration % 60).padStart(2, '0')}
                </span>
              </div>

              <PitchMeter reading={reading} size="lg" />

              {isListening && (
                <div className="text-center text-xs text-gray-500">
                  Avg score this session: <span className="text-brand-400 font-semibold">
                    {attempts.length > 0
                      ? Math.round(attempts.reduce((a, b) => a + b.score, 0) / attempts.length)
                      : '–'}%
                  </span>
                </div>
              )}

              {error && <div className="text-red-400 text-sm text-center">{error}</div>}

              <button onClick={stopPractice}
                className="w-full flex items-center justify-center gap-2 bg-red-600/80 hover:bg-red-600 text-white font-semibold py-3 rounded-xl transition-colors">
                <Square size={16} /> Stop & Save
              </button>
            </div>
          )}

          {/* Done phase */}
          {phase === 'done' && (
            <div className="text-center space-y-4 py-2">
              <CheckCircle2 size={48} className="text-green-400 mx-auto" />
              <div>
                <div className="text-2xl font-bold text-white">
                  {attempts.length > 0
                    ? `${Math.round(attempts.reduce((a, b) => a + b.score, 0) / attempts.length)}%`
                    : 'Done!'}
                </div>
                <div className="text-gray-400 text-sm">Exercise complete – great work!</div>
              </div>
              <div className="flex gap-3 justify-center">
                <button onClick={finishSession}
                  className="bg-brand-600 hover:bg-brand-500 text-white font-semibold px-6 py-2.5 rounded-full transition-colors">
                  Save & Continue
                </button>
                <button onClick={() => startDemo(selected)}
                  className="bg-surface-elevated hover:bg-surface-border text-white px-6 py-2.5 rounded-full transition-colors">
                  Repeat
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
