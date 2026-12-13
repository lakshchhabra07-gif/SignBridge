import { motion } from 'framer-motion'
import { ArrowRight, Sparkles } from 'lucide-react'
import { useSignBridge } from '../../store/useSignBridge'

export function CtaBand() {
  const setView = useSignBridge((s) => s.setView)
  const setTranslatorMode = useSignBridge((s) => s.setTranslatorMode)
  return (
    <section className="border-t border-border bg-muted/30 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-foreground via-foreground to-foreground/90 px-8 py-16 text-background shadow-2xl sm:px-16 sm:py-20"
        >
          {/* Decorative glows */}
          <motion.div
            aria-hidden
            animate={{
              x: [0, 30, 0],
              y: [0, -20, 0],
            }}
            transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-brand/30 blur-3xl"
          />
          <motion.div
            aria-hidden
            animate={{
              x: [0, -30, 0],
              y: [0, 20, 0],
            }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-teal/20 blur-3xl"
          />

          {/* Subtle pattern */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)',
              backgroundSize: '32px 32px',
            }}
          />

          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <motion.span
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-background/80 backdrop-blur-sm ring-1 ring-inset ring-white/20"
              >
                <Sparkles className="h-3 w-3 text-gold" />
                Sign in to open the live translator
              </motion.span>

              <h2 className="font-head text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
                Try SignBridge
                <br />
                with your own hands.
              </h2>
              <p className="mt-4 max-w-md text-base text-background/70 sm:text-lg">
                Sign to Text currently recognizes 15 active static patterns.
                Camera frames stay in your browser; account history and saved
                phrases use the existing backend.
              </p>
            </div>

            <button
              onClick={() => {
                setTranslatorMode('sign-to-text')
                setView('translator')
              }}
              className="group flex h-14 items-center rounded-full bg-gradient-to-r from-brand to-brand-deep px-8 text-base font-semibold text-white shadow-xl shadow-brand/40 transition-all hover:shadow-2xl hover:shadow-brand/50"
            >
              Open Live Translator
              <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
