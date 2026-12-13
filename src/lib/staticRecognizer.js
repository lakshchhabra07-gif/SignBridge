import {
  GESTURES,
  STABLE_FRAMES_REQUIRED,
  getFingerPattern,
} from './gestures.js'

const FINGER_NAMES = ['thumb', 'index', 'middle', 'ring', 'pinky']

// Only the restored, original static one-hand vocabulary is eligible here.
// Movement/two-hand/facial entries are deliberately excluded from live output.
export const STATIC_GESTURE_CANDIDATES = GESTURES
  .filter((gesture) =>
    gesture.pattern &&
    gesture.recognitionType === 'static-fingers' &&
    gesture.recognitionImplementation === 'static' &&
    gesture.validationState === 'active'
  )
  .map((gesture) => ({
    id: gesture.id,
    label: gesture.label,
    pattern: gesture.pattern,
    emoji: gesture.emoji,
    description: gesture.description,
    validationState: gesture.validationState,
  }))

export const STATIC_GESTURE_RULES = STATIC_GESTURE_CANDIDATES

export function getAmbiguousStaticPatterns() {
  const groups = new Map()
  for (const gesture of STATIC_GESTURE_CANDIDATES) {
    const labels = groups.get(gesture.pattern) || []
    labels.push(gesture.label)
    groups.set(gesture.pattern, labels)
  }
  return [...groups.entries()]
    .filter(([, labels]) => labels.length > 1)
    .map(([pattern, labels]) => ({ pattern, labels }))
}

export function analyzeHandLandmarks(landmarks) {
  if (!Array.isArray(landmarks) || landmarks.length < 21) return null
  if (!landmarks.slice(0, 21).every((point) =>
    Number.isFinite(point?.x) &&
    Number.isFinite(point?.y) &&
    Number.isFinite(point?.z ?? 0)
  )) return null

  const pattern = getFingerPattern(landmarks)
  const fingers = Object.fromEntries(FINGER_NAMES.map((finger, index) => [
    finger,
    pattern[index] === '1',
  ]))
  const wrist = landmarks[0]
  const middleMcp = landmarks[9]
  const dx = middleMcp.x - wrist.x
  const dy = middleMcp.y - wrist.y
  const orientation = Math.abs(dy) >= Math.abs(dx)
    ? (dy < 0 ? 'up' : 'down')
    : (dx < 0 ? 'left' : 'right')
  const visible = landmarks.slice(0, 21).filter((point) =>
    point.x >= -0.1 && point.x <= 1.1 &&
    point.y >= -0.1 && point.y <= 1.1
  ).length
  const quality = visible / 21

  return {
    pattern,
    fingers,
    orientation,
    quality,
    uncertainFingers: [],
    fingerScores: Object.fromEntries(FINGER_NAMES.map((finger, index) => [
      finger,
      pattern[index] === '1' ? 1 : 0,
    ])),
    rawFingerScores: null,
    fingerAngles: null,
    palmSpan: null,
    palmNormal: null,
    palmPlaneViewScore: null,
    normalized: null,
    handedness: null,
  }
}

function recognizeFeatures(features, handedness = null) {
  if (!features) {
    return {
      gesture: null,
      candidate: null,
      confidence: 0,
      features: null,
      candidates: [],
      status: 'poor-quality',
      rejectionReason: 'invalid-landmarks',
    }
  }

  features.handedness = handedness
  const matches = STATIC_GESTURE_CANDIDATES.filter(
    (gesture) => gesture.pattern === features.pattern,
  )

  if (matches.length !== 1) {
    return {
      gesture: null,
      candidate: null,
      confidence: 0,
      features,
      candidates: matches,
      status: matches.length > 1 ? 'ambiguous' : 'unknown',
      rejectionReason: matches.length > 1
        ? 'multiple-matching-gestures'
        : 'no-matching-finger-pattern',
    }
  }

  const gesture = matches[0]
  return {
    gesture,
    candidate: gesture,
    confidence: 1,
    features,
    candidates: matches,
    status: 'recognized',
    rejectionReason: null,
  }
}

export function recognizeStaticGesture(landmarks, sensitivity = 5, handedness = null) {
  return recognizeFeatures(analyzeHandLandmarks(landmarks), handedness)
}

export class StaticRecognitionStabilizer {
  constructor({ requiredFrames = STABLE_FRAMES_REQUIRED } = {}) {
    this.requiredFrames = Math.max(2, requiredFrames)
    this.reset()
  }

  reset() {
    this.candidateLabel = null
    this.stableFrames = 0
    this.lastFrameAt = null
    this.lastHandedness = null
  }

  push(landmarks, sensitivity = 5, handedness = null, timestamp = performance.now()) {
    if (!Number.isFinite(timestamp)) timestamp = performance.now()
    if (
      this.lastFrameAt !== null &&
      (timestamp <= this.lastFrameAt ||
        timestamp - this.lastFrameAt > 250 ||
        (this.lastHandedness && handedness && this.lastHandedness !== handedness))
    ) {
      this.reset()
    }
    this.lastFrameAt = timestamp
    this.lastHandedness = handedness

    const recognition = recognizeStaticGesture(landmarks, sensitivity, handedness)
    if (!recognition.gesture) {
      this.candidateLabel = null
      this.stableFrames = 0
      return {
        ...recognition,
        gesture: null,
        stable: false,
        stableFrames: 0,
      }
    }

    const label = recognition.gesture.label
    this.stableFrames = label === this.candidateLabel
      ? this.stableFrames + 1
      : 1
    this.candidateLabel = label

    if (this.stableFrames < this.requiredFrames) {
      return {
        ...recognition,
        gesture: null,
        candidate: recognition.gesture,
        stable: false,
        stableFrames: this.stableFrames,
        status: 'candidate',
        rejectionReason: 'waiting-for-stable-frames',
      }
    }

    return {
      ...recognition,
      stable: true,
      stableFrames: this.stableFrames,
      status: 'stable',
    }
  }
}

export function emitConfirmedStaticGesture(recognition, emit) {
  if (
    recognition?.status !== 'stable' ||
    !recognition.gesture ||
    recognition.gesture.validationState !== 'active'
  ) return false

  emit({
    id: recognition.gesture.id,
    label: recognition.gesture.label,
    confidence: recognition.confidence,
  }, 'static')
  return true
}
