// ============================================
// SignBridge — Global app store (Zustand)
// Holds history, saved phrases, stats, profile,
// and settings. Private values are sourced from MySQL;
// LocalStorage is only a short-lived cache.
// ============================================

import { create } from 'zustand'
import {
  KEYS,
  uid,
  formatTime,
} from '../lib/storage'
import { api } from '../lib/api'

export const DEFAULT_SETTINGS = {
  speechRate: 1,
  speechPitch: 1,
  speechLang: 'en-US',
  voiceURI: null,
  autoSpeak: true,
  sensitivity: 5, // 1..10 — affects stable frames required
  showSkeleton: true,
  mirrorCamera: true,
  highContrast: false,
}

const emptyStats = {
  totalDetected: 0,
  sessionsCount: 0,
  totalTimeMs: 0,
  topGestures: {},
  sourceCounts: { sign: 0, text: 0, voice: 0, conversation: 0 },
  activityByDay: [],
  lastActive: null,
}

function dateKey(value) {
  const date = new Date(value)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function mapDashboardStats(data = {}) {
  const sourceCounts = { sign: 0, text: 0, voice: 0, conversation: 0 }
  for (const item of data.sourceCounts || []) {
    if (item.source in sourceCounts) sourceCounts[item.source] = Number(item.count) || 0
  }

  const topGestures = {}
  for (const item of data.topGestures || []) {
    topGestures[item.name] = Number(item.count) || 0
  }

  return {
    totalDetected: Number(data.totalTranslations) || 0,
    sessionsCount: Number(data.sessionsCount) || 0,
    totalTimeMs: Number(data.totalTimeMs) || 0,
    topGestures,
    sourceCounts,
    activityByDay: (data.activityByDay || []).map((item) => ({
      day: item.day,
      count: Number(item.count) || 0,
    })),
    lastActive: data.lastActive ? new Date(data.lastActive).getTime() : null,
  }
}

export const useSignBridge = create((set, get) => ({
  view: 'home',
  translatorMode: 'sign-to-text',
  postAuthView: null,
  historySourceFilter: 'all',
  authTab: 'login',
  history: [],
  phrases: [],
  stats: emptyStats,
  learningProgress: [],
  profile: null,
  settings: DEFAULT_SETTINGS,
  hydrated: false,
  authLoading: true,
  authenticated: false,
  analyticsStatus: 'idle',
  analyticsError: null,

  setView: (view) => {
    const privateViews = ['translator', 'conversation', 'dashboard', 'settings']
    if (privateViews.includes(view) && !get().authenticated) {
      set({ view: 'auth', authTab: 'login', postAuthView: view })
      return
    }
    set({ view, postAuthView: null })
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  },
  setTranslatorMode: (translatorMode) => set({ translatorMode }),
  setHistorySourceFilter: (historySourceFilter) => set({ historySourceFilter }),
  setAuthTab: (authTab) => set({ authTab }),

  addHistory: (entry) => {
    const now = Date.now()
    const full = {
      id: uid(),
      time: entry.time || formatTime(),
      timestamp: now,
      name: entry.name,
      emoji: entry.emoji,
      source: entry.source,
    }
    const history = [full, ...get().history].slice(0, 200)

    const stats = { ...get().stats }
    stats.totalDetected += 1
    stats.topGestures = { ...stats.topGestures }
    if (entry.source === 'sign' && entry.gestureId) {
      stats.topGestures[entry.name] = (stats.topGestures[entry.name] || 0) + 1
    }
    stats.sourceCounts = { ...stats.sourceCounts }
    stats.sourceCounts[entry.source] = (stats.sourceCounts[entry.source] || 0) + 1
    const today = dateKey(now)
    stats.activityByDay = [...stats.activityByDay]
    const todayActivity = stats.activityByDay.find((item) => item.day === today)
    if (todayActivity) {
      todayActivity.count += 1
    } else {
      stats.activityByDay.push({ day: today, count: 1 })
    }
    stats.lastActive = now

    set({ history, stats })
    if (get().authenticated) {
      api('/api/history', {
        method: 'POST',
        body: JSON.stringify({
          translatedText: entry.name,
          inputText: entry.name,
          translationType: entry.source || 'text',
          confidence: entry.confidence ?? null,
          gestureId: entry.gestureId ?? null,
        }),
      })
        .then(({ historyId }) => {
          const current = get().history.map((item) =>
            item.id === full.id ? { ...item, id: historyId } : item,
          )
          set({ history: current })
        })
        .catch(() => {})
    }
  },

  removeHistory: (id) => {
    const history = get().history.filter((h) => h.id !== id)
    set({ history })
    if (get().authenticated) {
      api(`/api/history/${id}`, { method: 'DELETE' })
        .then(() => get().refreshDashboardStats())
        .catch(() => {})
    }
  },

  clearHistory: () => {
    set({ history: [] })
    if (get().authenticated) {
      api('/api/history', { method: 'DELETE' })
        .then(() => get().refreshDashboardStats())
        .catch(() => {})
    }
  },

  addPhrase: (text, category) => {
    const phrase = {
      id: uid(),
      text: text.trim(),
      category: category || 'General',
      createdAt: Date.now(),
    }
    const phrases = [phrase, ...get().phrases]
    set({ phrases })
    if (get().authenticated) {
      api('/api/phrases', {
        method: 'POST',
        body: JSON.stringify({ phraseText: text.trim(), category: category || 'General' }),
      })
        .then(({ phraseId }) => {
          const current = get().phrases.map((item) =>
            item.id === phrase.id ? { ...item, id: phraseId } : item,
          )
          set({ phrases: current })
        })
        .catch(() => {})
    }
  },

  removePhrase: (id) => {
    const phrases = get().phrases.filter((p) => p.id !== id)
    set({ phrases })
    if (get().authenticated) {
      api(`/api/phrases/${id}`, { method: 'DELETE' }).catch(() => {})
    }
  },

  updatePhrase: (id, text) => {
    const phrases = get().phrases.map((p) =>
      p.id === id ? { ...p, text: text.trim() } : p,
    )
    set({ phrases })
    if (get().authenticated) {
      const phrase = phrases.find((item) => item.id === id)
      if (phrase) {
        api(`/api/phrases/${id}`, {
          method: 'PUT',
          body: JSON.stringify({ phraseText: phrase.text, category: phrase.category }),
        }).catch(() => {})
      }
    }
  },

  setProfile: (profile) => {
    set({ profile, authenticated: Boolean(profile) })
  },

  hydrateAuth: async () => {
    set({ authLoading: true })
    try {
      const { user } = await api('/api/auth/me')
      set({ profile: user, authenticated: true })
      await get().hydratePrivateData()
    } catch (error) {
      const isUnauthenticated = error?.status === 401
      set({
        profile: null,
        authenticated: false,
        history: [],
        phrases: [],
        stats: emptyStats,
        settings: DEFAULT_SETTINGS,
        learningProgress: [],
        analyticsStatus: 'idle',
        analyticsError: null,
      })
      if (!isUnauthenticated && typeof window !== 'undefined') {
        window.console.warn('Unable to verify authentication session.')
      }
      if (typeof window !== 'undefined') {
        ;[KEYS.history, KEYS.phrases, KEYS.stats, KEYS.profile, KEYS.settings].forEach((key) => {
          window.localStorage.removeItem(key)
        })
      }
    } finally {
      set({ authLoading: false, hydrated: true })
    }
  },

  login: async (loginId, password) => {
    const { user } = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ loginId, password }),
    })
    set({ profile: user, authenticated: true })
    await get().hydratePrivateData()
    return user
  },

  requestPasswordReset: async (email) => api('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  }),

  resetPassword: async (token, password, confirmPassword) => api('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, password, confirmPassword }),
  }),

  updateProfile: async (payload) => {
    const { user } = await api('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
    set({ profile: user })
    return user
  },

  changePassword: async (payload) => api('/api/auth/password', {
    method: 'PUT',
    body: JSON.stringify(payload),
  }),

  signup: async (payload) => {
    const { user } = await api('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    set({ profile: user, authenticated: true })
    await get().hydratePrivateData()
    return user
  },

  logout: async () => {
    await api('/api/auth/logout', { method: 'POST' })
    set({
      profile: null,
      authenticated: false,
      view: 'home',
      postAuthView: null,
      history: [],
      phrases: [],
      stats: emptyStats,
      settings: DEFAULT_SETTINGS,
      learningProgress: [],
      analyticsStatus: 'idle',
      analyticsError: null,
    })
    if (typeof window !== 'undefined') {
      Object.values(KEYS).forEach((key) => {
        if (key !== KEYS.theme) window.localStorage.removeItem(key)
      })
    }
  },

  hydratePrivateData: async () => {
    if (!get().authenticated) return
    set({ analyticsStatus: 'loading', analyticsError: null })
    try {
      const [historyResult, phraseResult, settingsResult, dashboardResult] = await Promise.all([
        api('/api/history?limit=200'),
        api('/api/phrases'),
        api('/api/settings'),
        api('/api/dashboard/stats'),
      ])
      const history = (historyResult.history || []).map((item) => ({
        id: item.history_id,
        time: formatTime(new Date(item.created_at)),
        timestamp: new Date(item.created_at).getTime(),
        name: item.gesture_name || item.translated_text,
        gestureId: item.gesture_id,
        emoji: '•',
        source: item.translation_type,
      }))
      const phrases = (phraseResult.phrases || []).map((item) => ({
        id: item.phrase_id,
        text: item.phrase_text,
        category: item.category,
        createdAt: new Date(item.created_at).getTime(),
      }))
      const remote = settingsResult.settings || {}
      const settings = {
        ...get().settings,
        voiceURI: remote.preferred_voice,
        speechLang: remote.preferred_language || 'en-US',
        sensitivity: remote.recognition_sensitivity ?? 5,
        autoSpeak: Boolean(remote.speech_enabled),
        speechRate: Number(remote.speech_rate ?? 1),
        speechPitch: Number(remote.speech_pitch ?? 1),
        showSkeleton: remote.show_skeleton !== false,
        mirrorCamera: remote.mirror_camera !== false,
        highContrast: Boolean(remote.high_contrast),
      }
      const dbStats = dashboardResult.stats || {}
      set({
        history,
        phrases,
        settings,
        stats: mapDashboardStats(dbStats),
        learningProgress: dbStats.learningProgress || [],
        analyticsStatus: 'ready',
        analyticsError: null,
      })
    } catch (error) {
      set({
        analyticsStatus: 'error',
        analyticsError: error?.message || 'Dashboard data could not be loaded.',
      })
    }
  },

  refreshDashboardStats: async () => {
    if (!get().authenticated) return
    set({ analyticsStatus: 'loading', analyticsError: null })
    try {
      const { stats: dashboardStats } = await api('/api/dashboard/stats')
      set({
        stats: mapDashboardStats(dashboardStats),
        learningProgress: dashboardStats.learningProgress || [],
        analyticsStatus: 'ready',
        analyticsError: null,
      })
    } catch (error) {
      set({
        analyticsStatus: 'error',
        analyticsError: error?.message || 'Dashboard data could not be loaded.',
      })
    }
  },

  updateSettings: (partial) => {
    const settings = { ...get().settings, ...partial }
    set({ settings })
    if (get().authenticated) {
      api('/api/settings', {
        method: 'PUT',
        body: JSON.stringify({
          ...(partial.theme ? { theme: partial.theme } : {}),
          ...(partial.voiceURI !== undefined ? { preferredVoice: partial.voiceURI } : {}),
          ...(partial.speechLang ? { preferredLanguage: partial.speechLang } : {}),
          ...(partial.sensitivity !== undefined ? { recognitionSensitivity: partial.sensitivity } : {}),
          ...(partial.autoSpeak !== undefined ? { speechEnabled: partial.autoSpeak } : {}),
          ...(partial.speechRate !== undefined ? { speechRate: partial.speechRate } : {}),
          ...(partial.speechPitch !== undefined ? { speechPitch: partial.speechPitch } : {}),
          ...(partial.showSkeleton !== undefined ? { showSkeleton: partial.showSkeleton } : {}),
          ...(partial.mirrorCamera !== undefined ? { mirrorCamera: partial.mirrorCamera } : {}),
          ...(partial.highContrast !== undefined ? { highContrast: partial.highContrast } : {}),
        }),
      }).catch(() => {})
    }
  },

  resetSettings: () => {
    set({ settings: DEFAULT_SETTINGS })
    if (get().authenticated) {
      api('/api/settings', {
        method: 'PUT',
        body: JSON.stringify({
          preferredVoice: null,
          preferredLanguage: 'en-US',
          recognitionSensitivity: 5,
          speechEnabled: true,
          speechRate: 1,
          speechPitch: 1,
          showSkeleton: true,
          mirrorCamera: true,
          highContrast: false,
        }),
      }).catch(() => {})
    }
  },

  recordSession: (durationMs) => {
    const stats = { ...get().stats }
    stats.sessionsCount += 1
    stats.totalTimeMs += durationMs
    stats.lastActive = Date.now()
    set({ stats })
    if (get().authenticated) {
      api('/api/history/sessions', {
        method: 'POST',
        body: JSON.stringify({ sessionType: 'sign' }),
      })
        .then(({ sessionId }) => api(`/api/history/sessions/${sessionId}/end`, {
          method: 'PUT',
          body: JSON.stringify({ durationMs }),
        }))
        .catch(() => {})
    }
  },

  hydrate: () => {
    if (get().hydrated) return
    get().hydrateAuth()
    set({ history: [], phrases: [], stats: emptyStats, profile: null, hydrated: true })
  },
}))
