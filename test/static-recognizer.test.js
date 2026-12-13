import assert from 'node:assert/strict'
import {
  analyzeHandLandmarks,
  emitConfirmedStaticGesture,
  getAmbiguousStaticPatterns,
  recognizeStaticGesture,
  StaticRecognitionStabilizer,
  STATIC_GESTURE_CANDIDATES,
  STATIC_GESTURE_RULES,
} from '../src/lib/staticRecognizer.js'
import {
  ACTIVE_GESTURES,
  createGestureMap,
  DISABLED_GESTURES,
  PENDING_GESTURES,
} from '../src/lib/gestures.js'

function handWithPattern(pattern) {
  const coordinates = [
    [0, 0],
    [-0.12, -0.05], [-0.18, -0.18], [-0.20, -0.32], [-0.22, -0.48],
    [0.12, -0.08], [0.12, -0.28], [0.12, -0.48], [0.12, -0.66],
    [0.20, -0.08], [0.20, -0.30], [0.20, -0.52], [0.20, -0.72],
    [0.28, -0.08], [0.28, -0.28], [0.28, -0.46], [0.28, -0.60],
    [0.36, -0.08], [0.36, -0.24], [0.36, -0.40], [0.36, -0.54],
  ]
  const landmarks = coordinates.map(([x, y]) => ({ x: 0.5 + x, y: 0.9 + y, z: 0 }))
  if (pattern[0] === '1') {
    landmarks[3] = { x: 0.25, y: 0.58, z: 0 }
    landmarks[4] = { x: 0.18, y: 0.48, z: 0 }
  } else {
    landmarks[3] = { x: 0.38, y: 0.82, z: 0 }
    landmarks[4] = { x: 0.42, y: 0.78, z: 0 }
  }
  const fingers = [
    { pip: 6, dip: 7, tip: 8 },
    { pip: 10, dip: 11, tip: 12 },
    { pip: 14, dip: 15, tip: 16 },
    { pip: 18, dip: 19, tip: 20 },
  ]
  fingers.forEach(({ pip, dip, tip }, index) => {
    if (pattern[index + 1] === '0') {
      landmarks[dip] = { x: landmarks[pip].x + 0.12, y: landmarks[pip].y, z: 0 }
      landmarks[tip] = { x: landmarks[dip].x + 0.02, y: landmarks[dip].y + 0.1, z: 0 }
    } else {
      const offsets = [0.12, 0.20, 0.28, 0.36]
      landmarks[tip] = { x: 0.5 + offsets[index], y: 0.24 - index * 0.02, z: 0 }
    }
  })
  return landmarks
}

const expected = [
  [2, 'Yes', '00000'], [1, 'Hello', '11111'], [3, 'Good', '10000'],
  [4, 'Wait', '01000'], [5, 'Peace', '01100'], [6, 'Three', '01110'],
  [7, 'Four', '01111'], [8, 'Call Me', '10001'], [9, 'L - Love', '11000'],
  [10, 'I Love You', '11001'], [12, 'Please', '11100'],
  [13, 'Thank You', '00111'], [37, 'Hang Loose', '01001'],
  [18, 'Six', '00001'], [15, 'No', '00100'],
]

assert.equal(expected.length, 15)
assert.equal(ACTIVE_GESTURES.length, 15)
assert.equal(PENDING_GESTURES.length, 17)
assert.equal(DISABLED_GESTURES.length, 22)
assert.ok(PENDING_GESTURES.every((gesture) =>
  gesture.validationState === 'pending-validation' &&
  gesture.pattern === null &&
  gesture.webcamSupported === false,
))
assert.equal(STATIC_GESTURE_CANDIDATES.length, 15)
assert.equal(STATIC_GESTURE_RULES.length, 15)
assert.deepEqual(getAmbiguousStaticPatterns(), [])

for (const [id, label, pattern] of expected) {
  const candidate = STATIC_GESTURE_CANDIDATES.find((g) => g.id === id)
  assert.ok(candidate, `${label} retains its original ID`)
  assert.equal(candidate.label, label)
  assert.equal(candidate.pattern, pattern)
  assert.equal(analyzeHandLandmarks(handWithPattern(pattern)).pattern, pattern)
  const result = recognizeStaticGesture(handWithPattern(pattern))
  assert.equal(result.gesture?.label, label)
  assert.equal(result.status, 'recognized')
}

assert.equal(recognizeStaticGesture(handWithPattern('11101')).status, 'unknown')
assert.equal(recognizeStaticGesture(null).status, 'poor-quality')
assert.equal(createGestureMap(ACTIVE_GESTURES)['01000'].label, 'Wait')
assert.equal(createGestureMap(ACTIVE_GESTURES)['00111'].label, 'Thank You')

const stabilizer = new StaticRecognitionStabilizer({ requiredFrames: 8 })
const events = []
let result
for (let frame = 0; frame < 8; frame += 1) {
  result = stabilizer.push(handWithPattern('01100'), 5, 'Left', 1000 + frame * 33)
  if (frame < 7) assert.equal(result.status, 'candidate')
}
assert.equal(result.status, 'stable')
assert.equal(result.gesture.label, 'Peace')
assert.equal(result.stableFrames, 8)
assert.equal(emitConfirmedStaticGesture(result, (...args) => events.push(args)), true)
assert.equal(events.length, 1)
assert.equal(events[0][0].id, 5)
assert.equal(events[0][0].label, 'Peace')
assert.equal(events[0][1], 'static')

const lost = stabilizer.push(null, 5, 'Left', 1300)
assert.equal(lost.status, 'poor-quality')
assert.equal(lost.stableFrames, 0)

const duplicateInput = [
  { id: 100, label: 'Duplicate A', pattern: '10101', recognitionType: 'static-fingers', recognitionImplementation: 'static', validationState: 'active' },
  { id: 101, label: 'Duplicate B', pattern: '10101', recognitionType: 'static-fingers', recognitionImplementation: 'static', validationState: 'active' },
]
assert.throws(() => createGestureMap(duplicateInput), /Duplicate static gesture pattern/)

console.log('Static recognizer checks passed: 15 restored mappings, unknown rejection, stability, and emission')
