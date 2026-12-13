import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react'
import { getGestureDisplayStatus } from '../../lib/gestureTranslation'
import { speakEnglishSentence, stopSpeaking } from '../../lib/speech'
import { useSignBridge } from '../../store/useSignBridge'

const PLAYBACK_INTERVAL_MS = 2200

function getStepTitle(step) {
  return step.gesture?.label || step.matchedText
}

export function SignVisualSequence({
  text,
  sequence = [],
  loading = false,
  error = null,
}) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [playbackSpeed, setPlaybackSpeed] = useState(1)
  const [playbackRun, setPlaybackRun] = useState(0)
  const speechSettings = useSignBridge((state) => state.settings)
  const currentStep = sequence[currentIndex] || null
  const currentGesture = currentStep?.gesture || null

  useEffect(() => {
    setCurrentIndex(0)
    setPlaying(false)
  }, [text])

  useEffect(() => () => stopSpeaking(), [])

  useEffect(() => {
    if (!playing || !currentStep) return undefined

    const timeout = window.setTimeout(() => {
      if (currentIndex < sequence.length - 1) {
        setCurrentIndex((index) => index + 1)
      } else {
        setPlaying(false)
      }
    }, PLAYBACK_INTERVAL_MS / playbackSpeed)

    return () => window.clearTimeout(timeout)
  }, [currentIndex, currentStep, playbackRun, playbackSpeed, playing, sequence.length])

  const handlePrevious = () => {
    setPlaying(false)
    stopSpeaking()
    setCurrentIndex((index) => Math.max(0, index - 1))
  }

  const handleNext = () => {
    setPlaying(false)
    stopSpeaking()
    setCurrentIndex((index) => Math.min(sequence.length - 1, index + 1))
  }

  const speakSentence = () => {
    speakEnglishSentence(text, speechSettings, playbackSpeed)
  }

  const handlePlayAll = () => {
    if (!sequence.length) return
    if (playing) {
      setPlaying(false)
      stopSpeaking()
      return
    }
    if (currentIndex >= sequence.length - 1) setCurrentIndex(0)
    setPlaybackRun((run) => run + 1)
    setPlaying(true)
    speakSentence()
  }

  const handleReplay = () => {
    if (!sequence.length) return
    setCurrentIndex(0)
    setPlaybackRun((run) => run + 1)
    setPlaying(true)
    speakSentence()
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-brand">
            Sign Preview
          </p>
          <h3 className="mt-1 font-head text-lg font-semibold">Visual sign sequence</h3>
        </div>
        {sequence.length > 0 && (
          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
            Sign {currentIndex + 1} of {sequence.length}
          </span>
        )}
      </div>

      {loading ? (
        <div className="flex min-h-64 items-center justify-center rounded-xl bg-muted/50 text-sm text-muted-foreground">
          Loading gesture library…
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex min-h-64 items-center justify-center gap-2 rounded-xl bg-red-500/10 p-5 text-center text-sm text-red-700 dark:text-red-300"
        >
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>Could not load gestures from the library: {error}</span>
        </div>
      ) : !text ? (
        <div className="flex min-h-64 items-center justify-center rounded-xl bg-muted/50 px-6 text-center text-sm text-muted-foreground">
          Enter or speak text to preview matching gestures.
        </div>
      ) : sequence.length === 0 ? (
        <div className="flex min-h-64 items-center justify-center rounded-xl bg-muted/50 px-6 text-center text-sm text-muted-foreground">
          No words were found in this input.
        </div>
      ) : (
        <>
          <div className="relative flex min-h-64 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-brand-soft/30 via-muted to-teal-soft/30 p-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${currentStep?.gesture?.id ?? 'unknown'}-${currentStep?.startIndex}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="w-full max-w-lg text-center"
              >
                {currentStep?.kind === 'unsupported' ? (
                  <div className="mx-auto flex max-w-sm flex-col items-center">
                    <span
                      role="img"
                      aria-label="No matching gesture preview"
                      className="text-8xl leading-none"
                    >
                      ❓
                    </span>
                    <p className="mt-3 font-head text-lg font-semibold">
                      No preview available yet
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      We don’t have a word preview for “{currentStep.matchedText}”.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="mx-auto flex min-h-32 max-w-md flex-col items-center justify-center rounded-lg border border-border bg-background/70 p-5">
                      <span
                        role="img"
                        aria-label={`${currentGesture.label} emoji preview`}
                        className="text-8xl leading-none"
                      >
                        {currentGesture.emoji}
                      </span>
                      <p className="mt-3 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                        Illustrative Preview
                      </p>
                      <p className="mt-2 text-sm text-muted-foreground">
                        Visual representation of this word
                      </p>
                      {currentGesture.visualInstruction && (
                        <p className="mt-2 text-sm font-medium">
                          {currentGesture.visualInstruction}
                        </p>
                      )}
                    </div>

                    <div className="mt-4">
                      <h4 className="font-head text-2xl font-bold">
                        {currentGesture.label}
                      </h4>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {currentGesture.description}
                      </p>
                      <div className="mt-3 flex flex-wrap justify-center gap-2">
                        <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-medium text-brand-deep">
                          {getGestureDisplayStatus(currentGesture)}
                        </span>
                        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                          {currentGesture.category || 'Uncategorized'}
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div
              className="h-full rounded-full bg-brand transition-all duration-300"
              style={{ width: `${((currentIndex + 1) / sequence.length) * 100}%` }}
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrevious}
                disabled={!sequence.length || currentIndex === 0}
                aria-label="Previous sign"
                className="flex h-9 items-center rounded-full border border-border px-3 text-sm disabled:opacity-40 hover:bg-muted"
              >
                <ChevronLeft className="mr-1 h-4 w-4" /> Previous
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={!sequence.length || currentIndex >= sequence.length - 1}
                aria-label="Next sign"
                className="flex h-9 items-center rounded-full border border-border px-3 text-sm disabled:opacity-40 hover:bg-muted"
              >
                Next <ChevronRight className="ml-1 h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePlayAll}
                disabled={!sequence.length}
                className="flex h-9 items-center rounded-full bg-brand px-4 text-sm font-medium text-white disabled:opacity-40"
              >
                {playing ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
                {playing ? 'Pause' : 'Play All'}
              </button>
              <button
                type="button"
                onClick={handleReplay}
                disabled={!sequence.length}
                className="flex h-9 items-center rounded-full border border-border px-3 text-sm disabled:opacity-40 hover:bg-muted"
              >
                <RotateCcw className="mr-2 h-4 w-4" /> Replay
              </button>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                Speed
                <select
                  aria-label="Playback speed"
                  value={playbackSpeed}
                  onChange={(event) => setPlaybackSpeed(Number(event.target.value))}
                  className="h-9 rounded-full border border-border bg-background px-2 text-foreground"
                >
                  <option value={0.5}>0.5×</option>
                  <option value={1}>1×</option>
                  <option value={1.5}>1.5×</option>
                </select>
              </label>
            </div>
          </div>

          {sequence.length > 1 && (
            <div className="mt-4 flex gap-2 overflow-x-auto pb-1" aria-label="Gesture sequence">
              {sequence.map((step, index) => (
                <button
                  key={`${step.gesture?.id ?? step.matchedText}-${step.startIndex}`}
                  type="button"
                  onClick={() => {
                    setPlaying(false)
                    stopSpeaking()
                    setCurrentIndex(index)
                  }}
                  aria-current={index === currentIndex ? 'step' : undefined}
                  className={`shrink-0 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                    index === currentIndex
                      ? 'border-brand bg-brand-soft text-brand-deep'
                      : 'border-border bg-background hover:bg-muted'
                  }`}
                >
                  <span className="mr-1 font-mono">{index + 1}.</span>
                  {getStepTitle(step)}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {text && (
        <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
          Word-by-word previews do not produce a grammatically complete natural ISL sentence.
        </p>
      )}
    </section>
  )
}
