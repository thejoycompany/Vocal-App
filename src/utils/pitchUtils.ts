/**
 * Autocorrelation-based pitch detector optimised for vocal range (80–1200 Hz).
 * Returns the detected fundamental frequency in Hz, or -1 if no clear pitch.
 */
export function autoCorrelate(buf: Float32Array<ArrayBuffer>, sampleRate: number): number {
  const SIZE = buf.length

  // RMS check – require audible signal
  let rms = 0
  for (let i = 0; i < SIZE; i++) rms += buf[i] * buf[i]
  rms = Math.sqrt(rms / SIZE)
  if (rms < 0.015) return -1

  // Zero-crossing trim to reduce noise
  let r1 = 0, r2 = SIZE - 1
  const THRESH = 0.2
  for (let i = 0; i < SIZE / 2; i++) {
    if (Math.abs(buf[i]) < THRESH) { r1 = i; break }
  }
  for (let i = 1; i < SIZE / 2; i++) {
    if (Math.abs(buf[SIZE - i]) < THRESH) { r2 = SIZE - i; break }
  }

  const trimmed = buf.slice(r1, r2)
  const len     = trimmed.length

  // Build autocorrelation array
  const c = new Float32Array(len) as Float32Array<ArrayBuffer>
  for (let tau = 0; tau < len; tau++) {
    for (let j = 0; j < len - tau; j++) {
      c[tau] += trimmed[j] * trimmed[j + tau]
    }
  }

  // Find first local minimum (skip past zero-lag peak)
  let d = 0
  while (d < len - 1 && c[d] > c[d + 1]) d++

  // Find global maximum after that minimum
  let maxVal = -1, maxPos = -1
  for (let i = d; i < len; i++) {
    if (c[i] > maxVal) { maxVal = c[i]; maxPos = i }
  }
  if (maxPos === -1 || maxPos < 2) return -1

  // Parabolic interpolation for sub-sample accuracy
  const x1 = c[maxPos - 1]
  const x2 = c[maxPos]
  const x3 = c[maxPos + 1] ?? 0
  const a  = (x1 + x3 - 2 * x2) / 2
  const b  = (x3 - x1) / 2
  let T0: number = maxPos
  if (a) T0 -= b / (2 * a)

  const freq = sampleRate / T0

  // Reject implausible fundamentals (outside comfortable human vocal range)
  if (freq < 70 || freq > 1300) return -1

  // Confidence check – correlation should be meaningful
  if (maxVal / c[0] < 0.2) return -1

  return freq
}

/**
 * Smooth a stream of pitch readings with a simple rolling average.
 * Maintains a circular buffer internally.
 */
export class PitchSmoother {
  private buf: number[] = []
  constructor(private readonly size: number = 5) {}

  push(freq: number): number {
    if (freq <= 0) return -1
    this.buf.push(freq)
    if (this.buf.length > this.size) this.buf.shift()
    const sum = this.buf.reduce((a, b) => a + b, 0)
    return sum / this.buf.length
  }

  reset() { this.buf = [] }
}
