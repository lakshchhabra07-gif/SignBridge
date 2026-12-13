const LANDMARK_COUNT = 21
const DEFAULT_MAX_FRAMES = 75

function isValidLandmarkSet(landmarks) {
  return Array.isArray(landmarks) &&
    landmarks.length >= LANDMARK_COUNT &&
    landmarks.slice(0, LANDMARK_COUNT).every((point) => (
      Number.isFinite(point?.x) &&
      Number.isFinite(point?.y) &&
      Number.isFinite(point?.z ?? 0)
    ))
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0))
}

function angleAt(a, b, c) {
  const first = [a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0)]
  const second = [c.x - b.x, c.y - b.y, (c.z || 0) - (b.z || 0)]
  const dot = first.reduce((sum, value, index) => sum + value * second[index], 0)
  const lengths = Math.hypot(...first) * Math.hypot(...second)
  if (!lengths) return 180
  return Math.acos(Math.max(-1, Math.min(1, dot / lengths))) * (180 / Math.PI)
}

function smooth(previous, next, alpha) {
  if (!previous) return next
  return previous.map((value, index) => value + alpha * (next[index] - value))
}

export class LandmarkSequenceBuffer {
  constructor({
    maxFrames = DEFAULT_MAX_FRAMES,
    smoothingAlpha = 0.45,
    maxGapMs = 180,
    maxMissingFrames = 3,
  } = {}) {
    this.maxFrames = maxFrames
    this.smoothingAlpha = smoothingAlpha
    this.maxGapMs = maxGapMs
    this.maxMissingFrames = maxMissingFrames
    this.frames = []
    this.missingFrames = 0
    this.smoothedLandmarks = null
    this.smoothedCenter = null
    this.smoothedAngles = null
    this.smoothedOrientation = null
  }

  push(landmarks, timestamp = performance.now()) {
    if (!Number.isFinite(timestamp) || !isValidLandmarkSet(landmarks)) {
      this.missingFrames += 1
      if (this.missingFrames > this.maxMissingFrames) this.clear()
      return null
    }

    this.missingFrames = 0
    const previous = this.frames[this.frames.length - 1]
    if (previous && (
      timestamp <= previous.timestamp ||
      timestamp - previous.timestamp > this.maxGapMs
    )) {
      this.clear()
    }

    const wrist = landmarks[0]
    const scale = Math.max(distance(landmarks[5], landmarks[17]), 0.04)
    const normalized = landmarks.slice(0, LANDMARK_COUNT).flatMap((point) => [
      (point.x - wrist.x) / scale,
      (point.y - wrist.y) / scale,
      ((point.z || 0) - (wrist.z || 0)) / scale,
    ])
    const imageLandmarks = landmarks.slice(0, LANDMARK_COUNT).flatMap((point) => [
      point.x,
      point.y,
      point.z || 0,
    ])
    const center = landmarks.slice(0, LANDMARK_COUNT).reduce(
      (sum, point) => [sum[0] + point.x / LANDMARK_COUNT, sum[1] + point.y / LANDMARK_COUNT],
      [0, 0],
    )
    const angles = [
      [5, 6, 7], [9, 10, 11], [13, 14, 15], [17, 18, 19],
    ].map(([mcp, pip, dip]) => angleAt(landmarks[mcp], landmarks[pip], landmarks[dip]))
    const orientation = Math.atan2(landmarks[9].y - wrist.y, landmarks[9].x - wrist.x)

    this.smoothedLandmarks = smooth(this.smoothedLandmarks, normalized, this.smoothingAlpha)
    this.smoothedCenter = smooth(this.smoothedCenter, center, this.smoothingAlpha)
    this.smoothedAngles = smooth(this.smoothedAngles, angles, this.smoothingAlpha)
    if (this.smoothedOrientation === null) {
      this.smoothedOrientation = orientation
    } else {
      const delta = Math.atan2(
        Math.sin(orientation - this.smoothedOrientation),
        Math.cos(orientation - this.smoothedOrientation),
      )
      this.smoothedOrientation += this.smoothingAlpha * delta
    }

    const frame = {
      timestamp,
      scale,
      center: [...this.smoothedCenter],
      landmarks: [...this.smoothedLandmarks],
      imageLandmarks,
      fingerAngles: [...this.smoothedAngles],
      orientation: this.smoothedOrientation,
    }
    this.frames.push(frame)
    if (this.frames.length > this.maxFrames) this.frames.shift()
    return frame
  }

  getFrames() {
    return this.frames.slice()
  }

  clear() {
    this.frames = []
    this.missingFrames = 0
    this.smoothedLandmarks = null
    this.smoothedCenter = null
    this.smoothedAngles = null
    this.smoothedOrientation = null
  }
}
