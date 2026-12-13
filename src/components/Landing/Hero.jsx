import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Play, ArrowRight, Volume2, Sparkles, Shield } from 'lucide-react'
import { useSignBridge } from '../../store/useSignBridge'
import { speak } from '../../lib/speech'
import { GESTURES } from '../../lib/gestures'

const ACTIVE_GESTURE_COUNT = GESTURES.filter(
  (gesture) => gesture.validationState === 'active',
).length

const PREVIEW_PHRASES = [
  { text: 'Hello!', emoji: '👋' },
  { text: 'I need water.', emoji: '💧' },
  { text: 'Where is the restroom?', emoji: '🚻' },
  { text: 'Thank you!', emoji: '🙏' },
]

export function Hero() {
  const setView = useSignBridge((s) => s.setView)
  const setTranslatorMode = useSignBridge((s) => s.setTranslatorMode)
  const [phraseIdx, setPhraseIdx] = useState(0)

  useEffect(() => {
    const t = setInterval(() => {
      setPhraseIdx((i) => (i + 1) % PREVIEW_PHRASES.length)
    }, 3200)
    return () => clearInterval(t)
  }, [])

  const playDemo = () => speak(PREVIEW_PHRASES[phraseIdx].text)

  return (
    <section className="relative isolate overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="sb-grid-bg absolute inset-0" />
        <div className="sb-hero-ambient absolute inset-0" />
      </div>

      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:px-8 lg:pb-32 lg:pt-20">
        {/* Copy */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Status pill */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand-soft/60 px-3 py-1.5 text-xs font-semibold text-brand-deep backdrop-blur-sm"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
            </span>
            Browser hand tracking · Speech tools
            <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-brand/15 px-2 py-0.5 text-[10px] uppercase tracking-wide">
              v2.0
            </span>
          </motion.div>

          <h1 className="font-head text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-[3.5rem]">
            Communication.
            <br />
            <span className="sb-text-gradient">Without Barriers.</span>
          </h1>

          <p className="mt-6 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
            Explore 15 active static hand patterns, or use text and speech with
            the gesture library’s illustrative emoji previews. Camera processing
            runs in your browser.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                setTranslatorMode('sign-to-text')
                setView('translator')
              }}
              className="group flex h-12 items-center rounded-full bg-gradient-to-r from-brand to-brand-deep px-7 text-base font-semibold text-white shadow-lg shadow-brand/30 transition-all hover:shadow-xl hover:shadow-brand/40"
            >
              Explore SignBridge
              <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-0.5" />
            </button>
            <button
              onClick={() => setView('library')}
              className="flex h-12 items-center rounded-full border border-border bg-background/80 px-7 text-base font-semibold backdrop-blur-sm transition-colors hover:bg-muted"
            >
              <Play className="mr-2 h-4 w-4" />
              Browse Library
            </button>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-3 text-xs">
            <span className="rounded-full border border-border bg-card/80 px-3 py-2 font-medium">
              {ACTIVE_GESTURE_COUNT} active static patterns
            </span>
            <span className="rounded-full border border-border bg-card/80 px-3 py-2 font-medium">
              {GESTURES.length} gesture library records
            </span>
            <span className="inline-flex items-center gap-1.5 px-1 py-2 text-muted-foreground">
              <Shield className="h-4 w-4 text-teal" />
              Camera frames stay in the browser
            </span>
          </div>
        </motion.div>

        {/* Live demo card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="relative"
        >
          {/* Floating badges around card */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.6, duration: 0.5 }}
            className="absolute -left-4 top-12 z-20 hidden rounded-2xl border border-border bg-card/90 px-3 py-2.5 shadow-xl backdrop-blur-sm lg:block"
          >
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Sample phrase
            </p>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className="text-lg">{PREVIEW_PHRASES[phraseIdx].emoji}</span>
              <span className="font-head text-sm font-semibold">
                {PREVIEW_PHRASES[phraseIdx].text.replace(/[!.]/g, '')}
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.7, duration: 0.5 }}
            className="absolute -right-3 bottom-16 z-20 hidden rounded-2xl border border-border bg-card/90 px-3 py-2.5 shadow-xl backdrop-blur-sm lg:block"
          >
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Active patterns
            </p>
            <p className="font-head text-sm font-semibold text-teal">
              {ACTIVE_GESTURE_COUNT} static
            </p>
          </motion.div>

          {/* Main demo card */}
          <div className="relative overflow-hidden rounded-[28px] border border-border bg-card p-3 shadow-2xl shadow-black/10">
            {/* Top status bar */}
            <div className="flex items-center justify-between px-3 py-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[11px] font-bold text-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-brand animate-pulse-dot" />
              SAMPLE
              </span>
              <div className="flex items-center gap-1.5">
                <span className="flex h-2 w-2 rounded-full bg-teal" />
                <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                  SignBridge v2.0
                </span>
              </div>
            </div>

            {/* Demo viewport */}
            <div className="relative my-2 aspect-[4/3.4] overflow-hidden rounded-2xl border border-dashed border-border bg-gradient-to-br from-brand-soft/40 via-muted to-teal-soft/40">
              <div className="absolute inset-0 sb-noise" />
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6">
                {/* Illustrative emoji preview */}
                <div className="relative">
                  <div
                    aria-hidden
                    className="absolute -inset-6 rounded-full bg-brand/20 blur-2xl animate-pulse-dot"
                  />
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={phraseIdx}
                      initial={{ scale: 0.5, opacity: 0, rotate: -10 }}
                      animate={{ scale: 1, opacity: 1, rotate: 0 }}
                      exit={{ scale: 0.5, opacity: 0, rotate: 10 }}
                      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                      className="animate-float text-7xl"
                    >
                      {PREVIEW_PHRASES[phraseIdx].emoji}
                    </motion.div>
                  </AnimatePresence>
                </div>

                <AnimatePresence mode="wait">
                  <motion.p
                    key={phraseIdx}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.3 }}
                    className="font-head text-xl font-semibold text-foreground"
                  >
                    {PREVIEW_PHRASES[phraseIdx].text}
                  </motion.p>
                </AnimatePresence>

                <p className="max-w-[80%] text-center text-xs text-muted-foreground">
                  Illustrative emoji preview — not a live camera result.
                </p>
              </div>
            </div>

            {/* Bottom action bar */}
            <div className="flex items-center justify-between rounded-xl bg-muted/50 p-3 backdrop-blur-sm">
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  Sample phrase
                </p>
                <p className="truncate font-head text-base font-semibold">
                  {PREVIEW_PHRASES[phraseIdx].text}
                </p>
              </div>
              <button
                onClick={playDemo}
                aria-label="Play spoken translation"
                className="group flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-deep text-white shadow-md shadow-brand/30 transition-transform hover:scale-105 active:scale-95"
              >
                <Volume2 className="h-5 w-5" />
              </button>
            </div>
          </div>

          <p className="mt-4 text-center text-xs text-muted-foreground">
            <Sparkles className="mr-1 inline h-3 w-3" />
            This sample cycles through example phrases and emojis; it is not live recognition.
          </p>
        </motion.div>
      </div>

      {/* Bottom fade */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-background to-transparent"
      />
    </section>
  )
}
