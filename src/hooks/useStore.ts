import { useState, useCallback, useEffect } from 'react'
import type { AppState, Session, VocalRange, AIMessage } from '../types'
import { buildVocalRange } from '../utils/musicUtils'

const STORAGE_KEY = 'vocalai_state'

const DEFAULT_STATE: AppState = {
  sessions:        [],
  vocalRange:      buildVocalRange(null, null),
  achievements:    [],
  streak:          0,
  lastSessionDate: null,
  aiConversations: [],
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return { ...DEFAULT_STATE, ...JSON.parse(raw) }
  } catch { /* ignore */ }
  return DEFAULT_STATE
}

function save(state: AppState) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch { /* ignore */ }
}

export function useStore() {
  const [state, setState] = useState<AppState>(load)

  // Persist on every state change
  useEffect(() => { save(state) }, [state])

  const addSession = useCallback((session: Session) => {
    setState(prev => {
      const today = new Date().toISOString().slice(0, 10)
      const prevDate = prev.lastSessionDate?.slice(0, 10)
      const streak = prevDate === today
        ? prev.streak
        : prevDate === new Date(Date.now() - 86400_000).toISOString().slice(0, 10)
          ? prev.streak + 1
          : 1
      return {
        ...prev,
        sessions:        [session, ...prev.sessions].slice(0, 500),
        streak,
        lastSessionDate: new Date().toISOString(),
      }
    })
  }, [])

  const updateVocalRange = useCallback((range: VocalRange) => {
    setState(prev => ({ ...prev, vocalRange: range }))
  }, [])

  const addAIConversation = useCallback((messages: AIMessage[]) => {
    setState(prev => ({
      ...prev,
      aiConversations: [messages, ...prev.aiConversations].slice(0, 20),
    }))
  }, [])

  const clearData = useCallback(() => {
    setState(DEFAULT_STATE)
  }, [])

  // Computed stats
  const totalSessions = state.sessions.length
  const avgScore = totalSessions > 0
    ? Math.round(state.sessions.reduce((a, s) => a + s.score, 0) / totalSessions)
    : 0
  const recentSessions = state.sessions.slice(0, 10)

  return {
    state,
    addSession,
    updateVocalRange,
    addAIConversation,
    clearData,
    totalSessions,
    avgScore,
    recentSessions,
  }
}
