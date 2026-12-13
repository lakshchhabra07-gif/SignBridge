import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, RefreshCw, Square } from 'lucide-react'
import { HAND_CONNECTIONS } from '../../lib/gestures'
import {
  analyzeHandLandmarks,
  StaticRecognitionStabilizer,
  STATIC_GESTURE_RULES,
} from '../../lib/staticRecognizer'
import { LandmarkSequenceBuffer } from '../../lib/landmarkSequenceBuffer'
import { compareLandmarkSequences, DynamicGestureEngine } from '../../lib/dynamicGestureEngine'
import { DYNAMIC_GESTURE_DEFINITIONS } from '../../lib/dynamicGestureDefinitions'
import { describeMovement } from '../../lib/movementFeatures'
import {
  getCameraConstructor,
  getHandsConstructor,
  useMediaPipeScripts,
} from './useMediaPipeScripts'

function getBufferDisplay(engine) {
  const frames = engine.buffer.getFrames()
  const firstTimestamp = frames[0]?.timestamp ?? 0
  const lastTimestamp = frames[frames.length - 1]?.timestamp ?? firstTimestamp
  return {
    bufferFrames: frames.length,
    bufferDurationMs: frames.length > 1 ? Math.round(lastTimestamp - firstTimestamp) : 0,
    bufferPreview: frames.slice(-3).map((frame) => ({
      offsetMs: Math.round(frame.timestamp - firstTimestamp),
      landmarks: Array.from({ length: 21 }, (_, index) => ({
        x: Number(frame.landmarks[index * 3].toFixed(4)),
        y: Number(frame.landmarks[index * 3 + 1].toFixed(4)),
        z: Number(frame.landmarks[index * 3 + 2].toFixed(4)),
      })),
    })),
  }
}

function serializeSequence(frames) {
  if (!frames?.length) return null
  const firstTimestamp = frames[0].timestamp
  const rounded = (value, digits = 5) => Number.isFinite(value)
    ? Number(value.toFixed(digits))
    : null
  return frames.map((frame, frameIndex) => ({
    frameIndex,
    offsetMs: Math.round(frame.timestamp - firstTimestamp),
    handCenterImage: {
      x: rounded(frame.center[0]),
      y: rounded(frame.center[1]),
    },
    palmScaleImage: rounded(frame.scale),
    imageNormalizedLandmarks: Array.from({ length: 21 }, (_, index) => ({
      x: rounded(frame.imageLandmarks?.[index * 3]),
      y: rounded(frame.imageLandmarks?.[index * 3 + 1]),
      z: rounded(frame.imageLandmarks?.[index * 3 + 2]),
    })),
    wristRelativeLandmarks: Array.from({ length: 21 }, (_, index) => ({
      x: rounded(frame.landmarks[index * 3]),
      y: rounded(frame.landmarks[index * 3 + 1]),
      z: rounded(frame.landmarks[index * 3 + 2]),
    })),
    fingerAnglesDegrees: frame.fingerAngles.map((angle) => rounded(angle, 2)),
    palmOrientationRadians: rounded(frame.orientation),
  }))
}

