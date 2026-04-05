import { useState, useEffect, useRef, useCallback } from 'react'
import { autoCorrelate, PitchSmoother } from '../utils/pitchUtils'
import { frequencyToNote } from '../utils/musicUtils'
import type { PitchReading } from '../types'

interface UsePitchDetection {
  reading: PitchReading | null
  isListening: boolean
  error: string | null
  start: () => Promise<void>
  stop: () => void
}

const SMOOTHER = new PitchSmoother(4)

export function usePitchDetection(): UsePitchDetection {
  const [reading, setReading]       = useState<PitchReading | null>(null)
  const [isListening, setListening] = useState(false)
  const [error, setError]           = useState<string | null>(null)

  const streamRef   = useRef<MediaStream | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const rafRef      = useRef<number>(0)
  const bufRef      = useRef<Float32Array<ArrayBuffer> | null>(null)

  const tick = useCallback(() => {
    const analyser = analyserRef.current
    const buf      = bufRef.current
    const ac       = audioCtxRef.current
    if (!analyser || !buf || !ac) return

    analyser.getFloatTimeDomainData(buf)
    const rawFreq  = autoCorrelate(buf, ac.sampleRate)
    const smoothed = SMOOTHER.push(rawFreq)

    if (smoothed > 0) {
      const result = frequencyToNote(smoothed)
      if (result) {
        setReading({
          frequency: smoothed,
          note:      result.note,
          cents:     result.cents,
          clarity:   1,
          timestamp: Date.now(),
        })
      }
    } else {
      setReading(null)
    }

    rafRef.current = requestAnimationFrame(tick)
  }, [])

  const start = useCallback(async () => {
    try {
      SMOOTHER.reset()
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      streamRef.current = stream

      const ac       = new AudioContext()
      const source   = ac.createMediaStreamSource(stream)
      const analyser = ac.createAnalyser()
      analyser.fftSize            = 2048
      analyser.smoothingTimeConstant = 0.1
      source.connect(analyser)

      audioCtxRef.current = ac
      analyserRef.current = analyser
      bufRef.current      = new Float32Array(analyser.fftSize)

      setListening(true)
      setError(null)
      rafRef.current = requestAnimationFrame(tick)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Microphone access denied'
      setError(msg)
    }
  }, [tick])

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach(t => t.stop())
    audioCtxRef.current?.close()
    streamRef.current   = null
    audioCtxRef.current = null
    analyserRef.current = null
    SMOOTHER.reset()
    setListening(false)
    setReading(null)
  }, [])

  // Clean up on unmount
  useEffect(() => () => {
    cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach(t => t.stop())
    audioCtxRef.current?.close()
  }, [])

  return { reading, isListening, error, start, stop }
}
