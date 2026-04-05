import { useState, useCallback, useRef, useEffect } from 'react'
import { Send, Sparkles, User, Bot, Loader2, RefreshCw } from 'lucide-react'
import type { AIMessage } from '../types'

interface Props {
  conversations: AIMessage[][]
  onConversationSaved: (msgs: AIMessage[]) => void
}

const SUGGESTIONS = [
  "I struggle to stay on pitch when I go above my break. Help me bridge my registers.",
  "My voice gets tired quickly. What exercises will build my stamina?",
  "I want to learn how to do R&B runs like Beyoncé. Where do I start?",
  "I sound nasally and want a warmer, rounder tone. What should I work on?",
  "I can't sing softly without going flat. How do I improve my soft singing?",
  "Design a 20-minute daily vocal workout for a beginner mezzo-soprano.",
  "I have trouble with high notes – they come out tight and strained.",
  "How do I develop more vibrato in my voice?",
]

function MarkdownContent({ text }: { text: string }) {
  // Render basic markdown: bold, headings, bullets
  const lines = text.split('\n')
  return (
    <div className="space-y-1 text-sm leading-relaxed">
      {lines.map((line, i) => {
        if (line.startsWith('### ')) return <h3 key={i} className="font-bold text-brand-300 text-base mt-3 mb-1">{line.slice(4)}</h3>
        if (line.startsWith('## '))  return <h2 key={i} className="font-bold text-white text-lg mt-3 mb-1">{line.slice(3)}</h2>
        if (line.startsWith('# '))   return <h1 key={i} className="font-bold text-white text-xl mt-3 mb-1">{line.slice(2)}</h1>
        if (line.startsWith('- ') || line.startsWith('* ')) {
          const content = line.slice(2)
          return <li key={i} className="ml-4 text-gray-300 list-disc">{renderInline(content)}</li>
        }
        if (/^\d+\. /.test(line)) {
          const content = line.replace(/^\d+\. /, '')
          return <li key={i} className="ml-4 text-gray-300 list-decimal">{renderInline(content)}</li>
        }
        if (line === '') return <div key={i} className="h-1" />
        return <p key={i} className="text-gray-300">{renderInline(line)}</p>
      })}
    </div>
  )
}

function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**'))
      return <strong key={i} className="text-white font-semibold">{part.slice(2, -2)}</strong>
    if (part.startsWith('*') && part.endsWith('*'))
      return <em key={i} className="italic text-gray-200">{part.slice(1, -1)}</em>
    return part
  })
}

