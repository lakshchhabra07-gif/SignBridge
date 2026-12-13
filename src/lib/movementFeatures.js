function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function wrappedAngleDifference(current, previous) {
  return Math.atan2(Math.sin(current - previous), Math.cos(current - previous))
}

function countDirectionReversals(frames, axis) {
  let previousDirection = 0
  let reversals = 0
  for (let index = 1; index < frames.length; index += 1) {
    const scale = Math.max((frames[index].scale + frames[index - 1].scale) / 2, 0.02)
    const velocity = (frames[index].center[axis] - frames[index - 1].center[axis]) / scale
    if (Math.abs(velocity) < 0.012) continue
    const direction = Math.sign(velocity)
    if (previousDirection && direction !== previousDirection) reversals += 1
    previousDirection = direction
  }
  return reversals
}

export function extractMovementFeatures(frames) {
  if (!Array.isArray(frames) || frames.length < 2) return null

  const first = frames[0]
  const last = frames[frames.length - 1]
  const durationMs = last.timestamp - first.timestamp
  if (durationMs <= 0) return null

  let pathLength = 0
  for (let index = 1; index < frames.length; index += 1) {
    const previous = frames[index - 1]
    const current = frames[index]
    const scale = Math.max((previous.scale + current.scale) / 2, 0.02)
    pathLength += Math.hypot(
      current.center[0] - previous.center[0],
      current.center[1] - previous.center[1],
    ) / scale
  }

  const scale = Math.max((first.scale + last.scale) / 2, 0.02)
  const displacement = [
    (last.center[0] - first.center[0]) / scale,
    (last.center[1] - first.center[1]) / scale,
  ]
  const distance = Math.hypot(...displacement)
  const durationSeconds = durationMs / 1000
  const direction = Math.abs(displacement[0]) > Math.abs(displacement[1]) * 1.35
    ? displacement[0] < 0 ? 'left' : 'right'
    : Math.abs(displacement[1]) > Math.abs(displacement[0]) * 1.35
      ? displacement[1] < 0 ? 'up' : 'down'
      : distance < 0.08 ? 'returning/oscillating' : 'diagonal'

  const angleDeltas = frames.slice(1).map((frame, index) => (
    Math.abs(wrappedAngleDifference(frame.orientation, frames[index].orientation)) * (180 / Math.PI)
  ))
  const fingerAngleDeltas = frames.slice(1).flatMap((frame, index) => (
    frame.fingerAngles.map((angle, fingerIndex) => Math.abs(
      angle - frames[index].fingerAngles[fingerIndex],
    ))
  ))
  const trajectoryStep = Math.max(1, Math.ceil(frames.length / 20))
  const trajectoryIndexes = frames
    .map((_, index) => index)
    .filter((index) => index % trajectoryStep === 0)
  if (trajectoryIndexes[trajectoryIndexes.length - 1] !== frames.length - 1) {
    trajectoryIndexes.push(frames.length - 1)
  }
  const trajectory = trajectoryIndexes.map((index) => ({
    x: (frames[index].center[0] - first.center[0]) / scale,
    y: (frames[index].center[1] - first.center[1]) / scale,
  }))

  const mean = (values) => values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : 0
  const speed = pathLength / durationSeconds
  const oscillations = Math.floor(Math.max(
    countDirectionReversals(frames, 0),
    countDirectionReversals(frames, 1),
  ) / 2)

  return {
    durationMs,
    direction,
    displacement: { x: displacement[0], y: displacement[1], magnitude: distance },
    pathLength,
    averageSpeed: speed,
    oscillations,
    orientationChangeDegrees: angleDeltas.reduce((sum, value) => sum + value, 0),
    fingerAngleChangeDegrees: mean(fingerAngleDeltas),
    trajectory,
    quality: Math.round(clamp(frames.length / 12, 0, 1) * 100),
  }
}

export function describeMovement(features) {
  if (!features) return 'Waiting for movement'
  if (features.pathLength < 0.15) return 'Minimal movement'
  if (features.oscillations >= 1) return `Repeated ${features.direction} movement`
  return `${features.direction} movement`
}
