import { useState, useCallback } from 'react'
import Navigation, { type Tab } from './components/Navigation'
import Dashboard       from './components/Dashboard'
import EarTraining     from './components/EarTraining'
import VocalExercises  from './components/VocalExercises'
import VocalRange      from './components/VocalRange'
import RiffAndRun      from './components/RiffAndRun'
import AICoach         from './components/AICoach'
import ProgressTracker from './components/ProgressTracker'
import { useStore }    from './hooks/useStore'
import type { Session, VocalRange as VocalRangeType, AIMessage } from './types'

export default function App() {
  const [tab, setTab] = useState<Tab>('dashboard')
  const {
    state, addSession, updateVocalRange, addAIConversation,
    totalSessions, avgScore,
  } = useStore()

  const handleSession = useCallback((s: Session) => {
    addSession(s)
  }, [addSession])

  const handleVocalRange = useCallback((r: VocalRangeType) => {
    updateVocalRange(r)
  }, [updateVocalRange])

  const handleAIConversation = useCallback((msgs: AIMessage[]) => {
    addAIConversation(msgs)
  }, [addAIConversation])

  return (
    <div className="min-h-screen bg-surface flex">
      <Navigation active={tab} onChange={setTab} />

      {/* Main content */}
      <main className="flex-1 md:ml-56 pb-20 md:pb-0 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-4 py-6">
          {tab === 'dashboard' && (
            <Dashboard
              state={state}
              avgScore={avgScore}
              totalSessions={totalSessions}
              onNavigate={setTab}
            />
          )}
          {tab === 'ear' && (
            <EarTraining onSessionComplete={handleSession} />
          )}
          {tab === 'vocal' && (
            <VocalExercises onSessionComplete={handleSession} />
          )}
          {tab === 'range' && (
            <VocalRange
              currentRange={state.vocalRange}
              onRangeUpdate={handleVocalRange}
              onSessionComplete={handleSession}
            />
          )}
          {tab === 'riff' && (
            <RiffAndRun onSessionComplete={handleSession} />
          )}
          {tab === 'coach' && (
            <AICoach
              conversations={state.aiConversations}
              onConversationSaved={handleAIConversation}
            />
          )}
          {tab === 'progress' && (
            <ProgressTracker
              state={state}
              avgScore={avgScore}
              totalSessions={totalSessions}
            />
          )}
        </div>
      </main>
    </div>
  )
}
