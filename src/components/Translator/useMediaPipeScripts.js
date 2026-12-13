// ============================================
// Loads MediaPipe Hands + Camera utils from the
// jsdelivr CDN. The library expects to be on
// `window` so we have to inject script tags rather
// than `import` the npm package.
// ============================================

import { useEffect, useState } from 'react'

const HANDS_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js'
const CAMERA_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js'

export function useMediaPipeScripts() {
  const [state, setState] = useState('idle')

  useEffect(() => {
    let cancelled = false
    const existing = Array.from(document.getElementsByTagName('script')).map(
      (s) => s.src,
    )
    const needsHands = !existing.includes(HANDS_URL)
    const needsCamera = !existing.includes(CAMERA_URL)

    if (!needsHands && !needsCamera) {
      const wait = setInterval(() => {
        if (window.Hands && window.Camera) {
          clearInterval(wait)
          if (!cancelled) setState('ready')
        }
      }, 80)
      return () => {
        cancelled = true
        clearInterval(wait)
      }
    }

    setState('loading')

    const loadScript = (src) =>
      new Promise((resolve, reject) => {
        const s = document.createElement('script')
        s.src = src
        s.crossOrigin = 'anonymous'
        s.async = true
        s.onload = () => resolve()
        s.onerror = () => reject(new Error(`Failed to load ${src}`))
        document.head.appendChild(s)
      })

    ;(async () => {
      try {
        if (needsHands) await loadScript(HANDS_URL)
        if (needsCamera) await loadScript(CAMERA_URL)
        const wait = setInterval(() => {
          if (window.Hands && window.Camera) {
            clearInterval(wait)
            if (!cancelled) setState('ready')
          }
        }, 80)
      } catch (err) {
        console.error(err)
        if (!cancelled) setState('error')
      }
    })()

    return () => {
      cancelled = true
    }
  }, [])

  return state
}

export function getHandsConstructor() {
  if (typeof window === 'undefined') return null
  return window.Hands || null
}

export function getCameraConstructor() {
  if (typeof window === 'undefined') return null
  return window.Camera || null
}
