import { motion } from 'framer-motion'
import { Monitor, Smartphone, Tablet, ArrowRight, Hand, MessageSquare } from 'lucide-react'
import { useSignBridge } from '../../store/useSignBridge'

const SAMPLE_CONVERSATION = [
  { sender: 'me', text: 'I would like to book an appointment.', icon: Hand },
  { sender: 'them', text: 'Sure! What time works best for you?', icon: MessageSquare },
  { sender: 'me', text: 'Tomorrow at 3 PM, please.', icon: Hand },
  { sender: 'them', text: 'That works. Thank you!', icon: MessageSquare },
]

export function ConversationSection() {
  const setView = useSignBridge((s) => s.setView)

  return (
    <section className="relative border-t border-border bg-background py-20 sm:py-28">
      {/* Background accent */}
      <div
        aria-hidden
        className="pointer-events-none absolute right-0 top-1/2 -z-10 h-96 w-96 -translate-y-1/2 rounded-full bg-gradient-to-br from-teal/15 to-brand/10 blur-3xl"
      />

      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[0.85fr_1fr] lg:gap-16 lg:px-8">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6 }}
        >
          <p className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand-deep">
            Conversation Mode
          </p>
          <h2 className="font-head text-3xl font-bold tracking-tight sm:text-4xl">
            A two-way conversation, made simple.
          </h2>
          <p className="mt-4 max-w-md text-base text-muted-foreground sm:text-lg">
            Sign recognition, typing, and speech recognition share one conversation.
            Spoken messages appear as text and are read aloud; this is not a full
            natural-language ISL translation.
          </p>

          <div className="mt-6 flex flex-wrap gap-5 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Monitor className="h-4 w-4 text-brand" /> Desktop
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Tablet className="h-4 w-4 text-teal" /> Tablet
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Smartphone className="h-4 w-4 text-gold" /> Mobile
            </span>
          </div>

          <button
            onClick={() => setView('conversation')}
            className="mt-8 flex h-12 items-center rounded-full bg-gradient-to-r from-brand to-brand-deep px-7 text-base font-semibold text-white shadow-lg shadow-brand/30 hover:shadow-xl hover:shadow-brand/40"
          >
            Open Conversation Mode
            <ArrowRight className="ml-2 h-4 w-4" />
          </button>
        </motion.div>

        {/* Chat mock */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-2xl shadow-black/10">
            <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-3">
              <div className="flex items-center gap-4 text-xs">
                <span className="flex items-center gap-1.5 font-medium text-brand-deep">
                  <Hand className="h-3.5 w-3.5" /> You (Sign)
                </span>
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <MessageSquare className="h-3.5 w-3.5" /> Other Person
                </span>
              </div>
              <span className="rounded-full bg-muted px-2 py-1 text-[10px] text-muted-foreground">
                Illustrative preview
              </span>
            </div>

            <div className="space-y-3 bg-card p-5">
              {SAMPLE_CONVERSATION.map((msg, i) => {
                const Icon = msg.icon
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: i * 0.15 }}
                    className={`flex ${msg.sender === 'me' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`flex max-w-[80%] items-end gap-2 ${
                        msg.sender === 'me' ? 'flex-row-reverse' : 'flex-row'
                      }`}
                    >
                      <div
                        className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full ${
                          msg.sender === 'me'
                            ? 'bg-foreground text-background'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <div
                        className={`rounded-2xl px-4 py-2.5 text-sm ${
                          msg.sender === 'me'
                            ? 'rounded-br-sm bg-foreground text-background'
                            : 'rounded-bl-sm bg-muted text-foreground'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border bg-muted/30 p-3">
              <p className="text-xs text-muted-foreground">
                Example messages only — open Conversation Mode to use its controls.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
