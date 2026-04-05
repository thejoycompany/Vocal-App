import { midiToNote } from '../utils/musicUtils'
import type { MusicalNote } from '../types'

interface Props {
  fromMidi?: number    // default C3 = 48
  toMidi?:   number    // default C5 = 72
  highlight?: number[] // MIDI notes to highlight
  lowNote?:  MusicalNote | null
  highNote?: MusicalNote | null
}

const SHARPS = new Set([1, 3, 6, 8, 10]) // positions within octave that are sharps

function isSharp(midi: number): boolean {
  return SHARPS.has(midi % 12)
}

export default function PianoKeyboard({
  fromMidi = 48,
  toMidi   = 72,
  highlight = [],
  lowNote,
  highNote,
}: Props) {
  const allMidi: number[] = []
  for (let m = fromMidi; m <= toMidi; m++) allMidi.push(m)

  const whiteKeys = allMidi.filter(m => !isSharp(m))

  const rangeSet = new Set<number>()
  if (lowNote && highNote) {
    for (let m = lowNote.midi; m <= highNote.midi; m++) rangeSet.add(m)
  }

  function keyColor(midi: number): string {
    const isH  = highlight.includes(midi)
    const inR  = rangeSet.has(midi)
    const sharp = isSharp(midi)

    if (isH) return sharp ? '#a78bfa' : '#c4b5fd'
    if (inR) return sharp ? '#7c3aed' : '#ddd6fe'
    return sharp ? '#1e1e3a' : '#e2e8f0'
  }

  const wkWidth = Math.max(18, Math.floor(320 / whiteKeys.length))
  const bkWidth = Math.round(wkWidth * 0.6)

  // Build white key x positions
  const wkPositions: Record<number, number> = {}
  whiteKeys.forEach((m, i) => { wkPositions[m] = i * wkWidth })

  // Black keys: place relative to preceding white key
  function blackX(midi: number): number {
    const prevWhite = midi - 1
    const x = wkPositions[prevWhite] ?? 0
    return x + wkWidth - bkWidth / 2
  }

  const totalWidth = whiteKeys.length * wkWidth

  return (
    <div className="relative select-none overflow-x-auto">
      <svg
        width={totalWidth}
        height={80}
        className="block mx-auto"
        style={{ maxWidth: '100%' }}
      >
        {/* White keys */}
        {whiteKeys.map(m => (
          <rect
            key={m}
            x={wkPositions[m]}
            y={0}
            width={wkWidth - 1}
            height={78}
            rx={3}
            fill={keyColor(m)}
            stroke="#374151"
            strokeWidth={0.5}
          />
        ))}

        {/* Black keys */}
        {allMidi.filter(m => isSharp(m)).map(m => (
          <rect
            key={m}
            x={blackX(m)}
            y={0}
            width={bkWidth}
            height={50}
            rx={2}
            fill={keyColor(m)}
            stroke="#1f2937"
            strokeWidth={0.5}
          />
        ))}

        {/* Labels on C notes */}
        {whiteKeys.filter(m => m % 12 === 0).map(m => (
          <text
            key={`lbl-${m}`}
            x={wkPositions[m] + wkWidth / 2}
            y={76}
            textAnchor="middle"
            fontSize={9}
            fill="#6b7280"
          >
            {midiToNote(m).fullName}
          </text>
        ))}
      </svg>

      {/* Range legend */}
      {(lowNote || highNote) && (
        <div className="flex items-center gap-4 mt-2 justify-center text-xs text-gray-400">
          {lowNote  && <span>Low:  <strong className="text-purple-400">{lowNote.fullName}</strong></span>}
          {highNote && <span>High: <strong className="text-pink-400">{highNote.fullName}</strong></span>}
        </div>
      )}
    </div>
  )
}
