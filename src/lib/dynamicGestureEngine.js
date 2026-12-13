import { LandmarkSequenceBuffer } from './landmarkSequenceBuffer.js'
import { extractMovementFeatures } from './movementFeatures.js'
import { getImplementedDynamicDefinitions } from './dynamicGestureDefinitions.js'

const MIN_GESTURE_DURATION_MS = 180
const MAX_GESTURE_DURATION_MS = 2500
const MOVEMENT_START_SPEED = 0.45
const MOVEMENT_END_SPEED = 0.18
const STATIONARY_FRAMES_TO_END = 5
const MIN_PATH_LENGTH = 0.3

function frameSpeed(previous, current) {
  if (!previous || !current) return 0
  const elapsedSeconds = (current.timestamp - previous.timestamp) / 1000
  if (elapsedSeconds <= 0) return 0
  const scale = Math.max((previous.scale + current.scale) / 2, 0.02)
  return Math.hypot(
    current.center[0] - previous.center[0],
    current.center[1] - previous.center[1],
  ) / scale / elapsedSeconds
}

export function classifyDynamicGesture(frames) {
  const features = extractMovementFeatures(frames)
  if (!features) return { gesture: null, confidence: 0, features: null }

  for (const definition of getImplementedDynamicDefinitions()) {
    const confidence = definition.match(features, frames)
    if (confidence >= definition.confidenceThreshold) {
      return {
        gesture: definition,
        confidence,
        features,
      }
    }
  }

  return { gesture: null, confidence: 0, features }
}

export function compareLandmarkSequences(reference, attempt, {
  matchThreshold = 0.22,
  sampleCount = 32,
} = {}) {
  if (!Array.isArray(reference) || !Array.isArray(attempt) ||
      reference.length < 2 || attempt.length < 2) {
    return { matched: false, distance: null, similarity: 0 }
  }

  const resample = (frames) => Array.from({ length: sampleCount }, (_, index) => {
    const sourceIndex = Math.round(index * (frames.length - 1) / (sampleCount - 1))
    return frames[sourceIndex]
  })
  const referenceFrames = resample(reference)
  const attemptFrames = resample(attempt)
  const vectorize = (frames) => {
    const initial = frames[0].center
    return frames.map((frame) => {
      const scale = Math.max(frame.scale, 0.02)
      return [
        ...frame.landmarks,
        ((frame.center[0] - initial[0]) / scale) * 4,
        ((frame.center[1] - initial[1]) / scale) * 4,
      ]
    })
  }
  const first = vectorize(referenceFrames)
  const second = vectorize(attemptFrames)
  const matrix = Array.from({ length: sampleCount + 1 }, () => (
    Array(sampleCount + 1).fill(null)
  ))
  matrix[0][0] = { cost: 0, length: 0 }

  for (let row = 1; row <= sampleCount; row += 1) {
    for (let column = 1; column <= sampleCount; column += 1) {
      let pointCost = 0
      for (let index = 0; index < first[row - 1].length; index += 1) {
        const difference = first[row - 1][index] - second[column - 1][index]
        pointCost += difference * difference
      }
      pointCost = Math.sqrt(pointCost / first[row - 1].length)
      const previous = [
        matrix[row - 1][column],
        matrix[row][column - 1],
        matrix[row - 1][column - 1],
      ].filter(Boolean).sort((a, b) => a.cost - b.cost)[0]
      if (previous) {
        matrix[row][column] = {
          cost: previous.cost + pointCost,
          length: previous.length + 1,
        }
      }
    }
  }

  const result = matrix[sampleCount][sampleCount]
  const distance = result.cost / result.length
  return {
    matched: distance <= matchThreshold,
    distance,
    similarity: Math.max(0, Math.min(1, 1 - distance / (matchThreshold * 2))),
  }
}

export class DynamicGestureEngine {
  constructor({ maxFrames = 75 } = {}) {
    this.buffer = new LandmarkSequenceBuffer({ maxFrames })
    this.active = false
    this.activeFrames = []
    this.stationaryFrames = 0
    this.lastEventAt = 0
  }

  reset() {
    this.buffer.clear()
    this.active = false
    this.activeFrames = []
    this.stationaryFrames = 0
  }

  push(landmarks, timestamp = performance.now()) {
    const frame = this.buffer.push(landmarks, timestamp)
    if (!frame) {
      if (this.buffer.missingFrames > this.buffer.maxMissingFrames) this.reset()
      return {
        status: 'tracking-lost',
        motionActive: false,
        features: null,
        prediction: null,
        event: null,
      }
    }

    const frames = this.buffer.getFrames()
    const speed = frameSpeed(frames[frames.length - 2], frame)
    const moving = speed >= (this.active ? MOVEMENT_END_SPEED : MOVEMENT_START_SPEED)
    let event = null

    if (moving) {
      if (!this.active) {
        this.active = true
        this.activeFrames = frames.slice(-3)
      } else {
        this.activeFrames.push(frame)
      }
      this.stationaryFrames = 0
    } else if (this.active) {
      this.activeFrames.push(frame)
      this.stationaryFrames += 1
    }

    const elapsed = this.activeFrames.length > 1
      ? this.activeFrames[this.activeFrames.length - 1].timestamp - this.activeFrames[0].timestamp
      : 0
    if (this.active && (
      this.stationaryFrames >= STATIONARY_FRAMES_TO_END ||
      elapsed >= MAX_GESTURE_DURATION_MS
    )) {
      const features = extractMovementFeatures(this.activeFrames)
      if (
        elapsed >= MIN_GESTURE_DURATION_MS &&
        elapsed <= MAX_GESTURE_DURATION_MS + 200 &&
        (features?.pathLength || 0) >= MIN_PATH_LENGTH &&
        timestamp - this.lastEventAt >= 1200
      ) {
        const recognition = classifyDynamicGesture(this.activeFrames)
        event = {
          ...recognition,
          timestamp,
        }
        this.lastEventAt = timestamp
      }
      this.active = false
      this.activeFrames = []
      this.stationaryFrames = 0
    }

    return {
      status: event
        ? event.gesture ? 'recognized' : 'unclassified'
        : this.active ? 'moving' : 'tracking',
      motionActive: this.active,
      speed,
      features: extractMovementFeatures(frames.slice(-8)),
      prediction: event?.gesture
        ? { gesture: event.gesture, confidence: event.confidence }
        : null,
      event,
    }
  }
}