export function GestureCalibrationPanel() {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const cameraRef = useRef(null)
  const handsRef = useRef(null)
  const scriptsState = useMediaPipeScripts()
  const [selectedId, setSelectedId] = useState(STATIC_GESTURE_RULES[0].id)
  const [running, setRunning] = useState(false)
  const [cameraStatus, setCameraStatus] = useState('idle')
  const [handCount, setHandCount] = useState(0)
  const [liveLandmarks, setLiveLandmarks] = useState([])
  const [prediction, setPrediction] = useState(null)
  const [features, setFeatures] = useState(null)
  const [recognitionHistory, setRecognitionHistory] = useState([])
  const [error, setError] = useState(null)
  const [selectedDynamicId, setSelectedDynamicId] = useState('')
  const [dynamicState, setDynamicState] = useState({
    status: 'waiting',
    motionActive: false,
    features: null,
    prediction: null,
    confidence: null,
    rejectionStatus: 'waiting',
    bufferFrames: 0,
    bufferDurationMs: 0,
    bufferPreview: [],
  })
  const [recordingMode, setRecordingMode] = useState(null)
  const [recordingFrameCount, setRecordingFrameCount] = useState(0)
  const [referenceSequence, setReferenceSequence] = useState(null)
  const [attemptSequence, setAttemptSequence] = useState(null)
  const [comparison, setComparison] = useState(null)
  const [falsePositiveCount, setFalsePositiveCount] = useState(0)
  const dynamicEngineRef = useRef(null)
  const captureBufferRef = useRef(null)
  const recordingModeRef = useRef(null)
  const lastDynamicUiUpdateRef = useRef(0)
  const staticStabilizerRef = useRef(null)
  if (!staticStabilizerRef.current) {
    staticStabilizerRef.current = new StaticRecognitionStabilizer({
      requiredFrames: 6,
      smoothingFrames: 5,
      cooldownMs: 1500,
    })
  }
  if (!dynamicEngineRef.current) dynamicEngineRef.current = new DynamicGestureEngine()
  if (!captureBufferRef.current) {
    captureBufferRef.current = new LandmarkSequenceBuffer({ maxFrames: 90 })
  }

  const selected = STATIC_GESTURE_RULES.find((rule) => rule.id === selectedId)
  const selectedDynamic = selectedDynamicId
    ? DYNAMIC_GESTURE_DEFINITIONS.find((definition) => definition.id === selectedDynamicId)
    : null

  const onResults = useCallback((results) => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.save()

    const hands = results.multiHandLandmarks || []
    setHandCount(hands.length)
    const now = performance.now()
    if (hands.length === 1) {
      const dynamicResult = dynamicEngineRef.current.push(hands[0], now)
      if (recordingModeRef.current) captureBufferRef.current.push(hands[0], now)
      if (dynamicResult.event || now - lastDynamicUiUpdateRef.current >= 180) {
        const bufferDisplay = getBufferDisplay(dynamicEngineRef.current)
        setDynamicState({
          status: dynamicResult.status,
          motionActive: dynamicResult.motionActive,
          features: dynamicResult.event?.features || dynamicResult.features,
          prediction: dynamicResult.event?.gesture?.label || null,
          confidence: dynamicResult.event?.gesture ? dynamicResult.event.confidence : null,
          rejectionStatus: dynamicResult.event
            ? dynamicResult.event.gesture ? 'accepted' : 'rejected-unclassified'
            : 'waiting',
          ...bufferDisplay,
        })
        setLiveLandmarks(hands[0].slice(0, 21).map((point, index) => ({
          id: index,
          x: point.x,
          y: point.y,
          z: point.z || 0,
        })))
        setRecordingFrameCount(recordingModeRef.current
          ? captureBufferRef.current.frames.length
          : 0)
        lastDynamicUiUpdateRef.current = now
      }
    } else {
      if (hands.length > 1) dynamicEngineRef.current.reset()
      else dynamicEngineRef.current.push(null, now)
      if (recordingModeRef.current) captureBufferRef.current.push(null, now)
      if (now - lastDynamicUiUpdateRef.current >= 180) {
        const bufferDisplay = getBufferDisplay(dynamicEngineRef.current)
        setDynamicState({
          status: hands.length > 1 ? 'two-hand-input' : 'tracking-lost',
          motionActive: false,
          features: null,
          prediction: null,
          confidence: null,
          rejectionStatus: hands.length > 1 ? 'unsupported-two-hand' : 'waiting',
          ...bufferDisplay,
        })
        setLiveLandmarks([])
        setRecordingFrameCount(recordingModeRef.current
          ? captureBufferRef.current.frames.length
          : 0)
        lastDynamicUiUpdateRef.current = now
      }
    }

    if (hands.length !== 1) {
      setFeatures(null)
      setPrediction(hands.length > 1
        ? { label: 'Two-hand input', confidence: 0, status: 'unsupported' }
        : { label: 'No hand', confidence: 0, status: 'waiting' })
      ctx.restore()
      return
    }

    const landmarks = hands[0]
    ctx.fillStyle = '#ff6a3d'
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.85)'
    ctx.lineWidth = 2
    for (const [a, b] of HAND_CONNECTIONS) {
      ctx.beginPath()
      ctx.moveTo(landmarks[a].x * canvas.width, landmarks[a].y * canvas.height)
      ctx.lineTo(landmarks[b].x * canvas.width, landmarks[b].y * canvas.height)
      ctx.stroke()
    }
    for (const point of landmarks) {
      ctx.beginPath()
      ctx.arc(point.x * canvas.width, point.y * canvas.height, 4, 0, Math.PI * 2)
      ctx.fill()
    }

    const analyzed = analyzeHandLandmarks(landmarks)
    const handedness = results.multiHandedness?.[0]?.label || null
    const recognized = staticStabilizerRef.current.push(
      landmarks,
      5,
      handedness,
      now,
    )
    setFeatures(analyzed)
    setPrediction(recognized.gesture
      ? {
          label: recognized.gesture.label,
          confidence: recognized.confidence,
          status: 'supported',
        }
      : {
          label: recognized.status === 'ambiguous'
            ? 'Ambiguous handshape'
            : 'No supported match',
          confidence: 0,
          status: recognized.status,
        })
    if (recognized.gesture) {
      setRecognitionHistory((history) => (
        [`${recognized.gesture.label} (${Math.round(recognized.confidence * 100)}%)`, ...history]
          .filter((value, index, values) => values.indexOf(value) === index)
          .slice(0, 12)
      ))
    }
    ctx.restore()
  }, [])

  function toggleSequenceRecording(kind) {
    if (recordingModeRef.current === kind) {
      const captured = captureBufferRef.current.getFrames()
      captureBufferRef.current.clear()
      recordingModeRef.current = null
      setRecordingMode(null)
      if (captured.length < 6) {
        setError('Not enough continuous hand frames were recorded. Keep one hand visible and repeat.')
        return
      }
      setError(null)
      setRecordingFrameCount(captured.length)
      if (kind === 'reference') {
        setReferenceSequence(captured)
        setAttemptSequence(null)
        setComparison(null)
      } else {
        setAttemptSequence(captured)
        setComparison(referenceSequence
          ? compareLandmarkSequences(referenceSequence, captured)
          : null)
      }
      return
    }

    captureBufferRef.current.clear()
    setRecordingFrameCount(0)
    recordingModeRef.current = kind
    setRecordingMode(kind)
    setError(null)
    if (kind === 'reference') {
      setReferenceSequence(null)
      setAttemptSequence(null)
      setComparison(null)
    } else {
      setAttemptSequence(null)
      setComparison(null)
    }
  }

  function selectDynamicGesture(id) {
    if (recordingModeRef.current) toggleSequenceRecording(recordingModeRef.current)
    setSelectedDynamicId(id === '' ? '' : Number(id))
    setReferenceSequence(null)
    setAttemptSequence(null)
    setComparison(null)
  }

  async function startCamera() {
    setError(null)
    if (scriptsState !== 'ready') {
      setCameraStatus('loading')
      setError('MediaPipe is still loading.')
      return
    }
    setCameraStatus('requesting')
    try {
      const Hands = getHandsConstructor()
      const Camera = getCameraConstructor()
      handsRef.current = new Hands({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
      })
      handsRef.current.setOptions({
        maxNumHands: 2,
        modelComplexity: 1,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.6,
      })
      handsRef.current.onResults(onResults)
      cameraRef.current = new Camera(videoRef.current, {
        onFrame: async () => handsRef.current?.send({ image: videoRef.current }),
        width: 640,
        height: 480,
      })
      await cameraRef.current.start()
      const stream = videoRef.current?.srcObject
      const hasLiveTrack = stream?.getVideoTracks().some((track) => track.readyState === 'live')
      if (!hasLiveTrack) {
        throw new Error('Camera started without an active video track.')
      }
      canvasRef.current.width = 640
      canvasRef.current.height = 480
      setRunning(true)
      setCameraStatus('active')
    } catch (cameraError) {
      const denied = cameraError?.name === 'NotAllowedError' ||
        cameraError?.name === 'PermissionDeniedError'
      stopCamera({ status: denied ? 'denied' : 'error' })
      setError(cameraError?.message || 'Camera access was blocked or unavailable.')
    }
  }

  function stopCamera({ status = 'stopped' } = {}) {
    if (recordingModeRef.current) {
      recordingModeRef.current = null
      captureBufferRef.current.clear()
      setRecordingMode(null)
    }
    dynamicEngineRef.current?.reset()
    staticStabilizerRef.current?.reset()
    setDynamicState({
      status: 'waiting',
      motionActive: false,
      features: null,
      prediction: null,
      confidence: null,
      rejectionStatus: 'waiting',
      bufferFrames: 0,
      bufferDurationMs: 0,
      bufferPreview: [],
    })
    setLiveLandmarks([])
    setRecordingFrameCount(0)
    try {
      cameraRef.current?.stop()
    } catch {
      /* already stopped */
    }
    cameraRef.current = null
    try {
      handsRef.current?.close()
    } catch {
      /* already closed */
    }
    handsRef.current = null
    const stream = videoRef.current?.srcObject
    stream?.getTracks().forEach((track) => track.stop())
    if (videoRef.current) videoRef.current.srcObject = null
    setRunning(false)
    setCameraStatus(status)
  }

  function exportLandmarkDataset() {
    try {
      const dataset = {
        format: 'signbridge-landmark-sequence-v1',
        exportedAt: new Date().toISOString(),
        note: 'Landmark coordinates only; no raw webcam video is recorded or included. Candidate labels are not verified ISL references.',
        candidate: {
          id: selectedDynamic?.id ?? null,
          label: selectedDynamic?.label || 'Unlabelled movement (pipeline test only)',
        },
        sequences: {
          liveBuffer: serializeSequence(dynamicEngineRef.current.buffer.getFrames()),
          reference: serializeSequence(referenceSequence),
          attempt: serializeSequence(attemptSequence),
        },
        comparison: comparison ? {
          matched: comparison.matched,
          distance: comparison.distance,
          similarity: comparison.similarity,
          markedFalsePositive: Boolean(comparison.markedFalsePositive),
        } : null,
      }
      const blob = new Blob([JSON.stringify(dataset, null, 2)], {
        type: 'application/json',
      })
      const objectUrl = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = `signbridge-landmarks-${Date.now()}.json`
      link.click()
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
      setError(null)
    } catch (exportError) {
      setError(exportError?.message || 'Could not export the landmark dataset.')
    }
  }

  useEffect(() => () => stopCamera(), [])

  const trajectory = dynamicState.features?.trajectory || []
  const trajectoryPath = trajectory.length > 1
    ? trajectory.map((point, index) => {
        const x = 70 + Math.max(-1.5, Math.min(1.5, point.x)) * 32
        const y = 35 - Math.max(-1.5, Math.min(1.5, point.y)) * 18
        return `${index === 0 ? 'M' : 'L'} ${x} ${y}`
      }).join(' ')
    : ''

  return (
    <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold">Developer Gesture Calibration</p>
            <p className="text-xs text-muted-foreground">Static poses and temporal movement; no physical result is assumed.</p>
          </div>
          {!running ? (
            <button onClick={startCamera} className="flex h-9 items-center rounded-full bg-brand px-4 text-sm font-semibold text-white">
              <Camera className="mr-2 h-4 w-4" /> Start
            </button>
          ) : (
            <button onClick={stopCamera} className="flex h-9 items-center rounded-full border border-border px-4 text-sm font-medium">
              <Square className="mr-2 h-4 w-4" /> Stop
            </button>
          )}
        </div>
        <p aria-live="polite" className="mb-3 text-xs text-muted-foreground">
          Camera permission: {cameraStatus === 'active'
            ? 'granted; live video track active'
            : cameraStatus === 'requesting'
              ? 'requesting access…'
              : cameraStatus === 'denied'
                ? 'denied'
                : cameraStatus === 'error'
                  ? 'unavailable'
                  : cameraStatus === 'loading'
                    ? 'waiting for MediaPipe'
                    : cameraStatus}
          {' · '}MediaPipe: {scriptsState}
        </p>
        {error && <p className="mb-3 rounded-lg bg-red-500/10 p-3 text-xs text-red-600">{error}</p>}
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-black">
          <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover sb-mirror" />
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full sb-mirror" />
          {scriptsState === 'loading' && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/70 text-xs text-white">
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> Loading MediaPipe
            </div>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl border border-border bg-card p-4">
          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Target gesture</label>
          <select
            value={selectedId}
            onChange={(event) => setSelectedId(Number(event.target.value))}
            className="mt-2 h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
          >
            {STATIC_GESTURE_RULES.map((rule) => (
              <option key={rule.id} value={rule.id}>{rule.label}</option>
            ))}
          </select>
          <p className="mt-2 text-xs text-muted-foreground">{selected.description}</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Dynamic sequence testing
          </p>
          <label htmlFor="dynamicTarget" className="mt-2 block text-xs font-medium">
            Candidate sign (not yet verified)
          </label>
          <select
            id="dynamicTarget"
            value={selectedDynamicId}
            onChange={(event) => selectDynamicGesture(event.target.value)}
            className="mt-1 h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
          >
            <option value="">Unlabelled movement (pipeline test only)</option>
            {DYNAMIC_GESTURE_DEFINITIONS.map((definition) => (
              <option key={definition.id} value={definition.id}>
                {definition.label} · awaiting reference
              </option>
            ))}
          </select>
          <p className="mt-2 text-xs text-muted-foreground">
            {selectedDynamic?.reason || 'Use this option to verify recording and DTW mechanics without assigning an ISL sign label.'}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Sensor needs: {selectedDynamic?.requiredSensorData || 'One hand for an unlabeled movement pipeline check'}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Hand count: {selectedDynamic?.handRequirement || 'One hand for this pipeline check'}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Body/face cues: {selectedDynamic?.bodyFaceRequirement || 'Not assessed; this is not an ISL sign test'}
          </p>
          <p className="mt-2 rounded-lg bg-muted/50 p-2 text-xs text-muted-foreground">
            Procedure: {selectedDynamic?.manualProcedure || 'Move one hand through a repeatable, non-sign path to verify capture and comparison only.'}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={() => toggleSequenceRecording('reference')}
              disabled={!running || (recordingMode && recordingMode !== 'reference')}
              className="rounded-full border border-border px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              {recordingMode === 'reference' ? 'Stop reference capture' : 'Record reference sample'}
            </button>
            <button
              onClick={() => toggleSequenceRecording('attempt')}
              disabled={!running || (recordingMode && recordingMode !== 'attempt') || !referenceSequence}
              className="rounded-full bg-brand px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              {recordingMode === 'attempt' ? 'Stop test attempt' : 'Record test attempt'}
            </button>
          </div>
          <p className="mt-2 text-[10px] text-muted-foreground">
            Capture a reference only while following an independently verified ISL source. Samples remain in memory unless you explicitly export them; they are not sent to the backend.
          </p>

          <div className="mt-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Motion trace
              </p>
              <p className="mt-1 text-xs">{describeMovement(dynamicState.features)}</p>
            </div>
            <svg viewBox="0 0 140 70" role="img" aria-label="Recent hand trajectory" className="h-16 w-32 rounded bg-muted/50">
              <path d="M 8 35 H 132 M 70 6 V 64" stroke="currentColor" strokeOpacity="0.15" />
              {trajectoryPath && (
                <path d={trajectoryPath} fill="none" stroke="#0f9f92" strokeWidth="2.5" strokeLinecap="round" />
              )}
            </svg>
          </div>
          <p className="mt-1 text-[10px] text-muted-foreground">
            Tracking: {dynamicState.status.replaceAll('-', ' ')}
            {dynamicState.features
              ? ` · ${dynamicState.features.direction} · ${dynamicState.features.durationMs} ms · ${dynamicState.features.averageSpeed.toFixed(2)} palm widths/s · displacement ${dynamicState.features.displacement.x.toFixed(2)}, ${dynamicState.features.displacement.y.toFixed(2)} palm widths`
              : ''}
          </p>
          <div className="mt-3 rounded-lg bg-muted/40 p-3 text-xs">
            <p className="font-semibold">Live landmark sequence buffer</p>
            <p className="mt-1 text-muted-foreground">
              {dynamicState.bufferFrames}/75 frames · {dynamicState.bufferDurationMs} ms
              {recordingMode
                ? ` · ${recordingMode} capture ${recordingFrameCount}/90 frames`
                : ''}
            </p>
            <details className="mt-2">
              <summary className="cursor-pointer text-[10px] font-medium">
                Inspect the latest buffered frames (21 wrist-relative landmarks each)
              </summary>
              <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-all rounded bg-background p-2 text-[9px]">
                {dynamicState.bufferPreview.length
                  ? JSON.stringify(dynamicState.bufferPreview, null, 2)
                  : 'Waiting for hand landmarks.'}
              </pre>
            </details>
          </div>

          {comparison && (
            <div className="mt-3 rounded-lg border border-border p-3 text-xs">
              <p><strong>Expected:</strong> {selectedDynamic?.label || 'Unlabelled movement'} (your local reference)</p>
              <p className="mt-1">
                <strong>Predicted by template comparison:</strong>{' '}
                {comparison.matched ? selectedDynamic?.label : 'No match'}
              </p>
              <p className="mt-1">
                <strong>Decision:</strong> {comparison.matched ? 'matched' : 'rejected'}
                {!comparison.matched && ' — sequence distance exceeded the match threshold.'}
              </p>
              <p className="mt-1 text-muted-foreground">
                DTW distance {comparison.distance.toFixed(3)} · template similarity {Math.round(comparison.similarity * 100)}%
              </p>
              <p className="mt-1 text-muted-foreground">
                Recognition confidence: unavailable; this local template comparison is not calibrated.
              </p>
              <p className="mt-1 text-[10px] text-muted-foreground">
                This is a local reference similarity score, not calibrated recognition confidence or evidence of ISL accuracy.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    setFalsePositiveCount((count) => count + 1)
                    setComparison((result) => ({ ...result, markedFalsePositive: true }))
                  }}
                  disabled={!comparison.matched || comparison.markedFalsePositive}
                  className="rounded-full border border-border px-3 py-1.5 text-[10px] disabled:opacity-50"
                >
                  {comparison.markedFalsePositive ? 'False positive recorded' : 'Mark as false positive'}
                </button>
                <button
                  onClick={() => {
                    setAttemptSequence(null)
                    setComparison(null)
                  }}
                  className="rounded-full border border-border px-3 py-1.5 text-[10px]"
                >
                  Repeat test
                </button>
              </div>
            </div>
          )}
          <p className="mt-2 text-[10px] text-muted-foreground">
            Captured: reference {referenceSequence?.length || 0} frames · attempt {attemptSequence?.length || 0} frames · marked false positives {falsePositiveCount}
          </p>
          <button
            onClick={exportLandmarkDataset}
            disabled={!dynamicState.bufferFrames && !referenceSequence && !attemptSequence}
            className="mt-2 rounded-full border border-border px-3 py-1.5 text-xs font-medium disabled:opacity-50"
          >
            Export landmark JSON
          </button>
          <p className="mt-1 text-[10px] text-muted-foreground">
            Export starts only when clicked. The JSON contains landmark coordinates and timing, never webcam video.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Static live prediction</p>
          <p className="mt-2 font-head text-2xl font-bold">{prediction?.label || '—'}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Confidence: {prediction ? `${Math.round(prediction.confidence * 100)}%` : '0%'}
          </p>
          <p className="mt-1 text-xs">
            Status: <strong>{prediction?.status || 'waiting'}</strong>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Target match: {prediction?.label === selected?.label ? 'Yes' : 'No'}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Dynamic live prediction</p>
          <p className="mt-2 font-head text-xl font-bold">
            {dynamicState.prediction || (dynamicState.rejectionStatus === 'rejected-unclassified'
              ? 'Unclassified movement'
              : '—')}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Confidence: {dynamicState.confidence === null
              ? 'unavailable; no verified production definition'
              : `${Math.round(dynamicState.confidence * 100)}%`}
          </p>
          <p className="mt-1 text-xs">
            Tracking/rejection: <strong>{dynamicState.status.replaceAll('-', ' ')}</strong>
            {' · '}{dynamicState.rejectionStatus.replaceAll('-', ' ')}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Hand data</p>
          <p className="mt-2 text-xs">Detected hands: {handCount}</p>
          <p className="mt-1 text-xs">Pattern: {features?.pattern || '—'}</p>
          <p className="mt-1 text-xs">Orientation: {features?.orientation || '—'}</p>
          <div className="mt-2 flex flex-wrap gap-1">
            {features ? Object.entries(features.fingers).map(([finger, extended]) => (
              <span key={finger} className="rounded-full bg-muted px-2 py-0.5 text-[10px]">
                {finger}: {extended ? 'extended' : 'folded'}
              </span>
            )) : <span className="text-xs text-muted-foreground">No hand data</span>}
          </div>
          <p className="mt-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Live MediaPipe landmarks ({liveLandmarks.length}/21)
          </p>
          {liveLandmarks.length === 21 ? (
            <div className="mt-1 max-h-56 overflow-auto rounded-lg border border-border">
              <table className="w-full text-[10px] tabular-nums">
                <thead className="sticky top-0 bg-muted text-left">
                  <tr><th className="p-1.5">#</th><th className="p-1.5">x</th><th className="p-1.5">y</th><th className="p-1.5">z</th></tr>
                </thead>
                <tbody>
                  {liveLandmarks.map((point) => (
                    <tr key={point.id} className="border-t border-border/60">
                      <td className="p-1.5">{point.id}</td>
                      <td className="p-1.5">{point.x.toFixed(4)}</td>
                      <td className="p-1.5">{point.y.toFixed(4)}</td>
                      <td className="p-1.5">{point.z.toFixed(4)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="mt-1 text-xs text-muted-foreground">Show one hand to populate the 21-point table.</p>}
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Recognition history</p>
          {recognitionHistory.length ? (
            <ul className="mt-2 space-y-1 text-xs">
              {recognitionHistory.map((entry, index) => <li key={`${entry}-${index}`}>{entry}</li>)}
            </ul>
          ) : <p className="mt-2 text-xs text-muted-foreground">No recognitions yet.</p>}
        </div>
      </div>
    </div>
  )
}
