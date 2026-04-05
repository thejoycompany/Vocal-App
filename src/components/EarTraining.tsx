import { useState, useCallback, useRef } from 'react'
import { Play, Mic, MicOff, CheckCircle2, XCircle, RefreshCw } from 'lucide-react'
import PitchMeter from './PitchMeter'
import { usePitchDetection } from '../hooks/usePitchDetection'
import { noteNameToNote, centsToScore, intonationLabel } from '../utils/musicUtils'
import { playNote } from '../utils/tonePlayer'
import { EAR_LEVELS } from '../utils/exercises'
import type { ExerciseAttempt, Session, MusicalNote } from '../types'

interface Props {
  onSessionComplete: (s: Session) => void
}

type Phase = 'pick' | 'playing' | 'listening' | 'result'

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

export default function EarTraining({ onSessionComplete }: Props) {
  const [levelId, setLevelId] = useState(EAR_LEVELS[0].id)
  const [phase,    setPhase]    = useState<Phase>('pick')
  const [target,   setTarget]   = useState<MusicalNote | null>(null)
  const [attempts, setAttempts] = useState<ExerciseAttempt[]>([])
  const [lastAttempt, setLastAttempt] = useState<ExerciseAttempt | null>(null)
  const [roundCount, setRoundCount]   = useState(0)
  const startTime = useRef(Date.now())

  const { reading, isListening, error, start, stop } = usePitchDetection()

  const level = EAR_LEVELS.find(l => l.id === levelId)!

  const pickAndPlay = useCallback(() => {
    const noteName = randomFrom(level.notes)
    const note     = noteNameToNote(noteName)
    setTarget(note)
    setPhase('playing')
    playNote(note.midi, 1.5, 0.5)
    setTimeout(() => setPhase('listening'), 1800)
    startTime.current = Date.now()
  }, [level.notes])

  const handleStartListening = useCallback(async () => {
    await start()
  }, [start])

  const handleSubmit = useCallback(() => {
    if (!reading || !target) return
    stop()
    const centsOff = reading.cents + (reading.note ? (reading.note.midi - target.midi) * 100 : 0)
    const score    = centsToScore(Math.abs(centsOff))
    const attempt: ExerciseAttempt = {
      targetNote: target,
      sungFrequency: reading.frequency,
      centsOff,
      score,
    }
    setAttempts(prev => [...prev, attempt])
    setLastAttempt(attempt)
    setPhase('result')
    setRoundCount(c => c + 1)
  }, [reading, stop, target])

  const handleNext = useCallback(() => {
    setLastAttempt(null)
    pickAndPlay()
  }, [pickAndPlay])

  const handleFinish = useCallback(() => {
    const avg = attempts.length > 0
      ? Math.round(attempts.reduce((a, b) => a + b.score, 0) / attempts.length)
      : 0
    const session: Session = {
      id:       crypto.randomUUID(),
      date:     new Date().toISOString(),
      type:     'ear_training',
      label:    `Ear Training – ${level.label}`,
      score:    avg,
      duration: Math.round((Date.now() - startTime.current) / 1000),
      attempts,
    }
    onSessionComplete(session)
    setAttempts([])
    setRoundCount(0)
    setPhase('pick')
    setTarget(null)
  }, [attempts, level.label, onSessionComplete])

  const playAgain = useCallback(() => {
    if (target) playNote(target.midi, 1.5, 0.5)
  }, [target])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Ear Training</h1>
        <p className="text-gray-400 text-sm mt-1">Listen to a note, then match it with your voice</p>
      </div>

      {/* Level selector */}
      <div className="flex gap-2 flex-wrap">
        {EAR_LEVELS.map(l => (
          <button
            key={l.id}
            onClick={() => { setLevelId(l.id); setPhase('pick'); setAttempts([]); setRoundCount(0) }}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
              levelId === l.id
                ? 'bg-brand-600 text-white'
                : 'bg-surface-elevated text-gray-400 hover:text-white'
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>

      <div className="bg-surface-card rounded-2xl p-6 border border-surface-border">
        <div className="text-xs text-gray-400 mb-1">{level.description}</div>

        {/* Stats bar */}
        {roundCount > 0 && (
          <div className="flex gap-4 text-sm mb-4">
            <span className="text-gray-400">Round <strong className="text-white">{roundCount}</strong></span>
            <span className="text-gray-400">
              Avg score: <strong className="text-brand-400">
                {Math.round(attempts.reduce((a, b) => a + b.score, 0) / attempts.length)}%
              </strong>
            </span>
          </div>
        )}

        {/* Phase: pick */}
        {phase === 'pick' && (
          <div className="text-center py-8">
            <div className="text-gray-400 mb-6 text-sm">
              Press Play to hear a random note from <strong className="text-white">{level.label}</strong>,<br />
              then sing it back into your microphone.
            </div>
            <button
              onClick={pickAndPlay}
              className="inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-500 text-white font-semibold px-8 py-3 rounded-full transition-colors"
            >
              <Play size={20} />
              Play Note
            </button>
          </div>
        )}

        {/* Phase: playing */}
        {phase === 'playing' && (
          <div className="text-center py-8">
            <div className="text-4xl mb-4 animate-bounce-subtle">🎵</div>
            <div className="text-white font-medium">Playing note…</div>
            <div className="text-gray-400 text-sm">Listen carefully!</div>
          </div>
        )}

        {/* Phase: listening */}
        {phase === 'listening' && (
          <div className="space-y-4">
            <div className="text-center text-gray-400 text-sm">
              Sing the note you just heard. Press <strong className="text-white">Hear Again</strong> if needed.
            </div>

            <div className="flex gap-2 justify-center">
              <button onClick={playAgain}
                className="flex items-center gap-1.5 bg-surface-elevated hover:bg-surface-border text-white px-4 py-2 rounded-full text-sm transition-colors">
                <RefreshCw size={14} /> Hear Again
              </button>
            </div>

            <PitchMeter reading={reading} size="lg" />

            {!isListening ? (
              <button
                onClick={handleStartListening}
                className="w-full flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white font-semibold py-3 rounded-xl transition-colors"
              >
                <Mic size={20} /> Start Listening
              </button>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-center gap-2 text-green-400 text-sm">
                  <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                  Microphone active – sing your note!
                </div>
                <button
                  onClick={handleSubmit}
                  disabled={!reading}
                  className="w-full flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-40 text-white font-semibold py-3 rounded-xl transition-colors"
                >
                  Submit Answer
                </button>
                <button onClick={() => { stop(); setPhase('pick') }}
                  className="w-full flex items-center justify-center gap-1.5 text-gray-500 hover:text-gray-300 text-sm py-2 transition-colors">
                  <MicOff size={14} /> Cancel
                </button>
              </div>
            )}

            {error && <div className="text-red-400 text-sm text-center">{error}</div>}
          </div>
        )}

        {/* Phase: result */}
        {phase === 'result' && lastAttempt && (
          <div className="text-center space-y-4 py-4">
            {lastAttempt.score >= 80 ? (
              <CheckCircle2 size={48} className="text-green-400 mx-auto" />
            ) : (
              <XCircle size={48} className="text-red-400 mx-auto" />
            )}
            <div>
              <div className="text-3xl font-bold text-white">{lastAttempt.score}%</div>
              <div className="text-gray-400">{intonationLabel(lastAttempt.centsOff)}</div>
              <div className="text-sm text-gray-500 mt-1">
                Target: <strong className="text-white">{lastAttempt.targetNote.fullName}</strong>
                &nbsp;· Off by: {lastAttempt.centsOff > 0 ? '+' : ''}{lastAttempt.centsOff.toFixed(0)} cents
              </div>
            </div>
            <div className="flex gap-3 justify-center">
              <button onClick={handleNext}
                className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 text-white font-semibold px-6 py-2.5 rounded-full transition-colors">
                <Play size={16} /> Next Note
              </button>
              {roundCount >= 3 && (
                <button onClick={handleFinish}
                  className="flex items-center gap-2 bg-surface-elevated hover:bg-surface-border text-white font-semibold px-6 py-2.5 rounded-full transition-colors">
                  Finish Session
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
