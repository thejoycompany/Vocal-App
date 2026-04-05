import { intonationColor } from '../utils/musicUtils'
import type { PitchReading } from '../types'

interface Props {
  reading: PitchReading | null
  size?: 'sm' | 'md' | 'lg'
}

export default function PitchMeter({ reading, size = 'md' }: Props) {
  const cents    = reading?.cents ?? 0
  const note     = reading?.note
  const hasReading = !!reading && !!note

  // Needle offset: cents maps -50..+50 → -100%..+100% of half-width
  const needlePercent = Math.max(-100, Math.min(100, (cents / 50) * 100))
  const color         = hasReading ? intonationColor(cents) : '#4b5563'

  const heights = { sm: 'h-24', md: 'h-36', lg: 'h-48' }
  const textSm  = { sm: 'text-2xl', md: 'text-4xl', lg: 'text-5xl' }

  return (
    <div className={`flex flex-col items-center gap-2 ${heights[size]} justify-center`}>
      {/* Note name */}
      <div className={`font-bold transition-all duration-150 ${textSm[size]}`}
        style={{ color }}>
        {hasReading ? note!.fullName : '–'}
      </div>

      {/* Cents label */}
      <div className="text-sm text-gray-400">
        {hasReading
          ? `${cents > 0 ? '+' : ''}${cents.toFixed(0)} cents`
          : 'Sing to detect pitch'}
      </div>

      {/* Tuner gauge */}
      <div className="relative w-full max-w-xs h-4 rounded-full overflow-hidden"
        style={{ background: 'linear-gradient(to right, #ef4444, #eab308, #22c55e, #eab308, #ef4444)' }}>

        {/* Center line */}
        <div className="absolute left-1/2 top-0 w-0.5 h-full bg-white/60 z-10" />

        {/* Needle */}
        <div
          className="absolute top-0 w-1 h-full rounded-full z-20 transition-all duration-100"
          style={{
            background: color,
            left: `calc(50% + ${needlePercent * 0.45}%)`,
            transform: 'translateX(-50%)',
            boxShadow: `0 0 6px ${color}`,
          }}
        />
      </div>

      {/* Frequency */}
      <div className="text-xs text-gray-500">
        {hasReading ? `${reading!.frequency.toFixed(1)} Hz` : ''}
      </div>
    </div>
  )
}
