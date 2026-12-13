import { useState, useRef, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'react-hot-toast'
import {
  Send,
  Mic,
  MicOff,
  Hand,
  Trash2,
  User,
  Keyboard,
  MessagesSquare,
} from 'lucide-react'
import { useSignBridge } from '../../store/useSignBridge'
import { api } from '../../lib/api'
import { SignToText } from '../Translator/SignToText'
import {
  speak,
  getSpeechRecognitionConstructor,
  isSpeechRecognitionSupported,
} from '../../lib/speech'

export function ConversationMode() {
  const settings = useSignBridge((s) => s.settings)
  const addHistory = useSignBridge((s) => s.addHistory)
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [listening, setListening] = useState(false)
  const recognizerRef = useRef(null)
  const scrollRef = useRef(null)
  const [conversationId, setConversationId] = useState(null)

  const supported = isSpeechRecognitionSupported()

  useEffect(() => {
    api('/api/conversations')
      .then(async ({ conversations }) => {
        if (conversations?.length) {
          const conversation = conversations[0]
          setConversationId(conversation.conversation_id)
          const { messages: stored } = await api(`/api/conversations/${conversation.conversation_id}/messages`)
          setMessages(stored.map((item) => ({
            id: item.message_id,
            sender: item.sender_type === 'me' ? 'me' : 'them',
            text: item.message_text,
            timestamp: new Date(item.created_at).getTime(),
          })))
        } else {
          const { conversationId: id } = await api('/api/conversations', {
            method: 'POST',
            body: JSON.stringify({ title: 'SignBridge Conversation' }),
          })
          setConversationId(id)
        }
      })
      .catch(() => {})
  }, [])

  // Auto-scroll to bottom when a new message arrives.
  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages])

  const sendMessage = useCallback((text, sender, { recordHistory = true } = {}) => {
    if (!text.trim()) return
    const msg = {
      id: Math.random().toString(36).slice(2),
      sender,
      text: text.trim(),
      timestamp: Date.now(),
    }
    setMessages((m) => [...m, msg])
    if (recordHistory) {
      addHistory({ name: text, source: sender === 'me' ? 'sign' : 'text' })
    }
    if (conversationId) {
      api(`/api/conversations/${conversationId}/messages`, {
        method: 'POST',
        body: JSON.stringify({
          senderType: sender,
          messageText: text.trim(),
        }),
      }).catch(() => {})
    }

    speak(text, {
      rate: settings.speechRate,
      pitch: settings.speechPitch,
      lang: settings.speechLang,
      voiceURI: settings.voiceURI,
    })
  }, [addHistory, conversationId, settings])

  const handleSignRecognized = useCallback((gesture) => {
    sendMessage(gesture.label, 'me', { recordHistory: false })
  }, [sendMessage])

  const handleSend = () => {
    if (!draft.trim()) return
    sendMessage(draft, 'them') // text typed by the hearing party
    setDraft('')
  }

  const handleStartListening = () => {
    if (!supported) {
      toast.error("Speech recognition isn't supported in this browser.")
      return
    }
    if (listening) return
    const Ctor = getSpeechRecognitionConstructor()
    if (!Ctor) return
    const recognizer = new Ctor()
    recognizer.continuous = false
    recognizer.interimResults = false
    recognizer.lang = settings.speechLang

    recognizer.onstart = () => setListening(true)
    recognizer.onresult = (event) => {
      const transcript = event.results[0][0].transcript
      sendMessage(transcript, 'them')
    }
    recognizer.onerror = (e) => {
      toast.error(`Couldn't catch that (${e.error}).`)
    }
    recognizer.onend = () => setListening(false)
    recognizerRef.current = recognizer
    recognizer.start()
  }

  const handleStopListening = () => {
    recognizerRef.current?.stop()
  }

  const handleClearChat = async () => {
    if (conversationId) {
      await api(`/api/conversations/${conversationId}`, { method: 'DELETE' }).catch(() => {})
    }
    setMessages([])
    try {
      const { conversationId: id } = await api('/api/conversations', {
        method: 'POST',
        body: JSON.stringify({ title: 'SignBridge Conversation' }),
      })
      setConversationId(id)
      toast.success('Conversation cleared.')
    } catch {
      setConversationId(null)
    }
  }

  return (
    <div className="relative bg-background">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-64 -z-10 sb-grid-bg opacity-50"
      />
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-6"
        >
          <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand-deep">
            <MessagesSquare className="h-3 w-3" /> Real-time
          </p>
          <h1 className="font-head text-2xl font-bold tracking-tight sm:text-3xl">
            Conversation Mode
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Combine recognized static signs with typed or spoken messages in a
            shared text conversation. Text is not converted into natural ISL signs.
          </p>
        </motion.div>

        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-lg shadow-black/5">
          <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-3">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-xs font-medium text-brand-deep">
                <Hand className="h-3.5 w-3.5" /> You (Sign)
              </span>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <User className="h-3.5 w-3.5" /> Other Person (Text/Voice)
              </span>
            </div>
            {messages.length > 0 && (
              <button
                onClick={handleClearChat}
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-red-600"
              >
                <Trash2 className="h-3 w-3" /> Clear chat
              </button>
            )}
          </div>

          <div ref={scrollRef} className="h-[460px] overflow-y-auto p-5 sb-scroll">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                <div className="text-6xl">💬</div>
                <p className="text-sm font-medium">Start the conversation</p>
                <p className="max-w-sm text-xs text-muted-foreground">
                  Use the buttons below to send a message as the signer, or type
                  a message as the other person. Every message is spoken aloud
                  automatically.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.sender === 'me' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
                        m.sender === 'me'
                          ? 'rounded-br-sm bg-foreground text-background'
                          : 'rounded-bl-sm bg-muted text-foreground'
                      }`}
                    >
                      <p>{m.text}</p>
                      <p
                        className={`mt-1 text-[10px] ${
                          m.sender === 'me' ? 'text-background/60' : 'text-muted-foreground'
                        }`}
                      >
                        {new Date(m.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sign side actions */}
          <div className="border-t border-border bg-muted/30 p-3">
            <div className="mb-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Hand className="h-3.5 w-3.5 text-brand" />
              Sign side — start the camera; recognized signs are added to the conversation.
            </div>
            <SignToText active={true} compact onRecognized={handleSignRecognized} />
          </div>

          {/* Text side input */}
          <div className="flex items-center gap-2 border-t border-border p-3">
            {listening ? (
              <button
                onClick={handleStopListening}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-red-500 text-white"
                aria-label="Stop listening"
              >
                <MicOff className="h-4 w-4" />
              </button>
            ) : (
              <button
                onClick={handleStartListening}
                disabled={!supported}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border disabled:opacity-50 hover:bg-muted"
                aria-label="Start voice input"
                title={supported ? 'Voice input' : 'Voice not supported in this browser'}
              >
                <Mic className="h-4 w-4" />
              </button>
            )}
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Type a message as the other person…"
              className="flex-1 rounded-full border border-border bg-background px-4 py-2 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
            <button
              onClick={handleSend}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-deep text-white"
              aria-label="Send"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-muted/30 p-4">
            <h3 className="mb-2 flex items-center gap-2 font-head text-sm font-semibold">
              <Hand className="h-4 w-4 text-brand" /> For the signer
            </h3>
            <p className="text-xs text-muted-foreground">
              Start the camera above to detect static signs; recognized signs are
              added to this conversation. Dynamic signs are not enabled until an
              authoritative ISL performance has been verified.
            </p>
          </div>
          <div className="rounded-xl bg-muted/30 p-4">
            <h3 className="mb-2 flex items-center gap-2 font-head text-sm font-semibold">
              <Keyboard className="h-4 w-4 text-teal" /> For the speaker
            </h3>
            <p className="text-xs text-muted-foreground">
              Type or speak your message using the input below — every message
              is spoken aloud using your browser's text-to-speech voice.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
