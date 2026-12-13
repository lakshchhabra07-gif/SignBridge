import { motion } from 'framer-motion'
import { Camera, Mic, Database, Hand, Smartphone } from 'lucide-react'

const TRUST = [
  { icon: Camera, label: 'Browser-side hand tracking', color: 'text-brand' },
  { icon: Mic, label: 'Text, voice, and sign modes', color: 'text-teal' },
  { icon: Hand, label: '15 active static patterns', color: 'text-gold' },
  { icon: Database, label: 'Account-backed history', color: 'text-purple-600 dark:text-purple-400' },
  { icon: Smartphone, label: 'Responsive layouts', color: 'text-rose-600 dark:text-rose-400' },
]

export function TrustStrip() {
  return (
    <section className="border-t border-border bg-background py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-8 text-center font-head text-lg font-medium text-muted-foreground sm:text-xl"
        >
          SignBridge, <span className="text-foreground">built for everyday communication.</span>
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4 border-y border-border py-7 sm:gap-x-12"
        >
          {TRUST.map((item, i) => {
            const Icon = item.icon
            return (
              <motion.span
                key={item.label}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: 0.15 + i * 0.08 }}
                className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground sm:text-base"
              >
                <Icon className={`h-4 w-4 ${item.color}`} />
                {item.label}
              </motion.span>
            )
          })}
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="mt-8 flex items-center justify-center gap-2 text-center text-sm text-muted-foreground"
        >
          <Hand className="h-4 w-4 text-brand" />
          Camera access and browser speech features depend on your device and browser.
        </motion.p>
      </div>
    </section>
  )
}
