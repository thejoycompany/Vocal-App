import {
  LayoutDashboard, Ear, Mic2, BarChart3, Music2, Sparkles, Radio,
} from 'lucide-react'

export type Tab = 'dashboard' | 'ear' | 'vocal' | 'range' | 'riff' | 'coach' | 'progress'

interface Props {
  active: Tab
  onChange: (t: Tab) => void
}

const TABS: { id: Tab; label: string; icon: React.ReactNode; shortLabel: string }[] = [
  { id: 'dashboard', label: 'Home',       shortLabel: 'Home',     icon: <LayoutDashboard size={18} /> },
  { id: 'ear',       label: 'Ear Training',shortLabel: 'Ear',     icon: <Ear             size={18} /> },
  { id: 'vocal',     label: 'Vocal Exercises', shortLabel: 'Vocal', icon: <Mic2          size={18} /> },
  { id: 'range',     label: 'Vocal Range',shortLabel: 'Range',    icon: <Radio           size={18} /> },
  { id: 'riff',      label: 'Riff & Run', shortLabel: 'Riffs',    icon: <Music2          size={18} /> },
  { id: 'coach',     label: 'AI Coach',   shortLabel: 'Coach',    icon: <Sparkles        size={18} /> },
  { id: 'progress',  label: 'Progress',   shortLabel: 'Progress', icon: <BarChart3       size={18} /> },
]

export default function Navigation({ active, onChange }: Props) {
  return (
    <>
      {/* Sidebar – hidden on mobile */}
      <aside className="hidden md:flex flex-col w-56 bg-surface-card border-r border-surface-border p-4 gap-1 fixed top-0 left-0 h-full z-20">
        <div className="mb-6 px-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-pink-500 flex items-center justify-center">
              <Mic2 size={16} className="text-white" />
            </div>
            <span className="font-bold text-lg text-white tracking-tight">VocalAI</span>
          </div>
          <p className="text-xs text-gray-500 mt-1 px-1">Your personal voice coach</p>
        </div>

        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => onChange(t.id)}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
              active === t.id
                ? 'bg-brand-600 text-white shadow-lg shadow-brand-900/50'
                : 'text-gray-400 hover:text-white hover:bg-surface-elevated'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </aside>

      {/* Bottom nav – mobile only */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-20 bg-surface-card border-t border-surface-border flex items-center justify-around px-2 py-1">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => onChange(t.id)}
            className={`flex flex-col items-center gap-0.5 p-2 rounded-lg transition-all ${
              active === t.id ? 'text-brand-400' : 'text-gray-500'
            }`}
          >
            {t.icon}
            <span className="text-[10px]">{t.shortLabel}</span>
          </button>
        ))}
      </nav>
    </>
  )
}
