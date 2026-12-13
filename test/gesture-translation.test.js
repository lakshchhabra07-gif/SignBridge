import assert from 'node:assert/strict'
import {
  getGestureDisplayStatus,
  mergeGestureCatalog,
  normalizeGestureRecord,
  translateGestureText,
} from '../src/lib/gestureTranslation.js'
import {
  ACTIVE_GESTURES,
  DISABLED_GESTURES,
  PENDING_GESTURES,
} from '../src/lib/gestures.js'

const catalog = [
  {
    gesture_id: 1,
    gesture_name: 'Hello',
    category_name: 'Greetings',
    description: 'Open hand.',
    recognition_type: 'static_fingers',
    is_active: 1,
    webcam_supported: 1,
    recognition_implementation: 'static',
    physical_test_status: 'passed',
  },
  {
    gesture_id: 2,
    gesture_name: 'I Love You',
    category_name: 'Greetings',
    description: 'Legacy demonstration pattern.',
    recognition_type: 'static_fingers',
    recognition_pattern: '11001',
    is_active: 1,
    webcam_supported: 0,
    recognition_implementation: 'static',
    physical_test_status: 'not-tested',
    visual_instruction: 'Thumb, index and pinky extended.',
  },
  {
    gesture_id: 3,
    gesture_name: 'Goodbye',
    category_name: 'Greetings',
    description: 'Movement-based reference.',
    recognition_type: 'movement',
    is_active: 0,
    webcam_supported: 0,
    recognition_implementation: 'unsupported',
    physical_test_status: 'not-tested',
    visual_instruction: 'Open hand wave.',
  },
]

const phrase = translateGestureText('Hello, I LOVE you! friend', catalog)
assert.deepEqual(
  phrase.sequence.map(({ kind, gesture, matchedText }) => [
    kind,
    gesture?.label || null,
    matchedText,
  ]),
  [
    ['verified', 'Hello', 'hello'],
    ['reference', 'I Love You', 'i love you'],
    ['unsupported', null, 'friend'],
  ],
  'translation preserves word order, matches multiword labels, and does not invent signs',
)
assert.deepEqual(phrase.unsupportedWords, ['friend'])
assert.equal(phrase.sequence[2].gesture, undefined, 'unmatched words have no gesture emoji')

const activeButNotTested = normalizeGestureRecord(catalog[1])
assert.equal(activeButNotTested.isActive, true)
assert.equal(activeButNotTested.isVerified, false)

const inactive = normalizeGestureRecord(catalog[2])
assert.equal(inactive.isActive, false)
assert.equal(inactive.isVerified, false)

const verified = normalizeGestureRecord(catalog[0])
assert.equal(verified.isVerified, true)

const libraryCatalog = mergeGestureCatalog([])
assert.equal(libraryCatalog.length, 54)
assert.equal(
  libraryCatalog.filter(({ validationState }) => validationState === 'active').length,
  15,
)
assert.equal(
  libraryCatalog.filter(({ validationState }) => validationState === 'pending-validation').length,
  17,
)
assert.equal(
  libraryCatalog.filter(({ validationState }) => validationState === 'disabled').length,
  22,
)

for (const gesture of ACTIVE_GESTURES) {
  const [step] = translateGestureText(gesture.label, libraryCatalog).sequence
  assert.equal(step.gesture.id, gesture.id)
  assert.equal(step.gesture.emoji, gesture.emoji)
  assert.equal(step.gesture.validationState, 'active')
  assert.equal(getGestureDisplayStatus(step.gesture), 'Restored baseline · retest')
}

for (const label of ['I Love You', 'Hello', 'Thank You', 'Peace', 'Four']) {
  const [step] = translateGestureText(label, libraryCatalog).sequence
  assert.equal(getGestureDisplayStatus(step.gesture), 'Restored baseline · retest')
  assert.equal(step.gesture.isVerified, false)
}

for (const gesture of DISABLED_GESTURES) {
  const [step] = translateGestureText(gesture.label, libraryCatalog).sequence
  assert.equal(step.kind, 'reference')
  assert.equal(step.gesture.emoji, gesture.emoji)
  assert.equal(step.gesture.validationState, 'disabled')
  assert.equal(
    getGestureDisplayStatus(step.gesture),
    'Reference · not supported by live recognition',
  )
}

for (const gesture of PENDING_GESTURES) {
  const [step] = translateGestureText(gesture.label, libraryCatalog).sequence
  assert.equal(step.gesture.id, gesture.id)
  assert.equal(step.gesture.emoji, gesture.emoji)
  assert.equal(step.gesture.validationState, 'pending-validation')
  assert.equal(step.gesture.pattern, null)
  assert.equal(step.kind, 'reference')
  assert.match(
    getGestureDisplayStatus(step.gesture),
    /^Pending · ISL reference and webcam verification required$/,
  )
}

const waterPreview = translateGestureText('I need water.', libraryCatalog).sequence
assert.equal(waterPreview.find(({ gesture }) => gesture?.label === 'Water')?.gesture.emoji, '💧')
const helpPreview = translateGestureText('Please help me.', libraryCatalog).sequence
assert.equal(
  helpPreview.find(({ gesture }) => gesture?.label === 'Help')?.gesture.validationState,
  'disabled',
  'the existing Help reference stays disabled rather than creating a duplicate',
)

const withoutAssets = normalizeGestureRecord(
  mergeGestureCatalog([catalog[0]]).find((gesture) => gesture.gesture_id === 1),
)
assert.equal(withoutAssets.emoji, '👋')
assert.equal(withoutAssets.isVerified, true)

const databaseBackedWater = mergeGestureCatalog([{
  gesture_id: 38,
  gesture_name: 'Water Reference',
  validation_status: 'disabled',
  is_active: 0,
  emoji: '🚰',
}]).find((gesture) => gesture.id === 38)
assert.equal(databaseBackedWater.validationState, 'disabled')
assert.equal(databaseBackedWater.label, 'Water Reference')
assert.equal(databaseBackedWater.emoji, '🚰')

assert.deepEqual(translateGestureText('   ', catalog).sequence, [])

console.log('Gesture translation checks passed: emoji mapping, statuses, ordering, and fallback')
