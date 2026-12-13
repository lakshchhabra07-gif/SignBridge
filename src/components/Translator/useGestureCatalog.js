import { useEffect, useMemo, useState } from 'react'
import { api } from '../../lib/api'
import {
  mergeGestureCatalog,
  translateGestureText,
} from '../../lib/gestureTranslation'

export function useGestureCatalog() {
  const [databaseCatalog, setDatabaseCatalog] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let active = true

    api('/api/gestures?includeInactive=true')
      .then(({ gestures }) => {
        if (!Array.isArray(gestures)) {
          throw new Error('The gesture API returned an invalid catalog.')
        }
        if (active) {
          setDatabaseCatalog(gestures)
          setError(null)
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message || 'Unable to load the gesture catalog.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const catalog = useMemo(
    () => mergeGestureCatalog(databaseCatalog),
    [databaseCatalog],
  )

  return { catalog, loading, error }
}

export function useGestureTranslation(text) {
  const { catalog, loading, error } = useGestureCatalog()
  const translation = useMemo(
    () => text ? translateGestureText(text, catalog) : { sequence: [] },
    [catalog, text],
  )

  return {
    ...translation,
    loading,
    error,
  }
}
