import { motion } from 'framer-motion'
import {
  Camera,
  Volume2,
  Star,
  History,
  Wrench,
  Smartphone,
  Languages,
  BarChart3,
  MessagesSquare,
} from 'lucide-react'
import { useSignBridge } from '../../store/useSignBridge'

const FEATURES = [
  {
    icon: Camera,
    title: 'Real-time gesture capture',
    desc: 'Use your browser camera with MediaPipe Hands. Live recognition currently supports 15 static patterns.',
    color: 'from-orange-500/20 to-red-500/10',
    iconColor: 'text-orange-600 dark:text-orange-400',
    view: 'translator',
    translatorMode: 'sign-to-text',
    action: 'Open Sign to Text',
  },
  {
    icon: Volume2,
    title: 'Text & speech output',
    desc: 'Type a phrase, preview catalog emoji representations, and speak it with browser speech synthesis.',
    color: 'from-teal-500/20 to-cyan-500/10',
    iconColor: 'text-teal-600 dark:text-teal-400',
    view: 'translator',
    translatorMode: 'text-to-sign',
    action: 'Open Text to Sign',
  },
  {
    icon: Star,
    title: 'Saved phrases library',
    desc: 'Save frequently used phrases to your account and reopen them from the translator.',
    color: 'from-amber-500/20 to-orange-500/10',
    iconColor: 'text-amber-600 dark:text-amber-400',
    view: 'translator',
    translatorMode: 'saved',
    action: 'Open Saved Phrases',
  },
  {
    icon: History,
    title: 'Conversation history',
    desc: 'Review and export translation history saved to your signed-in account.',
    color: 'from-purple-500/20 to-pink-500/10',
    iconColor: 'text-purple-600 dark:text-purple-400',
    view: 'translator',
    translatorMode: 'history',
    action: 'Open History',
  },
  {
    icon: Wrench,
    title: 'Gesture library',
    desc: 'Browse all 54 gesture records by category and status. Reference entries are not used by live recognition.',
    color: 'from-blue-500/20 to-indigo-500/10',
    iconColor: 'text-blue-600 dark:text-blue-400',
    view: 'library',
    action: 'Browse Gesture Library',
  },
  {
    icon: MessagesSquare,
    title: 'Two-way conversation mode',
    desc: 'Combine camera-recognized signs with typed or spoken messages in a shared conversation.',
    color: 'from-emerald-500/20 to-teal-500/10',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    view: 'conversation',
    action: 'Open Conversation',
  },
  {
    icon: BarChart3,
    title: 'Personal stats dashboard',
    desc: 'Explore account-backed translation, session, source, and gesture-usage analytics.',
    color: 'from-rose-500/20 to-pink-500/10',
    iconColor: 'text-rose-600 dark:text-rose-400',
    view: 'dashboard',
    action: 'Open Dashboard',
  },
  {
    icon: Languages,
    title: 'Multi-language TTS',
    desc: 'Choose a speech language and voice in Settings. Available voices depend on your browser and device.',
    color: 'from-sky-500/20 to-blue-500/10',
    iconColor: 'text-sky-600 dark:text-sky-400',
    view: 'settings',
    action: 'Open Speech Settings',
  },
  {
    icon: Smartphone,
    title: 'Works on any device',
    desc: 'Responsive layouts adapt to phones, tablets, and desktops; camera and speech support varies by browser.',
    color: 'from-violet-500/20 to-purple-500/10',
    iconColor: 'text-violet-600 dark:text-violet-400',
    view: 'translator',
    translatorMode: 'sign-to-text',
    action: 'Try the Responsive Translator',
  },
]

export function Features() {
  const setView = useSignBridge((state) => state.setView)
  const setTranslatorMode = useSignBridge((state) => state.setTranslatorMode)

  return (
    <section id="features" className="relative border-t border-border bg-background py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto mb-16 max-w-2xl text-center"
        >
          <p className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand-deep">
            Built-in
          </p>
          <h2 className="font-head text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
            Everything you need, in one place
          </h2>
          <p className="mt-4 text-base text-muted-foreground sm:text-lg">
            A focused feature set that solves one problem well — and a handful of
            extras that make it actually useful in the real world.
          </p>
        </motion.div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, i) => {
            const Icon = feature.icon
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.5, delay: (i % 3) * 0.08, ease: [0.16, 1, 0.3, 1] }}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (feature.translatorMode) setTranslatorMode(feature.translatorMode)
                    setView(feature.view)
                  }}
                  aria-label={feature.action}
                  className="group sb-hover-lift relative h-full w-full overflow-hidden rounded-xl border border-border/70 bg-card p-6 text-left transition-all hover:-translate-y-1.5 hover:border-brand/30 hover:shadow-xl hover:shadow-black/5 focus-visible:outline-brand"
                >
                  {/* Subtle hover glow */}
                  <div
                    aria-hidden
                    className={`absolute -right-8 -top-8 h-32 w-32 rounded-full bg-gradient-to-br ${feature.color} opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100`}
                  />

                  <div className="relative">
                    <div
                      className={`mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${feature.color} ring-1 ring-inset ring-border/60`}
                    >
                      <Icon className={`h-6 w-6 ${feature.iconColor}`} />
                    </div>
                    <h3 className="mb-2 font-head text-base font-semibold tracking-tight">
                      {feature.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {feature.desc}
                    </p>

                    <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand">
                      {feature.action}
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="transition-transform group-hover:translate-x-0.5">
                        <path d="M3 7h8M7 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                  </div>
                </button>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
