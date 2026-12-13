import { useState, useRef, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'react-hot-toast'
import {
  Volume2,
  X,
  Camera as CameraIcon,
  StopCircle,
  AlertCircle,
  RefreshCw,
} from 'lucide-react'
import { useSignBridge } from '../../store/useSignBridge'
import {
  ACTIVE_GESTURES,
  GESTURES,
  HAND_CONNECTIONS,
  PENDING_GESTURES,
  STABLE_FRAMES_REQUIRED,
} from '../../lib/gestures'
import {
  emitConfirmedStaticGesture,
  StaticRecognitionStabilizer,
} from '../../lib/staticRecognizer'
import { describeMovement } from '../../lib/movementFeatures'
import { speak } from '../../lib/speech'
import {
  useMediaPipeScripts,
  getHandsConstructor,
  getCameraConstructor,
} from './useMediaPipeScripts'

export function SignToText({ active, onRecognized, compact = false }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const cameraRef = useRef(null)
  const handsRef = useRef(null)

  const settings = useSignBridge((s) => s.settings)
  const addHistory = useSignBridge((s) => s.addHistory)
  const addPhrase = useSignBridge((s) => s.addPhrase)
  const recordSession = useSignBridge((s) => s.recordSession)

  const scriptsState = useMediaPipeScripts()

  const [running, setRunning] = useState(false)
  const [starting, setStarting] = useState(false)
  const [handCount, setHandCount] = useState(0)
  const [resultGesture, setResultGesture] = useState(null)
  const [resultSource, setResultSource] = useState(null)
  const [confidence, setConfidence] = useState(0)
  const [cameraError, setCameraError] = useState(null)
  const [fps, setFps] = useState(0)
  const [fingerStates, setFingerStates] = useState(null)
  const [handOrientation, setHandOrientation] = useState(null)
  const [predictionStatus, setPredictionStatus] = useState('Detecting hand')
  const [sentenceWords, setSentenceWords] = useState([])
  const [debugEnabled, setDebugEnabled] = useState(false)
  const [recognitionDebug, setRecognitionDebug] = useState(null)
  const [dynamicState, setDynamicState] = useState({
    status: 'waiting',
    motionActive: false,
    features: null,
    prediction: null,
  })

  // Refs hold debounce state across animation frames without re-render churn
  const currentGestureRef = useRef(null)
  const stableGestureRef = useRef(null)
  const stableCountRef = useRef(0)
  const lastSpokenRef = useRef(null)
  const sessionStartRef = useRef(null)
  const lastFrameTimeRef = useRef(0)
  const fpsAccRef = useRef([])
  const dynamicEngineRef = useRef(null)
  const lastDynamicUiUpdateRef = useRef(0)
  const onRecognizedRef = useRef(onRecognized)
  const lastRecognizedCallbackRef = useRef({ label: null, at: 0 })
  const staticStabilizerRef = useRef(null)
  const debugEnabledRef = useRef(false)
  debugEnabledRef.current = debugEnabled
  if (!staticStabilizerRef.current) {
    staticStabilizerRef.current = new StaticRecognitionStabilizer({
      requiredFrames: STABLE_FRAMES_REQUIRED,
      smoothingFrames: 5,
      cooldownMs: 1500,
    })
  }
  onRecognizedRef.current = onRecognized

  const emitRecognized = useCallback((recognition, source) => {
    const now = performance.now()
    const previous = lastRecognizedCallbackRef.current
    if (
      previous.label === recognition.label &&
      now - previous.at < 1800
    ) return
    previous.label = recognition.label
    previous.at = now
    onRecognizedRef.current?.({
      id: recognition.id,
      label: recognition.label,
      confidence: recognition.confidence,
      source,
    })
  }, [])
  // Sign-to-Text currently runs the restored static, single-hand vocabulary only.
  // Dynamic entries remain in the learning library but cannot emit live labels.
  if (!dynamicEngineRef.current) {
    dynamicEngineRef.current = {
      push: () => ({
        status: 'static-only',
        motionActive: false,
        features: null,
        prediction: null,
      }),
      reset: () => {},
    }
  }

  const onResults = useCallback(
    (results) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      ctx.save()
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      // FPS estimate
      const now = performance.now()
      if (lastFrameTimeRef.current) {
        const delta = now - lastFrameTimeRef.current
        fpsAccRef.current.push(1000 / delta)
        if (fpsAccRef.current.length > 30) fpsAccRef.current.shift()
        const avg =
          fpsAccRef.current.reduce((a, b) => a + b, 0) / fpsAccRef.current.length
        setFps(Math.round(avg))
      }
      lastFrameTimeRef.current = now

      const hasHands =
        results.multiHandLandmarks && results.multiHandLandmarks.length > 0
      setHandCount(hasHands ? results.multiHandLandmarks.length : 0)

      if (!hasHands) {
        const dynamicResult = dynamicEngineRef.current.push(null, now)
        if (now - lastDynamicUiUpdateRef.current >= 180) {
          setDynamicState({
            status: dynamicResult.status,
            motionActive: false,
            features: null,
            prediction: null,
          })
          lastDynamicUiUpdateRef.current = now
        }
        stableGestureRef.current = null
        stableCountRef.current = 0
        staticStabilizerRef.current.reset()
        setFingerStates(null)
        setHandOrientation(null)
        setPredictionStatus('Detecting hand')
        setResultGesture(null)
        setResultSource(null)
        setConfidence(0)
        if (import.meta.env.MODE === 'development' && debugEnabledRef.current) {
          setRecognitionDebug({
            predictedGesture: 'Unknown',
            confidence: 0,
            stabilityFrames: 0,
            rejectionReason: 'no-hand-landmarks',
            features: null,
          })
        }
        ctx.restore()
        return
      }

      const landmarks = results.multiHandLandmarks[0]
      if (settings.showSkeleton) drawLandmarks(ctx, canvas, landmarks)
      if (results.multiHandLandmarks.length > 1) {
        dynamicEngineRef.current.reset()
        staticStabilizerRef.current.reset()
        stableGestureRef.current = null
        setDynamicState({
          status: 'two-hand-input',
          motionActive: false,
          features: null,
          prediction: null,
        })
      } else {
        const dynamicResult = dynamicEngineRef.current.push(landmarks, now)
        if (dynamicResult.event || now - lastDynamicUiUpdateRef.current >= 180) {
          setDynamicState({
            status: dynamicResult.status,
            motionActive: dynamicResult.motionActive,
            features: dynamicResult.event?.features || dynamicResult.features,
            prediction: dynamicResult.prediction,
          })
          lastDynamicUiUpdateRef.current = now
        }

        if (dynamicResult.prediction?.gesture) {
          const gesture = dynamicResult.prediction.gesture
          const gestureInfo = GESTURES.find((item) => item.id === gesture.id)
          setResultGesture({ label: gesture.label, emoji: gestureInfo?.emoji || '🤟' })
          setResultSource('dynamic')
          setConfidence(Math.round(dynamicResult.prediction.confidence * 100))
          setPredictionStatus('Detecting hand')
          currentGestureRef.current = null
          stableGestureRef.current = `dynamic:${gesture.id}`
          stableCountRef.current = 0
          addHistory({
            name: gesture.label,
            emoji: gestureInfo?.emoji,
            source: 'sign',
            gestureId: gesture.id,
            confidence: dynamicResult.prediction.confidence,
          })
          emitRecognized({
            id: gesture.id,
            label: gesture.label,
            confidence: dynamicResult.prediction.confidence,
          }, 'dynamic')
          if (settings.autoSpeak) {
            speak(gesture.label, {
              rate: settings.speechRate,
              pitch: settings.speechPitch,
              lang: settings.speechLang,
              voiceURI: settings.voiceURI,
            })
          }
          ctx.restore()
          return
        }

      }

      if (results.multiHandLandmarks.length > 1) {
        setFingerStates(null)
        setHandOrientation(null)
        setResultGesture(null)
        setResultSource(null)
        setConfidence(0)
        setPredictionStatus('Unknown gesture')
        if (import.meta.env.MODE === 'development' && debugEnabledRef.current) {
          setRecognitionDebug({
            predictedGesture: 'Unknown',
            confidence: 0,
            stabilityFrames: 0,
            rejectionReason: 'multiple-hands-not-supported',
            features: null,
          })
        }
        ctx.restore()
        return
      }

      const handedness = results.multiHandedness?.[0]?.label || null
      const recognition = staticStabilizerRef.current.push(
        landmarks,
        settings.sensitivity,
        handedness,
        now,
      )
      const features = recognition.features
      if (import.meta.env.MODE === 'development' && debugEnabledRef.current) {
        const candidate = recognition.gesture || recognition.candidate
        setRecognitionDebug({
          predictedGesture: recognition.gesture?.label || candidate?.label || 'Unknown',
          confidence: recognition.confidence,
          candidateEvidence: candidate?.confidence ?? 0,
          candidateDetails: candidate ? {
            label: candidate.label,
            weakestFinger: candidate.weakestFinger,
            insufficientFinger: candidate.insufficientFinger,
            fingerEvidence: candidate.fingerEvidence,
          } : null,
          stabilityFrames: recognition.stableFrames || 0,
          rejectionReason: recognition.status === 'candidate'
            ? 'waiting-for-stable-frames'
            : recognition.status === 'cooldown'
              ? 'duplicate-cooldown'
              : recognition.rejectionReason,
          features: features ? {
            pattern: features.pattern,
            fingers: features.fingers,
            uncertainFingers: features.uncertainFingers,
            rawFingerScores: features.rawFingerScores,
            fingerScores: features.fingerScores,
            fingerAngles: features.fingerAngles,
            palmSpan: features.palmSpan,
            palmNormal: features.palmNormal,
            palmPlaneViewScore: features.palmPlaneViewScore,
            quality: features.quality,
            orientation: features.orientation,
            handedness: features.handedness,
            normalizedLandmarks: features.normalized,
          } : null,
        })
      }
      setFingerStates(features?.fingers || null)
      setHandOrientation(features?.orientation || null)
      setPredictionStatus(
        recognition.status === 'stable'
          ? 'Gesture recognized'
          : recognition.status === 'candidate'
            ? 'Stabilizing gesture'
            : recognition.status === 'cooldown' &&
                stableGestureRef.current &&
                !String(stableGestureRef.current).startsWith('dynamic:')
              ? 'Gesture recognized'
              : 'Unknown gesture',
      )
      const matched = recognition.gesture

      if (matched) {
        setResultGesture({ label: matched.label, emoji: matched.emoji })
        setResultSource('static')
        setConfidence(Math.round(recognition.confidence * 100))
      } else if (recognition.status !== 'cooldown') {
        setResultGesture(null)
        setResultSource(null)
        setConfidence(0)
      }

      if (
        matched &&
        matched.label !== stableGestureRef.current
      ) {
        stableGestureRef.current = matched.label
        emitConfirmedStaticGesture(recognition, emitRecognized)
        addHistory({
          name: matched.label,
          emoji: GESTURES.find((gesture) => gesture.id === matched.id)?.emoji,
          source: 'sign',
          gestureId: matched.id,
          confidence: matched.confidence,
        })
        if (settings.autoSpeak && matched.label !== lastSpokenRef.current) {
          speak(matched.label, {
            rate: settings.speechRate,
            pitch: settings.speechPitch,
            lang: settings.speechLang,
            voiceURI: settings.voiceURI,
          })
          lastSpokenRef.current = matched.label
        }
      }

      if (!matched && recognition.status !== 'cooldown' && recognition.status !== 'candidate') {
        stableGestureRef.current = null
      }
      ctx.restore()
    },
    [addHistory, emitRecognized, settings],
  )

  async function startCamera() {
    if (scriptsState !== 'ready') {
      setCameraError('MediaPipe is still loading — please wait a moment and try again.')
      return
    }
    setStarting(true)
    setCameraError(null)
    try {
      const HandsCtor = getHandsConstructor()
      const CameraCtor = getCameraConstructor()
      if (!HandsCtor || !CameraCtor) {
        throw new Error('MediaPipe libraries not loaded.')
      }

      if (!handsRef.current) {
        handsRef.current = new HandsCtor({
          locateFile: (file) =>
            `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
        })
        handsRef.current.setOptions({
          maxNumHands: 1,
          modelComplexity: 1,
          minDetectionConfidence: 0.7,
          minTrackingConfidence: 0.6,
        })
        handsRef.current.onResults(onResults)
      }

      cameraRef.current = new CameraCtor(videoRef.current, {
        onFrame: async () => {
          if (handsRef.current) await handsRef.current.send({ image: videoRef.current })
        },
        width: 640,
        height: 480,
      })

      await cameraRef.current.start()
      const stream = videoRef.current?.srcObject
      const hasLiveTrack = stream?.getVideoTracks().some(
        (track) => track.readyState === 'live',
      )
      if (!hasLiveTrack) {
        throw new Error('Camera started without a live video track.')
      }
      if (canvasRef.current) {
        canvasRef.current.width = 640
        canvasRef.current.height = 480
      }
      sessionStartRef.current = Date.now()
      setRunning(true)
    } catch (err) {
      console.error('Camera start failed:', err)
      stopCamera()
      const denied = err?.name === 'NotAllowedError' ||
        err?.name === 'PermissionDeniedError'
      const missing = err?.name === 'NotFoundError' ||
        err?.name === 'DevicesNotFoundError'
      const inUse = err?.name === 'NotReadableError' ||
        err?.name === 'TrackStartError'
      setCameraError(
        denied
          ? 'Camera permission was denied. Allow camera access in your browser and try again.'
          : missing
            ? 'No camera was found. Connect a webcam and try again.'
            : inUse
              ? 'The camera is already in use or unavailable. Close other camera apps and try again.'
              : 'Camera access was blocked or unavailable. Check the camera and browser permissions.',
      )
    } finally {
      setStarting(false)
    }
  }

  function stopCamera() {
    if (cameraRef.current) {
      try {
        cameraRef.current.stop()
      } catch {
        /* already stopped */
      }
      cameraRef.current = null
    }
    const video = videoRef.current
    if (video && video.srcObject) {
      const stream = video.srcObject
      stream.getTracks().forEach((t) => t.stop())
      video.srcObject = null
    }
    const canvas = canvasRef.current
    if (canvas) {
      const ctx = canvas.getContext('2d')
      ctx?.clearRect(0, 0, canvas.width, canvas.height)
    }

    if (sessionStartRef.current) {
      recordSession(Date.now() - sessionStartRef.current)
      sessionStartRef.current = null
    }
    if (handsRef.current) {
      try {
        handsRef.current.close()
      } catch {
        /* already closed */
      }
      handsRef.current = null
    }

    setRunning(false)
    dynamicEngineRef.current?.reset()
    setDynamicState({
      status: 'waiting',
      motionActive: false,
      features: null,
      prediction: null,
    })
    setHandCount(0)
    setResultGesture(null)
    setResultSource(null)
    setConfidence(0)
    currentGestureRef.current = null
    stableGestureRef.current = null
    stableCountRef.current = 0
    staticStabilizerRef.current?.reset()
    lastSpokenRef.current = null
    setFps(0)
    setFingerStates(null)
    setHandOrientation(null)
    setPredictionStatus('Detecting hand')
    setRecognitionDebug(null)
  }

  // Stop camera automatically when the tab is hidden or panel is unmounted.
  useEffect(() => {
    if (!running) return
    const onHide = () => {
      if (document.hidden) stopCamera()
    }
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [running])

  // Auto-stop when the parent hides this panel.
  useEffect(() => {
    if (!active && running) stopCamera()
  }, [active])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (cameraRef.current) {
        try {
          cameraRef.current.stop()
        } catch {
          /* ignore */
        }
      }
      if (handsRef.current) {
        try {
          handsRef.current.close()
        } catch {
          /* ignore */
        }
      }
      const video = videoRef.current
      if (video?.srcObject) {
        video.srcObject.getTracks().forEach((track) => track.stop())
      }
    }
  }, [])

  const handleSpeak = () => {
    if (resultGesture) {
      speak(resultGesture.label, {
        rate: settings.speechRate,
        pitch: settings.speechPitch,
        lang: settings.speechLang,
        voiceURI: settings.voiceURI,
      })
    }
  }

  const sentenceText = sentenceWords.join(' ')

  const handleAddWord = () => {
    if (!resultGesture) return
    setSentenceWords((words) => [...words, resultGesture.label])
  }

  const handleRemoveWord = () => {
    setSentenceWords((words) => words.slice(0, -1))
  }

  const handleClearSentence = () => {
    setSentenceWords([])
  }

  const handleCopySentence = async () => {
    if (!sentenceText) return
    try {
      await navigator.clipboard.writeText(sentenceText)
      toast.success('Sentence copied.')
    } catch {
      toast.error('Copy is unavailable in this browser.')
    }
  }

  const handleSaveSentence = () => {
    if (!sentenceText) return
    addPhrase(sentenceText, 'Sign Translation')
    addHistory({ name: sentenceText, source: 'sign' })
    toast.success('Sentence saved to phrases and history.')
  }

  const handleSpeakSentence = () => {
    if (!sentenceText) return
    speak(sentenceText, {
      rate: settings.speechRate,
      pitch: settings.speechPitch,
      lang: settings.speechLang,
      voiceURI: settings.voiceURI,
    })
  }

  return (
    <div className={compact
      ? 'grid gap-5'
      : 'grid gap-5 lg:grid-cols-[1.3fr_1fr]'}>
      {/* Camera side */}
      <div>
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xl shadow-black/5">
          <div className="p-4">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-black ring-1 ring-inset ring-white/5">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`h-full w-full object-cover ${settings.mirrorCamera ? 'sb-mirror' : ''}`}
              />
              <canvas
                ref={canvasRef}
                className={`absolute inset-0 h-full w-full ${settings.mirrorCamera ? 'sb-mirror' : ''}`}
              />

              {/* Camera corner brackets */}
              {running && (
                <>
                  <div className="pointer-events-none absolute left-4 top-4 h-6 w-6 border-l-2 border-t-2 border-brand" />
                  <div className="pointer-events-none absolute right-4 top-4 h-6 w-6 border-r-2 border-t-2 border-brand" />
                  <div className="pointer-events-none absolute bottom-4 left-4 h-6 w-6 border-b-2 border-l-2 border-brand" />
                  <div className="pointer-events-none absolute bottom-4 right-4 h-6 w-6 border-b-2 border-r-2 border-brand" />
                </>
              )}

              {!running && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-black/90 to-black/70 p-6 text-center backdrop-blur-sm">
                  <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="flex h-14 w-14 items-center justify-center rounded-full bg-brand/10 ring-1 ring-inset ring-brand/30"
                  >
                    <CameraIcon className="h-7 w-7 text-brand" />
                  </motion.div>
                  <p className="max-w-sm text-sm text-muted-foreground">
                    {cameraError || 'Camera is off. Allow access to start translating.'}
                  </p>
                  {scriptsState === 'loading' && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium">
                      <RefreshCw className="h-3 w-3 animate-spin" />
                      Loading MediaPipe…
                    </span>
                  )}
                  {scriptsState === 'error' && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/10 px-2.5 py-1 text-[11px] font-medium text-red-600">
                      <AlertCircle className="h-3 w-3" /> Failed to load detection model
                    </span>
                  )}
                </div>
              )}

              {running && (
                <div className="absolute left-3 top-3 inline-flex items-center gap-2 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md ring-1 ring-inset ring-white/10">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand animate-pulse-dot" />
                  LIVE
                </div>
              )}

              {running && (
                <div className="absolute right-3 top-3 flex items-center gap-2">
                  {fps > 0 && (
                    <div className="rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md ring-1 ring-inset ring-white/10">
                      <span className="font-mono">{fps}</span> fps
                    </div>
                  )}
                  <div
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium backdrop-blur-md ring-1 ring-inset ring-white/10 ${
                      handCount > 0
                        ? 'bg-teal/30 text-teal'
                        : 'bg-black/40 text-white/60'
                    }`}
                  >
                    {handCount > 0 ? `${handCount} hand${handCount > 1 ? 's' : ''}` : 'no hands'}
                  </div>
                </div>
              )}

              {running && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-[10px] text-white/80 backdrop-blur-md ring-1 ring-inset ring-white/10">
                  {settings.mirrorCamera ? 'Mirrored view' : 'Direct view'} ·{' '}
                  {settings.showSkeleton ? 'Skeleton on' : 'Skeleton off'}
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={startCamera}
                disabled={running || starting || scriptsState !== 'ready'}
                className="flex h-10 items-center rounded-full bg-gradient-to-r from-brand to-brand-deep px-5 text-sm font-semibold text-white shadow-md shadow-brand/30 hover:shadow-lg hover:shadow-brand/40 disabled:opacity-50"
              >
                <CameraIcon className="mr-2 h-4 w-4" />
                {starting ? 'Starting…' : running ? 'Camera Running' : 'Start Camera'}
              </button>
              <button
                onClick={stopCamera}
                disabled={!running}
                className="flex h-10 items-center rounded-full border border-border px-5 text-sm font-medium disabled:opacity-50"
              >
                <StopCircle className="mr-2 h-4 w-4" />
                End Session
              </button>
            </div>

            <p className="mt-3 text-xs text-muted-foreground">
              {handCount > 0
                ? `${handCount} hand${handCount > 1 ? 's' : ''} detected`
                : running
                  ? 'No hands detected — show your hand to the camera.'
                  : "Camera idle. Click Start Camera when you're ready."}
            </p>
          </div>
        </div>
      </div>

      {/* Result side */}
      <div className="space-y-5">
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Dynamic sequence
            </p>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] capitalize">
              {dynamicState.status.replaceAll('-', ' ')}
            </span>
          </div>
          <p className="mt-2 font-head text-xl font-bold">
            {dynamicState.prediction?.gesture?.label || (
              dynamicState.motionActive
                ? 'Tracking movement…'
                : 'No verified dynamic match'
            )}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {dynamicState.features
              ? `${describeMovement(dynamicState.features)} · ${dynamicState.features.durationMs} ms`
              : dynamicState.status === 'two-hand-input'
                ? 'Two-hand sequence tracking is not enabled in this stage.'
                : 'Motion is tracked; no unverified sign label is emitted.'}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Confidence: {dynamicState.prediction
              ? `${Math.round(dynamicState.prediction.confidence * 100)}%`
              : '— (no verified classifier)'}
            {dynamicState.features
              ? ` · speed ${dynamicState.features.averageSpeed.toFixed(2)} palm widths/s`
              : ''}
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border shadow-lg shadow-black/5">
          <div className="relative bg-gradient-to-br from-brand-soft/50 via-card to-teal-soft/30 p-5">
            {/* Background pattern */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-[0.04]"
              style={{
                backgroundImage: 'radial-gradient(circle, currentColor 1px, transparent 1px)',
                backgroundSize: '16px 16px',
              }}
            />

            <div className="relative">
              <div className="flex items-center justify-between">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">
                  Detected sign
                </p>
                {resultGesture && (
                  <div className="flex items-center gap-1">
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                      {resultSource === 'dynamic' ? 'Dynamic sequence' : 'Static handshape'}
                    </span>
                    <motion.span
                      key={resultGesture.label}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="rounded-full bg-brand/15 px-2 py-0.5 text-[10px] font-semibold text-brand-deep"
                    >
                      New
                    </motion.span>
                  </div>
                )}
              </div>

              <motion.div
                key={resultGesture?.label || 'empty'}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="mt-2 flex items-center gap-3"
              >
                {resultGesture ? (
                  <>
                    <span className="text-5xl">{resultGesture.emoji}</span>
                    <div>
                      <div className="font-head text-3xl font-bold leading-tight">
                        {resultGesture.label}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="py-2">
                    <div className="font-head text-3xl font-bold leading-tight text-muted-foreground/40">
                      —
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {predictionStatus === 'Unknown gesture'
                        ? 'Unknown gesture'
                        : 'Waiting for a sign…'}
                    </p>
                  </div>
                )}
              </motion.div>

              <div className="mt-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span
                    className="font-medium"
                    title="Conservative finger-state evidence scaled by landmark quality; not a measured accuracy rate"
                  >
                    {resultSource === 'dynamic' ? 'Dynamic score' : 'Match evidence'}
                  </span>
                  <span className="font-mono font-semibold text-foreground">
                    {confidence}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-brand to-gold transition-all duration-200"
                    style={{ width: `${confidence}%` }}
                  />
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {fingerStates ? (
                  Object.entries(fingerStates).map(([finger, extended]) => (
                    <span
                      key={finger}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        extended
                          ? 'bg-teal/20 text-teal-700 dark:text-teal-300'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {finger}: {extended ? 'extended' : 'folded'}
                    </span>
                  ))
                ) : (
                  <span className="text-[10px] text-muted-foreground">
                    Finger states appear when a hand is detected.
                  </span>
                )}
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground">
                <span>{predictionStatus}</span>
                <span>Orientation: {handOrientation || 'unknown'}</span>
              </div>

              {import.meta.env.MODE === 'development' && (
                <div className="mt-3 border-t border-border/70 pt-3">
                  <button
                    type="button"
                    aria-expanded={debugEnabled}
                    onClick={() => {
                      setDebugEnabled((enabled) => !enabled)
                      setRecognitionDebug(null)
                    }}
                    className="text-[10px] font-semibold text-muted-foreground underline"
                  >
                    {debugEnabled ? 'Hide recognition debug' : 'Show recognition debug'}
                  </button>
                  {debugEnabled && recognitionDebug && (
                    <section
                      aria-label="Recognition debug information"
                      className="mt-2 max-h-64 overflow-auto rounded-lg bg-muted/70 p-2 text-[10px]"
                    >
                      <dl className="grid grid-cols-2 gap-x-3 gap-y-1">
                        <dt>Prediction</dt>
                        <dd>{recognitionDebug.predictedGesture}</dd>
                        <dt>Confidence</dt>
                        <dd>{Math.round(recognitionDebug.confidence * 100)}%</dd>
                        <dt>Candidate evidence</dt>
                        <dd>{Math.round(recognitionDebug.candidateEvidence * 100)}%</dd>
                        <dt>Stable frames</dt>
                        <dd>{recognitionDebug.stabilityFrames}</dd>
                        <dt>Rejection</dt>
                        <dd>{recognitionDebug.rejectionReason || 'none'}</dd>
                        <dt>Hand orientation</dt>
                        <dd>{recognitionDebug.features?.orientation || 'unknown'}</dd>
                        <dt>Palm-plane view</dt>
                        <dd>
                          {recognitionDebug.features
                            ? recognitionDebug.features.palmPlaneViewScore.toFixed(2)
                            : '—'}
                        </dd>
                      </dl>
                      {recognitionDebug.features?.fingers && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {['thumb', 'index', 'middle', 'ring', 'pinky'].map((finger) => (
                            <span
                              key={finger}
                              className="rounded bg-background px-1.5 py-0.5"
                            >
                              {finger}: {recognitionDebug.features.uncertainFingers.includes(finger)
                                ? 'uncertain'
                                : recognitionDebug.features.fingers[finger]
                                  ? 'extended'
                                  : 'folded'}
                            </span>
                          ))}
                        </div>
                      )}
                      <pre className="mt-2 whitespace-pre-wrap break-all font-mono">
                        {JSON.stringify({
                          candidate: recognitionDebug.candidateDetails,
                          features: recognitionDebug.features,
                        }, null, 2)}
                      </pre>
                    </section>
                  )}
                </div>
              )}

              <div className="mt-4 flex gap-2">
                <button
                  onClick={handleSpeak}
                  disabled={!resultGesture}
                  className="flex h-9 items-center rounded-full border border-border px-4 text-sm font-medium disabled:opacity-50 hover:bg-muted"
                >
                  <Volume2 className="mr-2 h-4 w-4" />
                  Speak
                </button>
                <button
                  onClick={() => {
                    setResultGesture(null)
                    setResultSource(null)
                    setConfidence(0)
                    currentGestureRef.current = null
                  }}
                  className="flex h-9 items-center rounded-full border border-border px-4 text-sm font-medium hover:bg-muted"
                >
                  <X className="mr-2 h-4 w-4" />
                  Clear
                </button>
              </div>
            </div>
          </div>
        </div>

        {!compact && (
          <div className="rounded-2xl border border-border bg-card p-4 shadow-md shadow-black/5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Gesture sentence
            </p>
            <span className="text-xs text-muted-foreground">{sentenceWords.length} words</span>
          </div>
          <p className="mt-3 min-h-12 font-head text-xl font-semibold">
            {sentenceText || 'Add recognized words to build a sentence.'}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={handleAddWord}
              disabled={!resultGesture}
              className="h-9 rounded-full bg-gradient-to-r from-brand to-brand-deep px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              Add current word
            </button>
            <button
              onClick={handleRemoveWord}
              disabled={!sentenceWords.length}
              className="h-9 rounded-full border border-border px-4 text-sm font-medium disabled:opacity-50"
            >
              Remove last
            </button>
            <button
              onClick={handleClearSentence}
              disabled={!sentenceWords.length}
              className="h-9 rounded-full border border-border px-4 text-sm font-medium disabled:opacity-50"
            >
              Clear
            </button>
            <button
              onClick={handleCopySentence}
              disabled={!sentenceText}
              className="h-9 rounded-full border border-border px-4 text-sm font-medium disabled:opacity-50"
            >
              Copy
            </button>
            <button
              onClick={handleSpeakSentence}
              disabled={!sentenceText}
              className="h-9 rounded-full border border-border px-4 text-sm font-medium disabled:opacity-50"
            >
              Speak
            </button>
            <button
              onClick={handleSaveSentence}
              disabled={!sentenceText}
              className="h-9 rounded-full border border-border px-4 text-sm font-medium disabled:opacity-50"
            >
              Save
            </button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            This assembles recognized words. It does not infer complete natural ISL grammar.
          </p>
          </div>
        )}

        {!compact && (
          <div className="rounded-2xl border border-border bg-card shadow-md shadow-black/5">
            <div className="p-5">
            <h3 className="mb-3 flex items-center justify-between font-head text-sm font-semibold">
              <span>Recognized gestures</span>
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
                {ACTIVE_GESTURES.length} active signs
              </span>
            </h3>
            {ACTIVE_GESTURES.length === 0 ? (
              <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                No gestures are enabled for live recognition yet. {PENDING_GESTURES.length} legacy
                patterns are pending webcam validation and appear only in the development debug panel.
              </p>
            ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {ACTIVE_GESTURES.map((g) => {
                const isActive = resultGesture?.label === g.label
                return (
                  <motion.div
                    key={g.id}
                    animate={isActive ? { scale: [1, 1.04, 1] } : { scale: 1 }}
                    transition={{ duration: 0.3 }}
                    className={`rounded-lg border px-2.5 py-2 text-center text-xs transition-colors ${
                      isActive
                        ? 'border-brand bg-brand-soft font-semibold text-brand-deep shadow-sm shadow-brand/20'
                        : 'border-border bg-muted/30 text-muted-foreground hover:bg-muted/60'
                    }`}
                  >
                    <span className="mr-1">{g.emoji}</span>
                    {g.label}
                  </motion.div>
                )
              })}
            </div>
            )}
          </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ============================================
// Drawing — connects the 21 landmarks with lines
// and dots, like the original Phase 1 version.
// ============================================
function drawLandmarks(ctx, canvas, landmarks) {
  ctx.strokeStyle = '#ff6a3d'
  ctx.lineWidth = 3
  ctx.lineCap = 'round'
  HAND_CONNECTIONS.forEach(([a, b]) => {
    const p1 = landmarks[a]
    const p2 = landmarks[b]
    ctx.beginPath()
    ctx.moveTo(p1.x * canvas.width, p1.y * canvas.height)
    ctx.lineTo(p2.x * canvas.width, p2.y * canvas.height)
    ctx.stroke()
  })

  ctx.fillStyle = '#ffffff'
  landmarks.forEach((point) => {
    ctx.beginPath()
    ctx.arc(point.x * canvas.width, point.y * canvas.height, 4, 0, 2 * Math.PI)
    ctx.fill()
  })
}
