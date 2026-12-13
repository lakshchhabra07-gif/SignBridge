import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Hand,
  Keyboard,
  Mic,
  History as HistoryIcon,
  Star,
  Settings as SettingsIcon,
  ChevronDown,
  SlidersHorizontal,
} from 'lucide-react'
import { useSignBridge } from '../../store/useSignBridge'
import { SignToText } from './SignToText'
import { TextToSign } from './TextToSign'
import { VoiceToSign } from './VoiceToSign'
import { HistoryPanel } from './HistoryPanel'
import { SavedPhrases } from './SavedPhrases'
import { GestureCalibrationPanel } from './GestureCalibrationPanel'

const BASE_MODES = [
  {
    key: 'sign-to-text',
    label: 'Sign to Text',
    icon: Hand,
    description: 'Show a sign to your camera — SignBridge will read it out loud.',
  },
  {
    key: 'text-to-sign',
    label: 'Text to Sign',
    icon: Keyboard,
    description: 'Type a phrase and have it spoken aloud.',
  },
  {
    key: 'voice-to-sign',
    label: 'Voice to Sign',
    icon: Mic,
    description: 'Speak into your microphone instead of typing.',
  },
  {
    key: 'saved',
    label: 'Saved Phrases',
    icon: Star,
    description: 'Quick access to phrases you use often.',
  },
  {
    key: 'history',
    label: 'History',
    icon: HistoryIcon,
    description: 'Everything translated so far in this session.',
  },
]

const MODES = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('developer') === '1'
  ? [
      ...BASE_MODES,
      {
        key: 'gesture-calibration',
        label: 'Gesture Calibration',
        icon: SlidersHorizontal,
        description: 'Developer-only static and temporal movement testing; captured samples stay local.',
      },
    ]
  : BASE_MODES

export function TranslatorApp() {
  const setView = useSignBridge((s) => s.setView)
  const translatorMode = useSignBridge((s) => s.translatorMode)
  const setTranslatorMode = useSignBridge((s) => s.setTranslatorMode)
  const [mode, setMode] = useState(translatorMode)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const activeMode = MODES.find((m) => m.key === mode) || MODES[0]
  const ActiveIcon = activeMode.icon
  const selectMode = (nextMode) => {
    setMode(nextMode)
    setTranslatorMode(nextMode)
  }

  return (
    <div className="relative bg-background">
      {/* Subtle background pattern */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-64 -z-10 sb-grid-bg opacity-50"
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          {/* Sidebar */}
          <aside className="lg:sticky lg:top-20 lg:self-start">
            {/* Mobile dropdown */}
            <button
              onClick={() => setSidebarOpen((v) => !v)}
              className="mb-2 flex w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-2.5 text-left text-sm font-medium shadow-sm lg:hidden"
            >
              <span className="flex items-center gap-2">
                <ActiveIcon className="h-4 w-4 text-brand" />
                {activeMode.label}
              </span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${sidebarOpen ? 'rotate-180' : ''}`}
              />
            </button>

            <nav
              className={`overflow-hidden rounded-2xl border border-border bg-card shadow-sm lg:block ${
                sidebarOpen ? 'block' : 'hidden lg:block'
              }`}
            >
              <div className="p-2">
                <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Translation modes
                </p>
                <ul className="space-y-0.5">
                  {MODES.map((m) => {
                    const Icon = m.icon
                    const active = mode === m.key
                    return (
                      <li key={m.key}>
                        <button
                          onClick={() => {
                            selectMode(m.key)
                            setSidebarOpen(false)
                          }}
                          className={`group relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-all ${
                            active
                              ? 'bg-brand-soft font-semibold text-brand-deep'
                              : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="sidebar-active"
                              className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-brand"
                              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                            />
                          )}
                          <Icon
                            className={`h-4 w-4 flex-shrink-0 ${active ? 'text-brand' : ''}`}
                          />
                          <span className="whitespace-nowrap">{m.label}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>

                <div className="my-2 h-px bg-border" />

                <button
                  onClick={() => setView('settings')}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
                >
                  <SettingsIcon className="h-4 w-4" />
                  Settings
                </button>
              </div>

              {/* Mini info card at bottom */}
              <div className="m-2 mt-0 rounded-xl bg-gradient-to-br from-brand-soft/60 to-teal-soft/40 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-brand-deep">
                  Tip
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Adjust sensitivity in Settings to fine-tune detection speed vs. stability.
                </p>
              </div>
            </nav>
          </aside>

          {/* Main */}
          <main>
            {/* Page header */}
            <motion.div
              key={mode}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="mb-6 flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <span className="hidden h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand-deep text-white shadow-md shadow-brand/30 sm:flex">
                  <ActiveIcon className="h-5 w-5" />
                </span>
                <div>
                  <h1 className="font-head text-2xl font-bold tracking-tight sm:text-3xl">
                    {activeMode.label}
                  </h1>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {activeMode.description}
                  </p>
                </div>
              </div>
            </motion.div>

            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              >
                {mode === 'sign-to-text' && <SignToText active={mode === 'sign-to-text'} />}
                {mode === 'text-to-sign' && <TextToSign />}
                {mode === 'voice-to-sign' && <VoiceToSign />}
                {mode === 'saved' && <SavedPhrases />}
                {mode === 'history' && <HistoryPanel />}
                {mode === 'gesture-calibration' && <GestureCalibrationPanel />}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </div>
  )
}
