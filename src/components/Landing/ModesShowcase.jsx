import { motion } from 'framer-motion'
import { Hand, Keyboard, Mic, MessagesSquare, ArrowRight } from 'lucide-react'
import { useSignBridge } from '../../store/useSignBridge'

const MODES = [
  {
    key: 'sign',
    label: 'Sign to Text',
    icon: Hand,
    blurb: 'Show a supported static hand pattern to the camera; recognized results appear as text and can be spoken.',
    sample: 'I need water.',
    accent: 'from-orange-500/15 to-red-500/5',
    iconColor: 'text-orange-600 dark:text-orange-400',
    view: 'translator',
    translatorMode: 'sign-to-text',
  },
  {
    key: 'text',
    label: 'Text to Sign',
    icon: Keyboard,
    blurb: 'Type a phrase and hear it spoken aloud with an on-screen preview.',
    sample: 'Where is the restroom?',
    accent: 'from-teal-500/15 to-cyan-500/5',
    iconColor: 'text-teal-600 dark:text-teal-400',
    view: 'translator',
    translatorMode: 'text-to-sign',
  },
  {
    key: 'voice',
    label: 'Voice to Sign',
    icon: Mic,
    blurb: 'Speak into your microphone — your words appear as text on screen.',
    sample: 'Hello, my name is Alex.',
    accent: 'from-purple-500/15 to-pink-500/5',
    iconColor: 'text-purple-600 dark:text-purple-400',
    view: 'translator',
    translatorMode: 'voice-to-sign',
  },
  {
    key: 'conversation',
    label: 'Conversation Mode',
    icon: MessagesSquare,
    blurb: 'Use camera-recognized signs alongside typed or spoken messages.',
    sample: 'Shared conversation',
    accent: 'from-amber-500/15 to-orange-500/5',
    iconColor: 'text-amber-600 dark:text-amber-400',
    view: 'conversation',
  },
]

export function ModesShowcase() {
  const setView = useSignBridge((s) => s.setView)
  const setTranslatorMode = useSignBridge((s) => s.setTranslatorMode)

  const openMode = (mode) => {
    if (mode.translatorMode) setTranslatorMode(mode.translatorMode)
    setView(mode.view || 'translator')
  }

  return (
    <section className="relative bg-background py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.5 }}
        >
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xl shadow-black/5">
            <div className="p-6 lg:p-8">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-head text-xl font-bold tracking-tight">
                    One app, four ways to communicate
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Choose a translation mode or open the shared conversation workspace.
                  </p>
                </div>
                <button
                  onClick={() => openMode(MODES[0])}
                  className="group inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline"
                >
                  Open Translator
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {MODES.map((mode, i) => {
                  const Icon = mode.icon
                  return (
                    <motion.button
                      key={mode.key}
                      onClick={() => openMode(mode)}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, delay: i * 0.08 }}
                      whileHover={{ y: -4 }}
                      className="group relative flex flex-col gap-3 overflow-hidden rounded-2xl border border-border bg-background p-5 text-left transition-all hover:border-brand/40 hover:shadow-lg hover:shadow-brand/5"
                    >
                      {/* Background accent */}
                      <div
                        aria-hidden
                        className={`absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br ${mode.accent} opacity-0 blur-xl transition-opacity duration-500 group-hover:opacity-100`}
                      />

                      <div className="relative">
                        <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${mode.accent} ring-1 ring-inset ring-border/60`}>
                          <Icon className={`h-5 w-5 ${mode.iconColor}`} />
                        </div>
                      </div>

                      <div className="relative">
                        <p className="font-head text-sm font-semibold">{mode.label}</p>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {mode.blurb}
                        </p>
                      </div>

                      <div className="relative mt-auto rounded-lg bg-muted/50 p-2.5">
                        <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                          Example
                        </p>
                        <p className="mt-1 font-head text-sm font-medium">{mode.sample}</p>
                        <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand">
                          Open mode <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </motion.button>
                  )
                })}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
