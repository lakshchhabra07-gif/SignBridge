import assert from 'node:assert/strict'
import {
  ACTIVE_GESTURES,
  createGestureMap,
  DISABLED_GESTURES,
  GESTURES,
  PENDING_GESTURES,
} from '../src/lib/gestures.js'
import {
  STATIC_GESTURE_CANDIDATES,
  STATIC_GESTURE_RULES,
} from '../src/lib/staticRecognizer.js'
import { GESTURE_SEED_DATA } from '../backend/seeds/seed.js'
import {
  GESTURE_VOCABULARY_SEED_DATA,
  PENDING_GESTURE_SEED_DATA,
} from '../backend/seeds/gestureVocabularySeed.js'

const baselineGestures = GESTURES.filter((gesture) => !gesture.gestureCode)
const frontendById = new Map(baselineGestures.map((gesture) => [gesture.id, gesture]))
const allFrontendById = new Map(GESTURES.map((gesture) => [gesture.id, gesture]))
const seedById = new Map(GESTURE_SEED_DATA.map((gesture) => [gesture[0], gesture]))
const pendingSeedByCode = new Map(PENDING_GESTURE_SEED_DATA.map((gesture) => [gesture.code, gesture]))
const databaseLabelAliases = new Map([[9, 'Letter L']])
const expectedOriginalPatterns = [
  [2, 'Yes', '00000'],
  [1, 'Hello', '11111'],
  [3, 'Good', '10000'],
  [4, 'Wait', '01000'],
  [5, 'Peace', '01100'],
  [6, 'Three', '01110'],
  [7, 'Four', '01111'],
  [8, 'Call Me', '10001'],
  [9, 'L - Love', '11000'],
  [10, 'I Love You', '11001'],
  [12, 'Please', '11100'],
  [13, 'Thank You', '00111'],
  [37, 'Hang Loose', '01001'],
  [18, 'Six', '00001'],
  [15, 'No', '00100'],
]

assert.equal(allFrontendById.size, GESTURES.length, 'frontend gesture IDs must be unique')
assert.equal(frontendById.size, 37, 'the original library IDs remain unchanged')
assert.equal(seedById.size, GESTURE_SEED_DATA.length, 'seed gesture IDs must be unique')
assert.equal(frontendById.size, seedById.size, 'frontend and seed must retain the same gesture IDs')
assert.equal(GESTURES.length, 54, 'the shared catalog contains 37 originals and 17 new candidates')
assert.equal(PENDING_GESTURE_SEED_DATA.length, 17)
assert.equal(pendingSeedByCode.size, PENDING_GESTURE_SEED_DATA.length)
assert.equal(GESTURE_VOCABULARY_SEED_DATA.length, 18)

for (const frontendGesture of baselineGestures) {
  const seed = seedById.get(frontendGesture.id)
  assert.ok(seed, `${frontendGesture.label} must have a stable seed ID`)
  const [
    , seedLabel, , seedDescription, seedExample, seedType, seedPattern,
    seedDifficulty, seedStatus, seedVisual,
  ] = seed
  const databaseType = frontendGesture.recognitionType.replaceAll('-', '_')

  assert.equal(
    seedLabel,
    databaseLabelAliases.get(frontendGesture.id) || frontendGesture.label,
    `${frontendGesture.label} database label or preserved alias`,
  )
  assert.equal(seedDescription, frontendGesture.description, `${frontendGesture.label} description`)
  assert.equal(seedExample, frontendGesture.example, `${frontendGesture.label} example`)
  assert.equal(seedType, databaseType, `${frontendGesture.label} recognition type`)
  assert.equal(seedPattern, frontendGesture.pattern, `${frontendGesture.label} pattern`)
  assert.equal(seedDifficulty, frontendGesture.difficulty, `${frontendGesture.label} difficulty`)
  assert.equal(seedStatus, frontendGesture.recognitionStatus, `${frontendGesture.label} reference status`)
  assert.equal(seedVisual, frontendGesture.visual, `${frontendGesture.label} visual metadata`)
  assert.equal(
    frontendGesture.webcamSupported,
    frontendGesture.validationState === 'active',
    `${frontendGesture.label} must be active only after webcam validation`,
  )
}

for (const [id, label, pattern] of expectedOriginalPatterns) {
  const gesture = frontendById.get(id)
  assert.equal(gesture?.label, label)
  assert.equal(gesture?.pattern, pattern)
  assert.equal(gesture?.recognitionImplementation, 'static')
  assert.equal(gesture?.validationState, 'active')
  assert.equal(gesture?.webcamSupported, true)
  assert.equal(gesture?.recognitionType, 'static-fingers')
  assert.equal(
    STATIC_GESTURE_CANDIDATES.find((candidate) => candidate.id === id)?.pattern,
    pattern,
  )
}

assert.equal(ACTIVE_GESTURES.length, 15, 'the 15 legacy evaluation patterns are restored')
assert.equal(PENDING_GESTURES.length, 17)
assert.equal(DISABLED_GESTURES.length, 22)
assert.equal(STATIC_GESTURE_CANDIDATES.length, 15)
assert.equal(STATIC_GESTURE_RULES.length, 15)
assert.ok(DISABLED_GESTURES.some(({ id }) => id === 16), 'conflicting One record remains disabled')
assert.ok(DISABLED_GESTURES.some(({ id }) => id === 17), 'conflicting Five record remains disabled')
assert.equal(frontendById.get(16).pattern, null)
assert.equal(frontendById.get(17).pattern, null)
assert.equal(GESTURES.filter(({ label }) => label === 'Help').length, 1)
assert.equal(allFrontendById.get(35).validationState, 'disabled')
for (const gesture of PENDING_GESTURES) {
  const seed = pendingSeedByCode.get(gesture.gestureCode)
  assert.ok(seed, `${gesture.label} must have an idempotent database seed`)
  assert.equal(seed.id, gesture.id)
  assert.equal(seed.name, gesture.label)
  assert.equal(seed.emoji, gesture.emoji)
  assert.equal(seed.referenceUrl, gesture.referenceUrl)
  assert.equal(gesture.pattern, null, `${gesture.label} has no unverified hand pattern`)
  assert.equal(gesture.validationState, 'pending-validation')
  assert.equal(gesture.webcamSupported, false)
  assert.equal(gesture.recognitionImplementation, 'unsupported')
  assert.equal(seed.recognitionType, 'illustrative')
}
assert.equal(
  createGestureMap(ACTIVE_GESTURES)['01000'].label,
  'Wait',
  'the original Wait label owns the 01000 mapping; One cannot overwrite it',
)
assert.equal(
  createGestureMap(ACTIVE_GESTURES)['00111'].label,
  'Thank You',
  'the original Thank You label owns the 00111 mapping; Five cannot overwrite it',
)

assert.throws(
  () => createGestureMap([
    { id: 100, label: 'Duplicate A', pattern: '10101', recognitionType: 'static-fingers', validationState: 'active' },
    { id: 101, label: 'Duplicate B', pattern: '10101', recognitionType: 'static-fingers', validationState: 'active' },
  ]),
  /Duplicate static gesture pattern/,
  'duplicate patterns must fail instead of silently overwriting',
)

console.log('Gesture vocabulary checks passed: 15 mappings, stable IDs, states, and database metadata')
