// ============================================
// SignBridge — Header
// Sticky glass nav with scroll-aware background,
// animated theme toggle, sliding active pill.
// ============================================

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Moon, Sun, Menu, X, Hand, LogOut } from 'lucide-react'
import { useTheme } from './ThemeProvider'
import { useSignBridge } from '../store/useSignBridge'

const NAV_ITEMS = [
  { label: 'Home', view: 'home' },
  { label: 'Features', view: 'home', anchor: 'features' },
  { label: 'How it Works', view: 'home', anchor: 'how-it-works' },
  { label: 'Library', view: 'library' },
  { label: 'Dashboard', view: 'dashboard' },
]

export function Header() {
  const { theme, toggleTheme } = useTheme()
  const setView = useSignBridge((s) => s.setView)
  const setTranslatorMode = useSignBridge((s) => s.setTranslatorMode)
  const view = useSignBridge((s) => s.view)
  const profile = useSignBridge((s) => s.profile)
  const logout = useSignBridge((s) => s.logout)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  // Detect scroll for a more refined sticky header.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const handleNav = (item) => {
    setMobileOpen(false)
    if (item.anchor) {
      setView('home')
      setTimeout(() => {
        document
          .getElementById(item.anchor)
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 80)
    } else {
      setView(item.view)
    }
  }

  return (
    <header
      className={`sticky top-0 z-50 w-full border-b transition-all duration-300 ${
        scrolled
          ? 'border-border sb-glass shadow-[0_4px_20px_-8px_rgb(20_21_26_/_0.08)]'
          : 'border-transparent bg-background/95 backdrop-blur-md'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <button
          onClick={() => handleNav({ label: 'Home', view: 'home' })}
          className="group flex items-center gap-2.5 font-head text-lg font-bold tracking-tight"
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand-deep text-white shadow-md shadow-brand/30 transition-transform group-hover:scale-105">
            <Hand className="h-5 w-5" />
            <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-teal ring-2 ring-background" />
          </span>
          <span className="hidden sm:inline">SignBridge</span>
        </button>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const active = !item.anchor && view === item.view
            return (
              <button
                key={item.label}
                onClick={() => handleNav(item)}
                className={`relative rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {item.label}
                {active && (
                  <motion.span
                    layoutId="nav-active"
                    className="absolute inset-0 -z-10 rounded-full bg-brand-soft"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
              </button>
            )  
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-9 w-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-brand-soft hover:text-brand-deep"
          >
            <AnimatePresence mode="wait" initial={false}>
              {theme === 'dark' ? (
                <motion.span
                  key="sun"
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <Sun className="h-5 w-5" />
                </motion.span>
              ) : (
                <motion.span
                  key="moon"
                  initial={{ rotate: 90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: -90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <Moon className="h-5 w-5" />
                </motion.span>
              )}
            </AnimatePresence>
          </button>

          {profile ? (
            <div className="hidden items-center gap-1 sm:flex">
              <button
                onClick={() => setView('dashboard')}
                className="flex items-center gap-2 rounded-full px-1.5 pr-3 py-1.5 text-sm font-medium transition-colors hover:bg-muted"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-deep text-xs font-semibold text-white shadow-sm">
                  {profile.name.slice(0, 1).toUpperCase()}
                </span>
                <span>{profile.name.split(' ')[0]}</span>
              </button>
              <button
                onClick={() => logout().catch(() => {})}
                className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-red-500/10 hover:text-red-600"
                aria-label="Log out"
                title="Log out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <>
              <button
                onClick={() => setView('auth')}
                className="hidden rounded-full px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted sm:inline-flex"
              >
                Log in
              </button>
              <button
                onClick={() => {
                  setTranslatorMode('sign-to-text')
                  setView('translator')
                }}
                className="rounded-full bg-gradient-to-r from-brand to-brand-deep px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-brand/30 transition-all hover:shadow-lg hover:shadow-brand/40"
              >
                Start Translating →
              </button>
            </>
          )}

          <button
            className="flex h-9 w-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-t border-border bg-background md:hidden"
          >
            <nav className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3 sm:px-6">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.label}
                  onClick={() => handleNav(item)}
                  className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-foreground hover:bg-muted"
                >
                  {item.label}
                </button>
              ))}
              {profile ? (
                <button
                  onClick={() => {
                    setMobileOpen(false)
                    logout().catch(() => {})
                  }}
                  className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-red-600 hover:bg-red-500/10"
                >
                  <LogOut className="h-4 w-4" /> Log out
                </button>
              ) : (
                <button
                  onClick={() => {
                    setMobileOpen(false)
                    setView('auth')
                  }}
                  className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-foreground hover:bg-muted"
                >
                  Log in / Sign up
                </button>
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
