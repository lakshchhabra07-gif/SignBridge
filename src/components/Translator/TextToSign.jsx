import { useState } from 'react'
import { toast } from 'react-hot-toast'
import { ArrowRight, Sparkles, Star, Volume2 } from 'lucide-react'
import { useSignBridge } from '../../store/useSignBridge'
import { speak } from '../../lib/speech'
import { SignVisualSequence } from './SignVisualSequence'
import { useGestureTranslation } from './useGestureCatalog'

const QUICK_PHRASES = [
  'Hello, how are you?',
  'Where is the restroom?',
  'I need help, please.',
  'Thank you so much!',
  'Nice to meet you.',
  'Can you repeat that?',
]

export function TextToSign() {
  const settings = useSignBridge((s) => s.settings)
  const phrases = useSignBridge((s) => s.phrases)
  const addPhrase = useSignBridge((s) => s.addPhrase)
  const addHistory = useSignBridge((s) => s.addHistory)

  const [input, setInput] = useState('')
  const [preview, setPreview] = useState(null)
  const previewTranslation = useGestureTranslation(preview)

  const handleTranslate = () => {
    const phrase = input.trim()
    if (!phrase) {
      toast.error('Type a phrase first.')
      return
    }
    setPreview(phrase)
    speak(phrase, {
      rate: settings.speechRate,
      pitch: settings.speechPitch,
      lang: settings.speechLang,
      voiceURI: settings.voiceURI,
    })
    addHistory({ name: phrase, source: 'text' })
  }

  const handleSave = () => {
    const phrase = input.trim() || preview
    if (!phrase) {
      toast.error('Nothing to save yet.')
      return
    }
    addPhrase(phrase, 'Text')
    toast.success('Saved to your phrases.')
  }

  const handleQuickPhrase = (text) => {
    setInput(text)
    setPreview(text)
    speak(text, {
      rate: settings.speechRate,
      pitch: settings.speechPitch,
      lang: settings.speechLang,
      voiceURI: settings.voiceURI,
    })
    addHistory({ name: text, source: 'text' })
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* Input side */}
      <div className="space-y-4">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <h3 className="mb-1 font-head text-base font-semibold">Type a phrase</h3>
          <p className="mb-3 text-xs text-muted-foreground">
            SignBridge will read it aloud using your browser's speech synthesis.
          </p>
          <textarea
            rows={4}
            placeholder="e.g. Where is the restroom?"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="w-full resize-y rounded-md border border-border bg-background p-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={handleTranslate}
              className="flex h-9 items-center rounded-full bg-gradient-to-r from-brand to-brand-deep px-5 text-sm font-semibold text-white shadow-md shadow-brand/30 hover:shadow-lg hover:shadow-brand/40"
            >
              Translate
              <ArrowRight className="ml-2 h-4 w-4" />
            </button>
            <button
              onClick={handleSave}
              className="flex h-9 items-center rounded-full border border-border px-5 text-sm font-medium hover:bg-muted"
            >
              <Star className="mr-2 h-4 w-4" />
              Save phrase
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <h3 className="mb-3 flex items-center gap-2 font-head text-sm font-semibold">
            <Sparkles className="h-4 w-4 text-brand" />
            Quick phrases
          </h3>
          <div className="flex flex-wrap gap-2">
            {QUICK_PHRASES.map((p) => (
              <button
                key={p}
                onClick={() => handleQuickPhrase(p)}
                className="rounded-full border border-border bg-muted/40 px-3 py-1.5 text-xs text-foreground transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand-deep"
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {phrases.length > 0 && (
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h3 className="mb-3 font-head text-sm font-semibold">Your saved phrases</h3>
            <ul className="space-y-1.5">
              {phrases.slice(0, 5).map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2 text-sm"
                >
                  <span className="truncate">{p.text}</span>
                  <button
                    onClick={() => handleQuickPhrase(p.text)}
                    className="ml-3 flex h-7 w-7 items-center justify-center rounded-full bg-brand-soft text-brand-deep hover:bg-brand hover:text-white"
                    aria-label="Play"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <SignVisualSequence
          text={preview}
          sequence={previewTranslation.sequence}
          loading={previewTranslation.loading}
          error={previewTranslation.error}
        />
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Original text</p>
          <p className="mt-1 font-head text-2xl font-semibold">{preview || '—'}</p>
          <button
            onClick={() =>
              preview &&
              speak(preview, {
                rate: settings.speechRate,
                pitch: settings.speechPitch,
                lang: settings.speechLang,
                voiceURI: settings.voiceURI,
              })
            }
            disabled={!preview}
            className="mt-4 flex h-9 items-center rounded-full border border-border px-4 text-sm font-medium disabled:opacity-50 hover:bg-muted"
          >
            <Volume2 className="mr-2 h-4 w-4" /> Replay speech
          </button>
        </div>
      </div>
    </div>
  )
}
