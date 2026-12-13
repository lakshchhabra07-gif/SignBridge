import { motion } from 'framer-motion'
import { GESTURES } from '../../lib/gestures'

const activeGestureCount = GESTURES.filter(
  (gesture) => gesture.validationState === 'active',
).length

const STATS = [
  { value: GESTURES.length, label: 'Gesture records', sublabel: 'Status-labelled in the library' },
  { value: activeGestureCount, label: 'Live patterns', sublabel: 'Static webcam recognition' },
  { value: 3, label: 'Translation modes', sublabel: 'Sign, text, and voice' },
  { value: 2, label: 'Display themes', sublabel: 'Light and dark' },
]

export function StatsStrip() {
  return (
    <section className="border-y border-border bg-muted/30 py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 sm:gap-12">
          {STATS.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="text-center sm:text-left"
            >
              <p className="font-head text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                <span className="sb-text-gradient-static">{stat.value}</span>
              </p>
              <p className="mt-1 text-sm font-semibold text-foreground">
                {stat.label}
              </p>
              <p className="text-xs text-muted-foreground">{stat.sublabel}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
