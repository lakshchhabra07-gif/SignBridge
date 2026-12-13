import assert from 'node:assert/strict'
import { DYNAMIC_GESTURE_DEFINITIONS } from '../src/lib/dynamicGestureDefinitions.js'
import {
  compareLandmarkSequences,
  DynamicGestureEngine,
} from '../src/lib/dynamicGestureEngine.js'
import { LandmarkSequenceBuffer } from '../src/lib/landmarkSequenceBuffer.js'
import { extractMovementFeatures } from '../src/lib/movementFeatures.js'

const LOCAL_HAND = [
  [0, 0], [-0.12, -0.05], [-0.18, -0.18], [-0.2, -0.32], [-0.22, -0.48],
  [0.12, -0.08], [0.12, -0.28], [0.12, -0.48], [0.12, -0.66],
  [0.2, -0.08], [0.2, -0.3], [0.2, -0.52], [0.2, -0.72],
  [0.28, -0.08], [0.28, -0.28], [0.28, -0.46], [0.28, -0.6],
  [0.36, -0.08], [0.36, -0.24], [0.36, -0.4], [0.36, -0.54],
]

function handAt(centerX, centerY, rotation = 0) {
  const cos = Math.cos(rotation)
  const sin = Math.sin(rotation)
  return LOCAL_HAND.map(([x, y]) => ({
    x: centerX + x * cos - y * sin,
    y: centerY + x * sin + y * cos,
    z: 0,
  }))
}

function makeSequence({ reverse = false, rotation = 0, timestampOffset = 1000 } = {}) {
  const buffer = new LandmarkSequenceBuffer({ maxFrames: 90, smoothingAlpha: 1 })
  for (let index = 0; index < 24; index += 1) {
    const progress = index / 23
    const x = reverse ? 0.55 - progress * 0.24 : 0.31 + progress * 0.24
    const frameRotation = rotation * progress
    buffer.push(handAt(x, 0.58, frameRotation), timestampOffset + index * 33)
  }
  return buffer.getFrames()
}

const buffer = new LandmarkSequenceBuffer({
  maxFrames: 10,
  smoothingAlpha: 1,
  maxGapMs: 200,
  maxMissingFrames: 2,
})
for (let index = 0; index < 12; index += 1) {
  buffer.push(handAt(0.3 + index * 0.005, 0.6), 1000 + index * 33)
}
assert.equal(buffer.getFrames().length, 10, 'rolling sequence is capped')
assert.equal(
  buffer.getFrames()[0].imageLandmarks.length,
  63,
  'buffer keeps 21 MediaPipe image-coordinate triples for explicit dataset export',
)
buffer.push(null, 1400)
buffer.push(null, 1433)
buffer.push(null, 1466)
assert.equal(buffer.getFrames().length, 0, 'long tracking loss clears stale landmarks')

const rightward = makeSequence()
const features = extractMovementFeatures(rightward)
assert.equal(features.direction, 'right', 'trajectory direction is normalized')
assert.ok(features.pathLength > 0.5, 'path length is relative to hand scale')
assert.equal(
  features.trajectory[features.trajectory.length - 1].x,
  features.displacement.x,
  'trajectory includes the final point',
)
assert.ok(
  extractMovementFeatures(makeSequence({ rotation: Math.PI / 3 })).orientationChangeDegrees > 10,
  'hand orientation changes are extracted',
)

const sameSequence = compareLandmarkSequences(rightward, makeSequence({ timestampOffset: 5000 }))
assert.equal(sameSequence.matched, true, 'time-shifted matching sequence compares successfully')
assert.ok(sameSequence.similarity > 0.99, 'identical templates have high similarity')
const reversedSequence = compareLandmarkSequences(rightward, makeSequence({ reverse: true }))
assert.equal(reversedSequence.matched, false, 'opposite movement is rejected by template comparison')

const engine = new DynamicGestureEngine()
let completedEvent = null
for (let index = 0; index < 22; index += 1) {
  const progress = Math.min(index / 18, 1)
  const result = engine.push(handAt(0.3 + progress * 0.24, 0.58), 4000 + index * 33)
  if (result.event) completedEvent = result.event
}
for (let index = 22; index < 30; index += 1) {
  const result = engine.push(handAt(0.54, 0.58), 4000 + index * 33)
  if (result.event) completedEvent = result.event
}
assert.ok(completedEvent, 'movement segment ends after a short stationary tail')
assert.equal(completedEvent.gesture, null, 'no verified ISL rule is falsely emitted')
assert.ok(completedEvent.features.pathLength >= 0.3, 'completed event contains movement metrics')
assert.ok(
  DYNAMIC_GESTURE_DEFINITIONS.every((definition) => definition.status === 'awaiting-reference'),
  'unverified dynamic signs stay disabled',
)

console.log('Dynamic sequence checks passed: buffer, features, DTW, segmentation, and no false labels')
