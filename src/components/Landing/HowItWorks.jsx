import { motion } from 'framer-motion'
import {
  ArrowRight,
  Camera,
  Fingerprint,
  Hand,
  MessageSquare,
  MessagesSquare,
} from 'lucide-react'
import { useSignBridge } from '../../store/useSignBridge'

const STEPS = [
  {
    icon: Camera,
    title: 'Capture',
    desc: 'Allow camera access to use Sign to Text. Hand tracking runs in the browser.',
    accent: 'from-orange-500 to-red-500',
    view: 'translator',
    translatorMode: 'sign-to-text',
    action: 'Open camera mode',
  },
  {
    icon: Hand,
    title: 'Detect',
    desc: 'MediaPipe Hands locates hand landmarks in the camera stream.',
    accent: 'from-amber-500 to-orange-500',
    view: 'translator',
    translatorMode: 'sign-to-text',
    action: 'See hand recognition',
  },
  {
    icon: Fingerprint,
    title: 'Recognize',
    desc: 'The existing recognizer matches eligible landmarks to one of 15 active static patterns.',
    accent: 'from-teal-500 to-cyan-500',
    view: 'library',
    action: 'Browse gesture records',
  },
  {
    icon: MessageSquare,
    title: 'Translate',
    desc: 'Recognized output appears as text and can be spoken with browser speech synthesis.',
    accent: 'from-purple-500 to-pink-500',
    view: 'translator',
    translatorMode: 'text-to-sign',
    action: 'Open text previews',
  },
  {
    icon: MessagesSquare,
    title: 'Connect',
    desc: 'Conversation Mode combines recognized signs with typed or spoken messages in a shared transcript.',
    accent: 'from-rose-500 to-pink-500',
    view: 'conversation',
    action: 'Open Conversation Mode',
  },
]

export function HowItWorks() {
  const setView = useSignBridge((state) => state.setView)
  const setTranslatorMode = useSignBridge((state) => state.setTranslatorMode)

  return (
    <section
      id="how-it-works"
      className="relative border-t border-border bg-muted/30 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6 }}
          className="mx-auto mb-16 max-w-2xl text-center"
        >
          <p className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-teal-soft px-3 py-1 text-xs font-semibold uppercase tracking-wider text-teal">
            Pipeline
          </p>
          <h2 className="font-head text-3xl font-bold tracking-tight sm:text-4xl">
            How SignBridge works
          </h2>
          <p className="mt-4 text-base text-muted-foreground sm:text-lg">
            Hand recognition runs in the browser; account history and saved data use SignBridge’s backend.
          </p>
        </motion.div>

        {/* Steps with connectors */}
        <div className="relative">
          {/* Desktop horizontal connector line */}
          <div
            aria-hidden
            className="absolute left-0 right-0 top-8 hidden h-px bg-gradient-to-r from-transparent via-border to-transparent lg:block"
          />

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5 lg:gap-3">
            {STEPS.map((step, i) => {
              const Icon = step.icon
              return (
                <motion.button
                  key={step.title}
                  type="button"
                  onClick={() => {
                    if (step.translatorMode) setTranslatorMode(step.translatorMode)
                    setView(step.view)
                  }}
                  aria-label={step.action}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-60px' }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  className="group relative flex flex-col items-center rounded-2xl p-4 text-center transition-colors hover:bg-card hover:shadow-md focus-visible:outline-brand lg:items-start lg:text-left"
                >
                  {/* Numbered icon */}
                  <div className="relative mb-5">
                    <div className={`flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br ${step.accent} text-white shadow-lg`}>
                      <Icon className="h-7 w-7" />
                    </div>
                    <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-background bg-foreground text-xs font-bold text-background">
                      {i + 1}
                    </span>
                  </div>

                  <h3 className="mb-2 font-head text-base font-semibold">
                    {step.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {step.desc}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand">
                    {step.action}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </motion.button>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
