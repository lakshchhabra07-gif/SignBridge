import { useState, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'react-hot-toast'
import {
  Search,
  Volume2,
  BookOpen,
  GraduationCap,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Sparkles,
  Trophy,
  Flame,
} from 'lucide-react'
import {
  CATEGORY_LABELS,
} from '../../lib/gestures'
import { useSignBridge } from '../../store/useSignBridge'
import { speak } from '../../lib/speech'
import { api } from '../../lib/api'
import { useGestureCatalog } from '../Translator/useGestureCatalog'

const CATEGORY_COLORS = {
  greeting: 'bg-orange-500/10 text-orange-700 dark:text-orange-300 ring-orange-500/20',
  greetings: 'bg-orange-500/10 text-orange-700 dark:text-orange-300 ring-orange-500/20',
  affirmation: 'bg-teal-500/10 text-teal-700 dark:text-teal-300 ring-teal-500/20',
  number: 'bg-purple-500/10 text-purple-700 dark:text-purple-300 ring-purple-500/20',
  numbers: 'bg-purple-500/10 text-purple-700 dark:text-purple-300 ring-purple-500/20',
  common: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 ring-amber-500/20',
  questions: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 ring-sky-500/20',
  family: 'bg-pink-500/10 text-pink-700 dark:text-pink-300 ring-pink-500/20',
  emotions: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 ring-rose-500/20',
  daily: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 ring-cyan-500/20',
  places: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 ring-indigo-500/20',
  custom: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 ring-rose-500/20',
}

export function GestureLibrary() {
  const settings = useSignBridge((s) => s.settings)
  const { catalog: gestureSource } = useGestureCatalog()
  const [tab, setTab] = useState('library')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [selected, setSelected] = useState(null)
  const [difficulty, setDifficulty] = useState('all')
  const [validationState, setValidationState] = useState('all')

  const categories = useMemo(() => {
    const set = new Set(gestureSource.map((g) => g.category))
    return ['all', ...Array.from(set)]
  }, [gestureSource])

  const validationCounts = useMemo(() => ({
    active: gestureSource.filter((gesture) => gesture.validationState === 'active').length,
    pending: gestureSource.filter((gesture) => gesture.validationState === 'pending-validation').length,
    disabled: gestureSource.filter((gesture) => gesture.validationState === 'disabled').length,
  }), [gestureSource])

  const filtered = useMemo(() => {
    return gestureSource.filter((g) => {
      if (category !== 'all' && g.category !== category) return false
      if (difficulty !== 'all' && g.difficulty !== difficulty) return false
      if (validationState !== 'all' && g.validationState !== validationState) return false
      if (search) {
        const q = search.toLowerCase()
        if (
          !g.label.toLowerCase().includes(q) &&
          !g.description.toLowerCase().includes(q) &&
          !(g.pattern && g.pattern.includes(q))
        ) {
          return false
        }
      }
      return true
    })
  }, [search, category, difficulty, validationState, gestureSource])

  const handlePlay = (g) => {
    speak(g.label, {
      rate: settings.speechRate,
      pitch: settings.speechPitch,
      lang: settings.speechLang,
      voiceURI: settings.voiceURI,
    })
  }

  // Close dialog with Escape key
  useEffect(() => {
    if (!selected) return
    const handler = (e) => {
      if (e.key === 'Escape') setSelected(null)
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [selected])

  return (
    <div className="relative bg-background">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-64 -z-10 sb-grid-bg opacity-50"
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand-deep">
                <Sparkles className="h-3 w-3" /> Knowledge Base
              </p>
              <h1 className="font-head text-2xl font-bold tracking-tight sm:text-3xl">
                Gesture Library
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {validationCounts.active} active, {validationCounts.pending} pending validation,
                and {validationCounts.disabled} disabled entries. The 15 restored baseline
                gestures are re-enabled from your earlier evaluation; repeat webcam checks
                on this camera before claiming measured accuracy. Disabled entries remain
                unavailable for live recognition.
              </p>
            </div>

            <div className="flex rounded-full border border-border bg-card p-1 shadow-sm">
              <button
                onClick={() => setTab('library')}
                className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-all ${
                  tab === 'library'
                    ? 'bg-gradient-to-r from-brand to-brand-deep text-white shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <BookOpen className="h-4 w-4" /> Library
              </button>
              <button
                onClick={() => setTab('practice')}
                className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-all ${
                  tab === 'practice'
                    ? 'bg-gradient-to-r from-brand to-brand-deep text-white shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <GraduationCap className="h-4 w-4" /> Practice
              </button>
            </div>
          </div>
        </motion.div>

        <AnimatePresence mode="wait">
          {tab === 'library' && (
            <motion.div
              key="library"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
            >
              {/* Filters */}
              <div className="mb-6 flex flex-wrap items-center gap-3">
                <div className="flex flex-wrap gap-1.5" aria-label="Filter by validation status">
                  {[
                    ['all', `All (${gestureSource.length})`],
                    ['active', `Active (${validationCounts.active})`],
                    ['pending-validation', `Pending (${validationCounts.pending})`],
                    ['disabled', `Disabled (${validationCounts.disabled})`],
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      onClick={() => setValidationState(value)}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                        validationState === value
                          ? 'bg-foreground text-background shadow-sm'
                          : 'bg-muted/60 text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    placeholder="Search gestures, patterns, or descriptions…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-10 w-full rounded-md border border-border bg-background pl-9 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {categories.map((c) => (
                    <button
                      key={c}
                      onClick={() => setCategory(c)}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                        category === c
                          ? 'bg-foreground text-background shadow-sm'
                          : 'bg-muted/60 text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      {c === 'all' ? 'All' : CATEGORY_LABELS[c]}
                    </button>
                  ))}
                </div>
                <select
                  value={difficulty}
                  onChange={(event) => setDifficulty(event.target.value)}
                  className="h-8 rounded-full border border-border bg-background px-3 text-xs"
                  aria-label="Filter by difficulty"
                >
                  <option value="all">All difficulties</option>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>

              {/* Grid */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filtered.map((g, i) => (
                  <motion.div
                    key={g.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: (i % 8) * 0.05 }}
                  >
                    <div
                      className="group sb-hover-lift relative cursor-pointer overflow-hidden rounded-xl border border-border/70 bg-card transition-all hover:border-brand/40 hover:shadow-xl hover:shadow-brand/5"
                      onClick={() => setSelected(g)}
                    >
                      <div className="relative p-5">
                        {/* Hover gradient */}
                        <div
                          aria-hidden
                          className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br from-brand/15 to-teal/10 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
                        />

                        <div className="relative flex items-start justify-between">
                          <span className="text-5xl drop-shadow-sm">{g.emoji}</span>
                          <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-[10px]">
                            {g.pattern || 'ML / movement'}
                          </span>
                        </div>

                        <h3 className="mt-3 font-head text-base font-semibold tracking-tight">
                          {g.label}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          {g.description}
                        </p>

                        <div className="mt-4 flex items-center justify-between">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset ${
                              CATEGORY_COLORS[g.category] ||
                              'bg-muted text-muted-foreground ring-border'
                            }`}
                          >
                            {CATEGORY_LABELS[g.category]}
                          </span>
                          <div className="flex items-center gap-1">
                            <span className={`rounded-full px-2 py-0.5 text-[9px] font-semibold ${
                              g.validationState === 'active'
                                ? 'bg-teal-500/10 text-teal-700 dark:text-teal-300'
                                : g.validationState === 'pending-validation'
                                  ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                                  : 'bg-muted text-muted-foreground'
                            }`}>
                              {g.legacyBaseline
                                ? 'Restored baseline · retest'
                                : g.validationState === 'active'
                                  ? 'Active'
                                  : g.validationState === 'pending-validation'
                                    ? 'Pending · verification required'
                                    : 'Disabled'}
                            </span>
                            {g.physicalTestStatus === 'passed' && (
                              <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[9px] font-semibold text-brand-deep">
                                Physical pass
                              </span>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                handlePlay(g)
                              }}
                              className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-soft text-brand-deep transition-all hover:scale-105 hover:bg-brand hover:text-white"
                              aria-label="Play pronunciation"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>

              {filtered.length === 0 && (
                <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
                  <BookOpen className="h-12 w-12 text-muted-foreground/40" />
                  <p className="text-base font-medium">No gestures match your filters</p>
                  <p className="text-sm text-muted-foreground">
                    Try a different search term or category.
                  </p>
                </div>
              )}
            </motion.div>
          )}

          {tab === 'practice' && (
            <motion.div
              key="practice"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
            >
              <PracticeMode onPlay={handlePlay} gestures={gestureSource} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Detail dialog */}
        <AnimatePresence>
          {selected && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
              onClick={() => setSelected(null)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl"
              >
                <div className="mb-4 flex items-center gap-3">
                  <span className="text-5xl">{selected.emoji}</span>
                  <div>
                    <h2 className="font-head text-xl font-bold">{selected.label}</h2>
                    <span
                      className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset ${
                        CATEGORY_COLORS[selected.category] ||
                        'bg-muted text-muted-foreground ring-border'
                      }`}
                    >
                      {CATEGORY_LABELS[selected.category]}
                    </span>
                  </div>
                </div>

                <p className="text-sm text-muted-foreground">{selected.description}</p>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Recognition</p>
                    <p className="mt-1 text-xs font-semibold">{selected.recognitionType}</p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Reference status</p>
                    <p className="mt-1 text-xs font-semibold">{selected.recognitionStatus}</p>
                  </div>
                </div>
                  {selected.referenceUrl && selected.validationState === 'pending-validation' && (
                    <a
                      href={selected.referenceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-block text-xs font-medium text-brand-deep underline"
                    >
                      Open ISLRTC dictionary (word-level reference pending)
                    </a>
                  )}

                <p className="mt-3 text-xs text-muted-foreground">
                  Visual instruction: {selected.visual}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${
                    selected.validationState === 'active'
                      ? 'bg-teal-500/10 text-teal-700 dark:text-teal-300'
                      : 'bg-muted text-muted-foreground'
                  }`}>
                    {selected.validationState === 'active'
                      ? 'Active for webcam recognition'
                      : selected.validationState === 'pending-validation'
                        ? 'Pending · verification required; not active for live recognition'
                        : 'Disabled · not available for live recognition'}
                  </span>
                  <span className="rounded-full bg-muted px-2 py-1 text-[10px] text-muted-foreground">
                    Physical test: {selected.physicalTestStatus || 'not-tested'}
                  </span>
                </div>

                <div className="mt-4 rounded-xl bg-muted/50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Finger pattern
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-1.5">
                    {(selected.pattern || '-----').split('').map((bit, idx) => {
                      const names = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']
                      return (
                        <div
                          key={idx}
                          className={`flex h-14 w-12 flex-col items-center justify-center rounded-lg text-sm transition-colors ${
                            bit === '1'
                              ? 'bg-gradient-to-br from-brand to-brand-deep text-white shadow-md shadow-brand/30'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          <span className="font-mono text-base font-bold">{bit}</span>
                          <span className="text-[9px] opacity-80">{names[idx].slice(0, 3)}</span>
                        </div>
                      )
                    })}
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    <span className="font-mono">1</span> = finger extended,{' '}
                    <span className="font-mono">0</span> = finger folded
                  </p>
                </div>

                <div className="mt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Example usage
                  </p>
                  <p className="mt-1.5 rounded-xl border border-brand/20 bg-brand-soft/40 p-3 text-sm italic text-brand-deep">
                    "{selected.example}"
                  </p>
                </div>

                <div className="mt-5 flex justify-end gap-2">
                  <button
                    onClick={() => handlePlay(selected)}
                    className="flex h-9 items-center rounded-full border border-border px-4 text-sm font-medium hover:bg-muted"
                  >
                    <Volume2 className="mr-2 h-4 w-4" /> Hear it
                  </button>
                  <button
                    onClick={() => setSelected(null)}
                    className="flex h-9 items-center rounded-full bg-gradient-to-r from-brand to-brand-deep px-4 text-sm font-semibold text-white shadow-md shadow-brand/30 hover:shadow-lg hover:shadow-brand/40"
                  >
                    Close
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

// ============================================
// Practice mode — flashcards with scoring
// ============================================
function PracticeMode({ onPlay, gestures }) {
  const [round, setRound] = useState(0)
  const [score, setScore] = useState({ correct: 0, total: 0 })
  const [streak, setStreak] = useState(0)
  const [bestStreak, setBestStreak] = useState(0)
  const [answered, setAnswered] = useState(null)
  const [history, setHistory] = useState([])

  const quiz = useMemo(() => {
    const pool = [...gestures].filter((gesture) => (
      gesture.pattern &&
      (gesture.recognitionType === 'static-fingers' || gesture.recognitionType === 'static_fingers')
    ))
    const choices = []
    while (choices.length < 4 && pool.length > 0) {
      const idx = Math.floor(Math.random() * pool.length)
      choices.push(pool.splice(idx, 1)[0])
    }
    const prompt = choices[Math.floor(Math.random() * choices.length)]
    return { prompt, choices }
  }, [round, gestures])

  const handlePick = (g) => {
    if (answered) return
    const correct = g.pattern === quiz.prompt.pattern
    setAnswered(g.pattern)
    setScore((s) => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }))
    api(`/api/gestures/${quiz.prompt.id}/progress`, {
      method: 'POST',
      body: JSON.stringify({ correct }),
    }).catch(() => {})

    if (correct) {
      const newStreak = streak + 1
      setStreak(newStreak)
      if (newStreak > bestStreak) setBestStreak(newStreak)
      toast.success('Correct! 🎉', {
        description:
          newStreak >= 3 ? `${newStreak} in a row — keep it up!` : undefined,
      })
    } else {
      setStreak(0)
      toast.error('Not quite', {
        description: `That was "${quiz.prompt.label}".`,
      })
    }
    setHistory((h) => [{ prompt: quiz.prompt, chosen: g, correct }, ...h].slice(0, 10))
  }

  const next = () => {
    setAnswered(null)
    setRound((r) => r + 1)
  }

  const accuracy = score.total > 0 ? Math.round((score.correct / score.total) * 100) : 0

  return (
    <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xl shadow-black/5">
        {/* Top stats bar */}
        <div className="flex items-center justify-between border-b border-border bg-muted/40 px-5 py-3">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-xs">
              <Trophy className="h-3.5 w-3.5 text-gold" />
              <span className="font-mono font-semibold">
                {score.correct}/{score.total}
              </span>
              <span className="text-muted-foreground">·</span>
              <span className="text-muted-foreground">{accuracy}%</span>
            </div>
            {streak > 0 && (
              <div className="flex items-center gap-1.5 text-xs">
                <Flame className="h-3.5 w-3.5 text-orange-500" />
                <span className="font-mono font-semibold text-orange-600 dark:text-orange-400">
                  {streak} streak
                </span>
              </div>
            )}
          </div>
          <span className="text-xs text-muted-foreground">Round {round + 1}</span>
        </div>

        {/* Prompt */}
        <div className="relative overflow-hidden bg-gradient-to-br from-brand-soft/40 via-card to-teal-soft/40 p-8 text-center">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage: 'radial-gradient(circle, currentColor 1px, transparent 1px)',
              backgroundSize: '16px 16px',
            }}
          />
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Show this sign
          </p>
          <motion.div
            key={quiz.prompt.label}
            initial={{ scale: 0.6, opacity: 0, rotate: -10 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="animate-float mx-auto mt-3 text-8xl"
          >
            {quiz.prompt.emoji}
          </motion.div>
          <p className="mt-3 font-head text-2xl font-bold">{quiz.prompt.label}</p>
          <button
            onClick={() => onPlay(quiz.prompt)}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-deep hover:underline"
          >
            <Volume2 className="h-3 w-3" /> Hear pronunciation
          </button>
        </div>

        {/* Choices */}
        <div className="p-5">
          <div className="grid grid-cols-2 gap-2">
            {quiz.choices.map((c) => {
              const isCorrect = c.pattern === quiz.prompt.pattern
              const isChosen = answered === c.pattern
              let cls =
                'border-border bg-card hover:border-brand hover:bg-brand-soft/40 hover:shadow-md'
              if (answered) {
                if (isCorrect)
                  cls = 'border-green-500 bg-green-500/10 text-green-700 dark:text-green-300'
                else if (isChosen)
                  cls = 'border-red-500 bg-red-500/10 text-red-700 dark:text-red-300'
                else cls = 'border-border bg-muted/40 opacity-60'
              }
              return (
                <button
                  key={c.pattern}
                  onClick={() => handlePick(c)}
                  disabled={!!answered}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-all ${cls}`}
                >
                  <span className="text-2xl">{c.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-medium">{c.label}</p>
                    <p className="font-mono text-[10px] opacity-70">{c.pattern}</p>
                  </div>
                  {answered && isCorrect && (
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                  )}
                  {answered && isChosen && !isCorrect && (
                    <XCircle className="h-5 w-5 text-red-500" />
                  )}
                </button>
              )
            })}
          </div>

          {answered && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 flex items-center justify-between rounded-xl bg-muted/50 p-3"
            >
              <p className="text-sm text-muted-foreground">
                {answered === quiz.prompt.pattern ? (
                  <span className="font-semibold text-green-600 dark:text-green-400">
                    ✓ Correct!
                  </span>
                ) : (
                  <>
                    The answer was{' '}
                    <span className="font-semibold text-foreground">
                      {quiz.prompt.label}
                    </span>
                  </>
                )}
              </p>
              <button
                onClick={next}
                className="flex h-9 items-center rounded-full bg-gradient-to-r from-brand to-brand-deep px-4 text-sm font-semibold text-white shadow-md shadow-brand/30 hover:shadow-lg hover:shadow-brand/40"
              >
                Next round <ArrowRight className="ml-2 h-4 w-4" />
              </button>
            </motion.div>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-md shadow-black/5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-head text-sm font-semibold">
            <GraduationCap className="h-4 w-4 text-brand" /> Recent rounds
          </h3>
          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1 text-muted-foreground">
              <Flame className="h-3 w-3 text-orange-500" />
              <span className="font-mono font-semibold text-foreground">{bestStreak}</span>
              best
            </div>
          </div>
        </div>

        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <GraduationCap className="h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm font-medium">No rounds yet</p>
            <p className="text-xs text-muted-foreground">
              Pick an answer above to start tracking your progress.
            </p>
          </div>
        ) : (
          <ul className="space-y-1.5">
            <AnimatePresence initial={false}>
              {history.map((h, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  className="flex items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2 text-xs"
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="text-lg">{h.prompt.emoji}</span>
                    <span className="truncate font-medium">{h.prompt.label}</span>
                  </div>
                  {h.correct ? (
                    <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-green-500" />
                  ) : (
                    <XCircle className="h-4 w-4 flex-shrink-0 text-red-500" />
                  )}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}

        <div className="mt-5 rounded-xl bg-gradient-to-br from-brand-soft/60 to-teal-soft/40 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-deep">
            How to play
          </p>
          <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-muted-foreground">
            <li>A prompt appears showing the sign to perform.</li>
            <li>Pick the matching gesture from 4 choices.</li>
            <li>Each correct answer bumps your score and streak.</li>
            <li>Try to beat your best streak!</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
