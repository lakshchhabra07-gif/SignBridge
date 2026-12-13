import assert from 'node:assert/strict'
import { matchSupportedGestureText, normalizeGestureText } from '../src/lib/gestureVocabulary.js'
import { ACTIVE_GESTURES, PENDING_GESTURES } from '../src/lib/gestures.js'

const vocabulary = [
  { id: 1, label: 'Hello', pattern: '11111', validationState: 'active' },
  { id: 2, label: 'I Love You', pattern: '11001', validationState: 'active' },
  { id: 3, label: 'Wait', pattern: '01000', validationState: 'pending-validation' },
]

assert.equal(normalizeGestureText('  I LOVE you?!  '), 'i love you')

const phrase = matchSupportedGestureText('I LOVE YOU!', vocabulary)
assert.deepEqual(
  phrase.matches.map(({ gesture, matchedText }) => [gesture.label, matchedText]),
  [['I Love You', 'i love you']],
  'complete supported phrase is matched before individual words',
)
assert.deepEqual(phrase.unsupportedWords, [])

const mixedText = matchSupportedGestureText('Hello, friend!', vocabulary)
assert.deepEqual(
  mixedText.matches.map(({ gesture }) => gesture.label),
  ['Hello'],
)
assert.deepEqual(mixedText.unsupportedWords, ['friend'])

const pendingOnlyText = matchSupportedGestureText('wait', vocabulary)
assert.equal(pendingOnlyText.matches.length, 0)
assert.deepEqual(pendingOnlyText.unsupportedWords, ['wait'])

const productionVocabulary = matchSupportedGestureText('Hello, I love you.')
assert.deepEqual(
  productionVocabulary.matches.map(({ gesture }) => gesture.label),
  ['Hello', 'I Love You'],
  'restored legacy gestures are available to text and voice previews',
)
assert.deepEqual(productionVocabulary.unsupportedWords, [])
assert.equal(ACTIVE_GESTURES.length, 15)
assert.equal(PENDING_GESTURES.length, 17)
assert.deepEqual(
  matchSupportedGestureText('water, restroom, help').unsupportedWords,
  ['water', 'restroom', 'help'],
  'pending vocabulary must not be emitted as active gesture recognition output',
)

console.log('Gesture vocabulary matching checks passed: phrases, words, and unsupported terms')
