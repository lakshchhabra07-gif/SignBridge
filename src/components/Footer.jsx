// ============================================
// SignBridge — Footer
// Sticky footer with brand info and links.
// ============================================

import { Hand } from 'lucide-react'
import { useSignBridge } from '../store/useSignBridge'

const FOOTER_COLUMNS = [
  {
    title: 'Product',
    links: [
      { label: 'Live Translator', view: 'translator', translatorMode: 'sign-to-text' },
      { label: 'Gesture Library', view: 'library' },
      { label: 'Conversation Mode', view: 'conversation' },
      { label: 'Dashboard', view: 'dashboard' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Features', view: 'home', anchor: 'features' },
      { label: 'How it Works', view: 'home', anchor: 'how-it-works' },
      { label: 'Settings', view: 'settings' },
    ],
  },
  {
    title: 'Project',
    links: [
      { label: 'Sign in', view: 'auth' },
      { label: 'Saved Phrases', view: 'translator', translatorMode: 'saved' },
      { label: 'Translation History', view: 'translator', translatorMode: 'history' },
    ],
  },
]

export function Footer() {
  const setView = useSignBridge((s) => s.setView)
  const setTranslatorMode = useSignBridge((s) => s.setTranslatorMode)

  const handleClick = (link) => {
    if (link.anchor) {
      setView('home')
      setTimeout(() => {
        document
          .getElementById(link.anchor)
          ?.scrollIntoView({ behavior: 'smooth' })
      }, 80)
    } else if (link.view) {
      if (link.translatorMode) setTranslatorMode(link.translatorMode)
      setView(link.view)
    }
  }

  return (
    <footer className="mt-auto border-t border-border bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="max-w-xs">
            <div className="mb-3 flex items-center gap-2.5 font-head text-lg font-bold">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand-deep text-white">
                <Hand className="h-5 w-5" />
              </span>
              SignBridge
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              A browser-based communication toolkit for hand recognition, text
              and speech, and illustrative gesture previews.
            </p>
          </div>

          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title}>
              <h4 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {col.title}
              </h4>
              <ul className="space-y-2.5 text-sm">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <button
                      onClick={() => handleClick(link)}
                      className="text-foreground/80 transition-colors hover:text-brand"
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} SignBridge. Student project.</span>
          <span>Built with React, Tailwind CSS, MediaPipe Hands & Web Speech API.</span>
        </div>
      </div>
    </footer>
  )
}
