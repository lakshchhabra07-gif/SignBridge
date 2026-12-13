import assert from 'node:assert/strict'
import { speakEnglishSentence, stopSpeaking } from '../src/lib/speech.js'

const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
const originalUtterance = Object.getOwnPropertyDescriptor(
  globalThis,
  'SpeechSynthesisUtterance',
)

const voices = [
  { voiceURI: 'hindi', lang: 'hi-IN', default: true },
  { voiceURI: 'english-us', lang: 'en-US', localService: true },
  { voiceURI: 'english-gb', lang: 'en-GB', default: true },
]
const spoken = []
let activeUtterances = []
let cancelCount = 0

class MockSpeechSynthesisUtterance {
  constructor(text) {
    this.text = text
  }
}

globalThis.SpeechSynthesisUtterance = MockSpeechSynthesisUtterance
globalThis.window = {
  speechSynthesis: {
    cancel() {
      cancelCount += 1
      activeUtterances = []
    },
    getVoices() {
      return voices
    },
    speak(utterance) {
      activeUtterances.push(utterance)
      spoken.push(utterance)
    },
  },
}

try {
  const settings = {
    speechRate: 1.2,
    speechPitch: 0.9,
    speechLang: 'en-GB',
    voiceURI: 'hindi',
  }

  assert.equal(speakEnglishSentence('  Hello, thank you.  ', settings, 1.5), true)
  assert.equal(spoken.length, 1)
  assert.equal(spoken[0].text, 'Hello, thank you.')
  assert.ok(Math.abs(spoken[0].rate - 1.8) < Number.EPSILON * 2)
  assert.equal(spoken[0].pitch, 0.9)
  assert.equal(spoken[0].lang, 'en-GB')
  assert.equal(spoken[0].voice.voiceURI, 'english-gb')

  assert.equal(speakEnglishSentence('I love you.', settings), true)
  assert.equal(spoken.length, 2)
  assert.equal(spoken[1].text, 'I love you.')
  assert.equal(activeUtterances.length, 1)
  assert.equal(cancelCount, 2, 'starting another sentence cancels the previous speech')

  stopSpeaking()
  assert.equal(activeUtterances.length, 0)
  assert.equal(cancelCount, 3)

  globalThis.window = {}
  assert.equal(speakEnglishSentence('Hello.', settings), false)
  assert.equal(spoken.length, 2, 'visual playback can proceed without speech synthesis')
} finally {
  if (originalWindow) {
    Object.defineProperty(globalThis, 'window', originalWindow)
  } else {
    delete globalThis.window
  }
  if (originalUtterance) {
    Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', originalUtterance)
  } else {
    delete globalThis.SpeechSynthesisUtterance
  }
}

console.log('Speech playback checks passed: sentence-level speech, settings, cancellation, and fallback')
