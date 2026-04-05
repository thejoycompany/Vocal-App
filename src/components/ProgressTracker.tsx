import { useMemo } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell,
} from 'recharts'
import { Trophy, Flame, Target, Clock, TrendingUp, Music2, Ear, Mic2, Radio, Sparkles } from 'lucide-react'
import type { AppState, Session } from '../types'

interface Props {
  state: AppState
  avgScore: number
  totalSessions: number
}

const TYPE_ICON: Record<Session['type'], React.ReactNode> = {
  ear_training:    <Ear    size={14} />,
  vocal_exercise:  <Mic2   size={14} />,
  range_test:      <Radio  size={14} />,
  riff_run:        <Music2 size={14} />,
  ai_custom:       <Sparkles size={14} />,
}

const TYPE_COLOR: Record<Session['type'], string> = {
  ear_training:   '#3b82f6',
  vocal_exercise: '#22c55e',
  range_test:     '#f97316',
  riff_run:       '#ec4899',
  ai_custom:      '#8b5cf6',
}

const SCORE_COLOR = (score: number) =>
  score >= 80 ? '#22c55e' : score >= 60 ? '#eab308' : '#ef4444'

export default function ProgressTracker({ state, avgScore, totalSessions }: Props) {
  const sessions = state.sessions

  // Last 14 days accuracy trend
  const trendData = useMemo(() => {
    const now  = Date.now()
    const days: Record<string, { scores: number[]; date: string }> = {}
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now - i * 86400_000).toISOString().slice(0, 10)
      days[d] = { scores: [], date: d }
    }
    sessions.forEach(s => {
      const d = s.date.slice(0, 10)
      if (days[d]) days[d].scores.push(s.score)
    })
    return Object.values(days).map(({ date, scores }) => ({
      date:  date.slice(5), // MM-DD
      score: scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b) / scores.length) : null,
      count: scores.length,
    }))
  }, [sessions])

  // Session type breakdown
  const typeBreakdown = useMemo(() => {
    const counts: Partial<Record<Session['type'], number>> = {}
    sessions.forEach(s => { counts[s.type] = (counts[s.type] ?? 0) + 1 })
    return Object.entries(counts).map(([type, count]) => ({
      type: type as Session['type'],
      count,
      label: type.replace('_', ' '),
    }))
  }, [sessions])

  // Total practice time
  const totalMinutes = useMemo(
    () => Math.round(sessions.reduce((a, s) => a + s.duration, 0) / 60),
    [sessions],
  )

  if (totalSessions === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Progress</h1>
          <p className="text-gray-400 text-sm mt-1">Your vocal journey stats</p>
        </div>
        <div className="bg-surface-card rounded-2xl p-10 border border-surface-border text-center">
          <TrendingUp size={48} className="text-gray-600 mx-auto mb-3" />
          <div className="text-white font-semibold mb-1">No sessions yet</div>
          <div className="text-gray-400 text-sm">
            Complete ear training, vocal exercises, or a range test to see your progress here.
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Progress</h1>
        <p className="text-gray-400 text-sm mt-1">Your vocal journey stats</p>
      </div>

      {/* Overview stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { icon: <Trophy   size={20} className="text-yellow-400" />, val: `${avgScore}%`,     label: 'Avg Accuracy'  },
          { icon: <Flame    size={20} className="text-orange-400" />, val: state.streak,        label: 'Day Streak'    },
          { icon: <Target   size={20} className="text-brand-400"  />, val: totalSessions,       label: 'Sessions Done' },
          { icon: <Clock    size={20} className="text-green-400"  />, val: `${totalMinutes}m`, label: 'Practice Time' },
        ].map((s, i) => (
          <div key={i} className="bg-surface-card rounded-xl p-4 border border-surface-border text-center">
            <div className="flex justify-center mb-1">{s.icon}</div>
            <div className="text-xl font-bold text-white">{s.val}</div>
            <div className="text-xs text-gray-400">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Vocal range */}
      {state.vocalRange.lowest && state.vocalRange.highest && (
        <div className="bg-surface-card rounded-xl p-4 border border-surface-border">
          <div className="text-xs text-gray-400 uppercase font-semibold mb-2">Voice Type</div>
          <div className="flex items-end justify-between">
            <div>
              <div className="text-lg font-bold text-white">{state.vocalRange.voiceType}</div>
              <div className="text-sm text-gray-400">
                {state.vocalRange.lowest.fullName} – {state.vocalRange.highest.fullName}
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-brand-400">{state.vocalRange.semitones}</div>
              <div className="text-xs text-gray-500">semitones</div>
            </div>
          </div>
        </div>
      )}

      {/* Accuracy trend */}
      <div className="bg-surface-card rounded-xl p-4 border border-surface-border">
        <div className="text-sm font-semibold text-white mb-4">14-Day Accuracy Trend</div>
        <ResponsiveContainer width="100%" height={160}>
          <LineChart data={trendData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#252540" />
            <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 10 }} />
            <YAxis domain={[0, 100]} tick={{ fill: '#6b7280', fontSize: 10 }} />
            <Tooltip
              contentStyle={{ background: '#1a1a2e', border: '1px solid #2e2e50', borderRadius: 8 }}
              labelStyle={{ color: '#9ca3af' }}
              formatter={(v: number) => [`${v}%`, 'Score']}
            />
            <Line
              type="monotone"
              dataKey="score"
              stroke="#7c3aed"
              strokeWidth={2}
              dot={{ fill: '#7c3aed', r: 3 }}
              connectNulls
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Session type breakdown */}
      {typeBreakdown.length > 0 && (
        <div className="bg-surface-card rounded-xl p-4 border border-surface-border">
          <div className="text-sm font-semibold text-white mb-4">Sessions by Type</div>
          <ResponsiveContainer width="100%" height={120}>
            <BarChart data={typeBreakdown} margin={{ top: 0, right: 5, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#252540" />
              <XAxis dataKey="label" tick={{ fill: '#6b7280', fontSize: 10 }} />
              <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} />
              <Tooltip
                contentStyle={{ background: '#1a1a2e', border: '1px solid #2e2e50', borderRadius: 8 }}
                labelStyle={{ color: '#9ca3af' }}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {typeBreakdown.map((entry, i) => (
                  <Cell key={i} fill={TYPE_COLOR[entry.type]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Recent sessions list */}
      <div>
        <div className="text-sm font-semibold text-white mb-3">Session History</div>
        <div className="space-y-2">
          {sessions.slice(0, 20).map(s => (
            <div key={s.id}
              className="flex items-center justify-between bg-surface-card rounded-xl px-4 py-3 border border-surface-border">
              <div className="flex items-center gap-3">
                <div className="text-gray-400"
                  style={{ color: TYPE_COLOR[s.type] }}>
                  {TYPE_ICON[s.type]}
                </div>
                <div>
                  <div className="text-sm text-white font-medium">{s.label}</div>
                  <div className="text-xs text-gray-500">
                    {new Date(s.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    &nbsp;· {Math.round(s.duration / 60)}m
                  </div>
                </div>
              </div>
              <div className="font-bold text-sm"
                style={{ color: SCORE_COLOR(s.score) }}>
                {s.score}%
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
