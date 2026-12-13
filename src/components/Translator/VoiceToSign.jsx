import { useState, useEffect, useRef } from 'react'
import { toast } from 'react-hot-toast'
import { Mic, MicOff, AlertCircle, Volume2 } from 'lucide-react'
import { useSignBridge } from '../../store/useSignBridge'
import {
  isSpeechRecognitionSupported,
  getSpeechRecognitionConstructor,
  speak,
  stopSpeaking,
} from '../../lib/speech'
import { SignVisualSequence } from './SignVisualSequence'
import { useGestureTranslation } from './useGestureCatalog'

export function VoiceToSign() {
  const settings = useSignBridge((s) => s.settings)
  const addHistory = useSignBridge((s) => s.addHistory)

  const [listening, setListening] = useState(false)
  const [status, setStatus] = useState('Tap the button and start speaking.')
  const [heard, setHeard] = useState(null)
  const [interim, setInterim] = useState(null)
  const [error, setError] = useState(null)
  const recognizerRef = useRef(null)

  const supported = isSpeechRecognitionSupported()
  const transcriptTranslation = useGestureTranslation(heard)

  useEffect(() => {
    if (!supported) {
      setStatus("Speech recognition isn't supported in this browser — try Chrome or Edge.")
      setError('unsupported')
      return
    }
    const Ctor = getSpeechRecognitionConstructor()
    if (!Ctor) return

    const recognizer = new Ctor()
    recognizer.continuous = false
    recognizer.interimResults = true
    recognizer.lang = settings.speechLang

    recognizer.onstart = () => {
      setListening(true)
      setStatus('Listening — speak now.')
      setError(null)
    }

    recognizer.onresult = (event) => {
      let finalText = ''
      let interimText = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript
        if (event.results[i].isFinal) finalText += transcript
        else interimText += transcript
      }
      if (interimText) setInterim(interimText)
      if (finalText) {
        stopSpeaking()
        setHeard(finalText)
        setInterim(null)
        setStatus('Heard you. Tap the button to try again.')
        addHistory({ name: finalText, source: 'voice' })
      }
    }

    recognizer.onerror = (event) => {
      const messages = {
        'no-speech': 'No speech was detected. Try again.',
        'audio-capture': 'No microphone found. Check your device.',
        'not-allowed': 'Microphone permission was denied.',
        network: 'Network error during recognition.',
      }
      const msg = messages[event.error] || `Couldn't catch that (${event.error}). Try again.`
      setStatus(msg)
      setError(event.error)
      if (event.error === 'not-allowed') {
        toast.error('Microphone access blocked — allow permission in your browser.')
      }
    }

    recognizer.onend = () => {
      setListening(false)
      setInterim(null)
    }

    recognizerRef.current = recognizer
    return () => {
      try {
        recognizer.stop()
      } catch {
        /* already stopped */
      }
    }
  }, [supported, addHistory, settings.speechLang])

  const handleStart = () => {
    if (!recognizerRef.current) return
    try {
      recognizerRef.current.lang = settings.speechLang
      recognizerRef.current.start()
    } catch (startError) {
      const message = startError instanceof Error
        ? startError.message
        : 'Speech recognition could not be started.'
      setStatus(message)
      setError('start-failed')
    }
  }

  const handleReplay = () => {
    if (heard) {
      speak(heard, {
        rate: settings.speechRate,
        pitch: settings.speechPitch,
        lang: settings.speechLang,
        voiceURI: settings.voiceURI,
      })
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-4">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <h3 className="mb-1 font-head text-base font-semibold">Speak a phrase</h3>
          <p className="mb-4 text-xs text-muted-foreground">
            Uses your browser's built-in Speech Recognition. Works best in Chrome or Edge.
            Speaking language: <strong>{settings.speechLang}</strong>
          </p>

          <div className="flex items-center gap-4">
            <button
              onClick={handleStart}
              disabled={!supported || listening}
              className={`flex h-20 w-20 items-center justify-center rounded-full transition-all ${
                listening
                  ? 'animate-pulse bg-red-500 text-white'
                  : 'bg-gradient-to-br from-brand to-brand-deep text-white hover:scale-105'
              }`}
              aria-label={listening ? 'Listening' : 'Start listening'}
            >
              {listening ? <MicOff className="h-8 w-8" /> : <Mic className="h-8 w-8" />}
            </button>

            <div className="flex-1">
              <p className="text-sm font-medium">{listening ? 'Listening…' : 'Ready'}</p>
              <p className="mt-1 text-xs text-muted-foreground">{status}</p>
            </div>
          </div>

          {error === 'unsupported' && (
            <div className="mt-4 flex items-center gap-2 rounded-lg bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
              <AlertCircle className="h-4 w-4" />
              Speech Recognition isn't available in this browser.
            </div>
          )}

          <div className="mt-4 rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
            <p className="font-medium text-foreground">Tips for best results</p>
            <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
              <li>Speak clearly and at a normal pace.</li>
              <li>Use a quiet room if possible.</li>
              <li>Allow microphone access when prompted.</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="mt-5">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Recognized transcript
          </p>
          <p className="mt-1 font-head text-2xl font-semibold">
            {heard || (interim ? `${interim}…` : '—')}
          </p>
          {interim && (
            <p className="mt-1 text-xs italic text-muted-foreground">({interim}…)</p>
          )}
        </div>

        <SignVisualSequence
          text={heard}
          sequence={transcriptTranslation.sequence}
          loading={transcriptTranslation.loading}
          error={transcriptTranslation.error}
        />

        <div className="mt-4 flex gap-2">
          <button
            onClick={handleReplay}
            disabled={!heard}
            className="flex h-9 items-center rounded-full border border-border px-4 text-sm font-medium disabled:opacity-50 hover:bg-muted"
          >
            <Volume2 className="mr-2 h-4 w-4" /> Replay speech
          </button>
        </div>
      </div>
    </div>
  )
}
