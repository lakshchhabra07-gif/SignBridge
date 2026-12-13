import { lazy, Suspense, useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import { ThemeProvider } from './components/ThemeProvider'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { useSignBridge } from './store/useSignBridge'

const Landing = lazy(() => import('./components/Landing').then((m) => ({ default: m.Landing })))
const AuthPage = lazy(() => import('./components/Auth/AuthPage').then((m) => ({ default: m.AuthPage })))
const TranslatorApp = lazy(() => import('./components/Translator/TranslatorApp').then((m) => ({ default: m.TranslatorApp })))
const GestureLibrary = lazy(() => import('./components/Library/GestureLibrary').then((m) => ({ default: m.GestureLibrary })))
const ConversationMode = lazy(() => import('./components/Conversation/ConversationMode').then((m) => ({ default: m.ConversationMode })))
const StatsDashboard = lazy(() => import('./components/Dashboard/StatsDashboard').then((m) => ({ default: m.StatsDashboard })))
const SettingsPanel = lazy(() => import('./components/Settings/SettingsPanel').then((m) => ({ default: m.SettingsPanel })))

function ViewLoader() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand/20 border-t-brand" />
    </div>
  )
}

function AppContent() {
  const view = useSignBridge((s) => s.view)
  const setView = useSignBridge((s) => s.setView)
  const hydrate = useSignBridge((s) => s.hydrate)
  const hydrated = useSignBridge((s) => s.hydrated)

  // Verify the secure authentication session on first render.
  useEffect(() => {
    hydrate()
    if (typeof window !== 'undefined'
      && new URLSearchParams(window.location.search).get('resetToken')) {
      setView('auth')
    }
  }, [hydrate, setView])

  // Loading state while verifying the secure session
  if (!hydrated) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex flex-1 items-center justify-center">
          <div className="text-center">
            <div className="relative mx-auto mb-4 h-10 w-10">
              <div className="absolute inset-0 animate-spin rounded-full border-2 border-brand/20 border-t-brand" />
              <div className="absolute inset-2 flex items-center justify-center">
                <span className="text-lg">🤟</span>
              </div>
            </div>
            <p className="font-head text-sm font-semibold">Loading SignBridge…</p>
            <p className="mt-1 text-xs text-muted-foreground">Preparing your translator</p>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Header />
      <main className="flex-1">
        <Suspense fallback={<ViewLoader />}>
          {view === 'home' && <Landing />}
          {view === 'translator' && <TranslatorApp />}
          {view === 'library' && <GestureLibrary />}
          {view === 'conversation' && <ConversationMode />}
          {view === 'dashboard' && <StatsDashboard />}
          {view === 'settings' && <SettingsPanel />}
          {view === 'auth' && <AuthPage />}
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'rgb(var(--card))',
            color: 'rgb(var(--foreground))',
            border: '1px solid rgb(var(--border))',
            borderRadius: '12px',
            fontSize: '14px',
          },
        }}
      />
    </ThemeProvider>
  )
}