export default function AICoach({ conversations, onConversationSaved }: Props) {
  const [messages, setMessages]     = useState<AIMessage[]>([])
  const [input,    setInput]        = useState('')
  const [loading,  setLoading]      = useState(false)
  const [error,    setError]        = useState<string | null>(null)
  const [streaming, setStreaming]   = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const abortRef  = useRef<AbortController | null>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streaming])

  const send = useCallback(async (text: string) => {
    if (!text.trim() || loading) return
    setError(null)

    const userMsg: AIMessage = { role: 'user', content: text, timestamp: Date.now() }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    setInput('')
    setLoading(true)
    setStreaming('')

    const apiMessages = newMessages.map(m => ({ role: m.role, content: m.content }))

    try {
      abortRef.current = new AbortController()
      const res = await fetch('/api/coach', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ messages: apiMessages }),
        signal:  abortRef.current.signal,
      })

      if (!res.ok) throw new Error(`Server error: ${res.status}`)

      const reader  = res.body!.getReader()
      const decoder = new TextDecoder()
      let   full    = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value)
        const lines = chunk.split('\n')
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6).trim()
          if (data === '[DONE]') break
          try {
            const parsed = JSON.parse(data)
            if (parsed.error) throw new Error(parsed.error)
            if (parsed.text) {
              full += parsed.text
              setStreaming(full)
            }
          } catch (e) {
            if ((e as Error).message !== 'JSON parse error') throw e
          }
        }
      }

      const assistantMsg: AIMessage = { role: 'assistant', content: full, timestamp: Date.now() }
      const finalMessages = [...newMessages, assistantMsg]
      setMessages(finalMessages)
      setStreaming('')
      onConversationSaved(finalMessages)
    } catch (err) {
      if ((err as Error).name === 'AbortError') return
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }, [loading, messages, onConversationSaved])

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault()
    send(input)
  }, [input, send])

  const newConversation = useCallback(() => {
    abortRef.current?.abort()
    setMessages([])
    setStreaming('')
    setError(null)
    setInput('')
  }, [])

  const isEmpty = messages.length === 0

  return (
    <div className="flex flex-col h-full space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">AI Vocal Coach</h1>
          <p className="text-gray-400 text-sm mt-1">Describe your vocal challenges – get custom exercises</p>
        </div>
        {!isEmpty && (
          <button onClick={newConversation}
            className="flex items-center gap-1.5 text-gray-400 hover:text-white text-sm border border-surface-border px-3 py-1.5 rounded-lg transition-colors">
            <RefreshCw size={13} /> New Chat
          </button>
        )}
      </div>

      {/* Chat area */}
      <div className="flex-1 bg-surface-card rounded-2xl border border-surface-border overflow-hidden flex flex-col">
        <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[300px] max-h-[55vh]">

          {/* Empty state */}
          {isEmpty && !loading && (
            <div className="h-full flex flex-col items-center justify-center py-8 text-center">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-brand-600 to-pink-600 flex items-center justify-center mb-4 shadow-xl shadow-brand-900/50">
                <Sparkles size={28} className="text-white" />
              </div>
              <h2 className="text-white font-semibold text-lg mb-2">Your AI Vocal Coach</h2>
              <p className="text-gray-400 text-sm max-w-sm mb-6">
                Describe any vocal challenge you're facing. I'll design personalized exercises, explain technique, and help you grow as a singer.
              </p>
              <div className="w-full space-y-2">
                {SUGGESTIONS.slice(0, 4).map((s, i) => (
                  <button key={i} onClick={() => send(s)}
                    className="w-full text-left text-sm bg-surface-elevated hover:bg-surface-border text-gray-300 hover:text-white px-4 py-3 rounded-xl transition-all border border-surface-border">
                    "{s}"
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Messages */}
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center ${
                msg.role === 'user' ? 'bg-brand-600' : 'bg-gradient-to-br from-pink-600 to-brand-600'
              }`}>
                {msg.role === 'user' ? <User size={15} className="text-white" /> : <Bot size={15} className="text-white" />}
              </div>
              <div className={`flex-1 max-w-[85%] rounded-2xl px-4 py-3 ${
                msg.role === 'user'
                  ? 'bg-brand-700/50 text-white text-sm'
                  : 'bg-surface-elevated'
              }`}>
                {msg.role === 'assistant'
                  ? <MarkdownContent text={msg.content} />
                  : msg.content
                }
              </div>
            </div>
          ))}

          {/* Streaming assistant message */}
          {streaming && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center bg-gradient-to-br from-pink-600 to-brand-600">
                <Bot size={15} className="text-white" />
              </div>
              <div className="flex-1 max-w-[85%] bg-surface-elevated rounded-2xl px-4 py-3">
                <MarkdownContent text={streaming} />
                <span className="inline-block w-1 h-4 bg-brand-400 animate-pulse ml-0.5" />
              </div>
            </div>
          )}

          {loading && !streaming && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-pink-600 to-brand-600 flex items-center justify-center">
                <Bot size={15} className="text-white" />
              </div>
              <div className="bg-surface-elevated rounded-2xl px-4 py-3 flex items-center gap-2">
                <Loader2 size={16} className="text-brand-400 animate-spin" />
                <span className="text-gray-400 text-sm">Designing your exercises…</span>
              </div>
            </div>
          )}

          {error && (
            <div className="text-red-400 text-sm bg-red-900/20 rounded-xl px-4 py-3 border border-red-900/30">
              {error}
              {error.includes('fetch') && (
                <div className="text-xs text-gray-500 mt-1">
                  Make sure the server is running: <code>npm run server</code>
                </div>
              )}
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="border-t border-surface-border p-3">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(e) } }}
              placeholder="Describe your vocal challenge or ask for exercises…"
              rows={2}
              className="flex-1 bg-surface-elevated text-white placeholder-gray-500 rounded-xl px-4 py-2.5 text-sm resize-none outline-none border border-surface-border focus:border-brand-500 transition-colors"
              disabled={loading}
            />
            <button type="submit" disabled={loading || !input.trim()}
              className="flex-shrink-0 w-10 h-10 self-end bg-brand-600 hover:bg-brand-500 disabled:opacity-40 text-white rounded-xl flex items-center justify-center transition-colors">
              <Send size={16} />
            </button>
          </form>
        </div>
      </div>

      {/* Past conversations */}
      {conversations.length > 0 && (
        <div>
          <div className="text-xs text-gray-500 uppercase font-semibold tracking-wider mb-2">Recent Conversations</div>
          <div className="space-y-2">
            {conversations.slice(0, 3).map((conv, i) => {
              const firstUser = conv.find(m => m.role === 'user')?.content ?? '…'
              return (
                <button key={i} onClick={() => setMessages(conv)}
                  className="w-full text-left bg-surface-card rounded-xl px-4 py-3 border border-surface-border hover:border-brand-500/40 transition-all">
                  <div className="text-sm text-gray-300 truncate">{firstUser}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{conv.length} messages</div>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
