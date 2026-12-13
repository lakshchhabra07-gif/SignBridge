// ============================================
// SignBridge — Speech helpers (TTS + STT)
// Wrappers around the Web Speech API so React
// components stay clean.
// ============================================

export function isSpeechSynthesisSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function isSpeechRecognitionSupported() {
  if (typeof window === 'undefined') return false
  return 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window
}

export function getSpeechRecognitionConstructor() {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

export function listVoices() {
  if (!isSpeechSynthesisSupported()) return []
  return window.speechSynthesis.getVoices()
}

export function speak(text, options = {}) {
  if (!isSpeechSynthesisSupported() || !text) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.rate = options.rate ?? 1
  utterance.pitch = options.pitch ?? 1
  utterance.volume = options.volume ?? 1
  utterance.lang = options.lang ?? 'en-US'

  if (options.voiceURI) {
    const voice = listVoices().find((v) => v.voiceURI === options.voiceURI)
    if (voice) utterance.voice = voice
  }
  window.speechSynthesis.speak(utterance)
}

export function speakEnglishSentence(text, settings = {}, playbackSpeed = 1) {
  const sentence = String(text ?? '').trim()
  if (!sentence || !isSpeechSynthesisSupported()) return false

  const voices = listVoices()
  const englishVoices = voices.filter((voice) =>
    voice.lang?.toLowerCase().startsWith('en'),
  )
  const selectedEnglishVoice = englishVoices.find(
    (voice) => voice.voiceURI === settings.voiceURI,
  )
  const localeVoice = englishVoices.find(
    (voice) => voice.lang?.toLowerCase() === settings.speechLang?.toLowerCase(),
  )
  const englishVoice = selectedEnglishVoice ||
    localeVoice ||
    englishVoices.find((voice) => voice.default) ||
    englishVoices.find((voice) => voice.localService) ||
    englishVoices[0]

  speak(sentence, {
    rate: (settings.speechRate ?? 1) * playbackSpeed,
    pitch: settings.speechPitch ?? 1,
    lang: englishVoice?.lang || settings.speechLang || 'en-US',
    voiceURI: englishVoice?.voiceURI ?? settings.voiceURI,
  })
  return true
}

export function stopSpeaking() {
  if (!isSpeechSynthesisSupported()) return
  window.speechSynthesis.cancel()
}

// Common language tags used by SignBridge's UI.
export const SPEECH_LANGUAGES = [
  { code: 'en-US', label: 'English (US)' },
  { code: 'en-GB', label: 'English (UK)' },
  { code: 'hi-IN', label: 'Hindi' },
  { code: 'es-ES', label: 'Spanish' },
  { code: 'fr-FR', label: 'French' },
  { code: 'de-DE', label: 'German' },
  { code: 'it-IT', label: 'Italian' },
  { code: 'ja-JP', label: 'Japanese' },
  { code: 'ko-KR', label: 'Korean' },
  { code: 'zh-CN', label: 'Chinese (Simplified)' },
  { code: 'pt-BR', label: 'Portuguese (Brazil)' },
  { code: 'ru-RU', label: 'Russian' },
  { code: 'ar-SA', label: 'Arabic' },
]
