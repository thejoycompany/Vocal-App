import { Flame, Trophy, Music, Mic2, Radio, Sparkles, Music2, BarChart3, TrendingUp } from 'lucide-react'
import type { Tab } from './Navigation'
import type { AppState } from '../types'

interface Props {
  state: AppState
  avgScore: number
  totalSessions: number
  onNavigate: (t: Tab) => void
}

const QUICK_ACTIONS = [
  { tab: 'ear'      as Tab, label: 'Ear Training',    icon: <Music size={20} />,   color: 'from-blue-600 to-cyan-500',   desc: 'Test your pitch recognition' },
  { tab: 'vocal'    as Tab, label: 'Vocal Exercises',  icon: <Mic2 size={20} />,    color: 'from-green-600 to-emerald-500', desc: 'Warmup & scale exercises'   },
  { tab: 'range'    as Tab, label: 'Find My Range',    icon: <Radio size={20} />,   color: 'from-orange-600 to-amber-500', desc: 'Discover your voice type'   },
  { tab: 'riff'     as Tab, label: 'Riff & Run',       icon: <Music2 size={20} />,  color: 'from-pink-600 to-rose-500',   desc: 'Pop, gospel & jazz runs'    },
  { tab: 'coach'    as Tab, label: 'Ask AI Coach',     icon: <Sparkles size={20} />, color: 'from-purple-600 to-violet-500', desc: 'Custom exercises for you' },
  { tab: 'progress' as Tab, label: 'View Progress',    icon: <BarChart3 size={20} />, color: 'from-indigo-600 to-blue-500', desc: 'Track your improvements'  },
]

const TIPS = [
  'Hydrate well – drink room-temperature water before singing.',
  'Always warm up before jumping into hard exercises.',
  'Practice for 20 minutes daily rather than 3 hours once a week.',
  'Record yourself – your ear adjusts over time and recording reveals truth.',
  'Breath support is everything – sing from your diaphragm, not your throat.',
  'Relax your jaw and tongue – tension is the enemy of tone.',
  'If your voice is tired or hoarse, rest it completely.',
  'Listen to music in the genre you want to sing – internalize the style.',
]

export default function Dashboard({ state, avgScore, totalSessions, onNavigate }: Props) {
  const tip = TIPS[Math.floor(Date.now() / 86400_000) % TIPS.length]
  const hasRange = !!state.vocalRange.lowest && !!state.vocalRange.highest

  return (
    <div className="space-y-6">
      {/* Hero greeting */}
      <div className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-brand-800 via-brand-700 to-pink-800">
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'radial-gradient(circle at 70% 50%, #a78bfa 0%, transparent 60%)' }} />
        <h1 className="text-2xl font-bold text-white mb-1">Welcome to VocalAI</h1>
        <p className="text-brand-200 text-sm">Your personal AI-powered singing coach. Train smarter, sing better.</p>
        <button
          onClick={() => onNavigate('vocal')}
          className="mt-4 inline-flex items-center gap-2 bg-white text-brand-700 font-semibold px-4 py-2 rounded-full text-sm hover:bg-brand-50 transition-colors"
        >
          <Mic2 size={16} />
          Start Today's Practice
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-surface-card rounded-xl p-4 border border-surface-border text-center">
          <Flame size={22} className="text-orange-400 mx-auto mb-1" />
          <div className="text-2xl font-bold text-white">{state.streak}</div>
          <div className="text-xs text-gray-400">Day Streak</div>
        </div>
        <div className="bg-surface-card rounded-xl p-4 border border-surface-border text-center">
          <Trophy size={22} className="text-yellow-400 mx-auto mb-1" />
          <div className="text-2xl font-bold text-white">{avgScore}%</div>
          <div className="text-xs text-gray-400">Avg Score</div>
        </div>
        <div className="bg-surface-card rounded-xl p-4 border border-surface-border text-center">
          <TrendingUp size={22} className="text-green-400 mx-auto mb-1" />
          <div className="text-2xl font-bold text-white">{totalSessions}</div>
          <div className="text-xs text-gray-400">Sessions</div>
        </div>
      </div>

      {/* Vocal range banner */}
      {hasRange && (
        <div className="bg-surface-card rounded-xl p-4 border border-surface-border flex items-center justify-between">
          <div>
            <div className="text-xs text-gray-400 mb-1">Your Vocal Range</div>
            <div className="text-lg font-bold text-white">{state.vocalRange.voiceType}</div>
            <div className="text-sm text-gray-400">
              {state.vocalRange.lowest?.fullName} – {state.vocalRange.highest?.fullName}
              &nbsp;({state.vocalRange.semitones} semitones)
            </div>
          </div>
          <Radio size={32} className="text-brand-400 opacity-80" />
        </div>
      )}

      {/* Quick actions */}
      <div>
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">Quick Start</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {QUICK_ACTIONS.map(a => (
            <button
              key={a.tab}
              onClick={() => onNavigate(a.tab)}
              className="group relative overflow-hidden rounded-xl p-4 text-left bg-surface-card border border-surface-border hover:border-brand-500/50 transition-all hover:shadow-lg hover:shadow-brand-900/30"
            >
              <div className={`inline-flex p-2 rounded-lg bg-gradient-to-br ${a.color} mb-2 shadow-lg`}>
                <span className="text-white">{a.icon}</span>
              </div>
              <div className="font-medium text-white text-sm">{a.label}</div>
              <div className="text-xs text-gray-500 mt-0.5">{a.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Daily tip */}
      <div className="bg-surface-card rounded-xl p-4 border border-amber-900/30 flex gap-3">
        <div className="text-2xl">💡</div>
        <div>
          <div className="text-xs font-semibold text-amber-400 mb-1">Coach's Tip of the Day</div>
          <div className="text-sm text-gray-300">{tip}</div>
        </div>
      </div>

      {/* Recent sessions */}
      {state.sessions.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">Recent Activity</h2>
          <div className="space-y-2">
            {state.sessions.slice(0, 5).map(s => (
              <div key={s.id} className="flex items-center justify-between bg-surface-card rounded-lg px-4 py-3 border border-surface-border">
                <div>
                  <div className="text-sm font-medium text-white">{s.label}</div>
                  <div className="text-xs text-gray-500">
                    {new Date(s.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    &nbsp;· {Math.round(s.duration / 60)}m
                  </div>
                </div>
                <div className={`text-sm font-bold ${s.score >= 80 ? 'text-green-400' : s.score >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>
                  {s.score}%
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
