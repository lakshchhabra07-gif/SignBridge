import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'react-hot-toast'
import {
  Volume2,
  Gauge,
  Camera as CameraIcon,
  RotateCcw,
  PlayCircle,
  LogOut,
  Sliders,
  Eye,
  EyeOff,
  Save,
  KeyRound,
} from 'lucide-react'
import { useSignBridge } from '../../store/useSignBridge'
import {
  SPEECH_LANGUAGES,
  listVoices,
  speak,
  isSpeechSynthesisSupported,
} from '../../lib/speech'

export function SettingsPanel() {
  const settings = useSignBridge((s) => s.settings)
  const updateSettings = useSignBridge((s) => s.updateSettings)
  const resetSettings = useSignBridge((s) => s.resetSettings)
  const profile = useSignBridge((s) => s.profile)
  const updateProfile = useSignBridge((s) => s.updateProfile)
  const changePassword = useSignBridge((s) => s.changePassword)
  const logout = useSignBridge((s) => s.logout)
  const setView = useSignBridge((s) => s.setView)

  const [voices, setVoices] = useState([])
  const [profileName, setProfileName] = useState('')
  const [profileEmail, setProfileEmail] = useState('')
  const [profilePhone, setProfilePhone] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [profileSaving, setProfileSaving] = useState(false)
  const [passwordSaving, setPasswordSaving] = useState(false)

  useEffect(() => {
    if (!isSpeechSynthesisSupported()) return
    // Voices load asynchronously in some browsers.
    const refresh = () => setVoices(listVoices())
    refresh()
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = refresh
    }
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = null
      }
    }
  }, [])

  useEffect(() => {
    setProfileName(profile?.name || '')
    setProfileEmail(profile?.email || '')
    setProfilePhone(profile?.phone || '')
  }, [profile])

  const handlePreviewVoice = () => {
    speak('Hello, this is your SignBridge voice.', {
      rate: settings.speechRate,
      pitch: settings.speechPitch,
      lang: settings.speechLang,
      voiceURI: settings.voiceURI,
    })
  }

  const handleReset = () => {
    resetSettings()
    toast.success('Settings reset to defaults.')
  }

  const handleLogout = async () => {
    try {
      await logout()
      toast.success('Logged out.')
    } catch (error) {
      toast.error(error.message)
    }
  }

  const handleProfileSave = async (event) => {
    event.preventDefault()
    setProfileSaving(true)
    try {
      await updateProfile({
        fullName: profileName,
        email: profileEmail,
        phone: profilePhone,
      })
      toast.success('Profile updated.')
    } catch (error) {
      toast.error(error?.message || 'Unable to update profile.')
    } finally {
      setProfileSaving(false)
    }
  }

  const handlePasswordChange = async (event) => {
    event.preventDefault()
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match.')
      return
    }
    setPasswordSaving(true)
    try {
      await changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      toast.success('Password changed.')
    } catch (error) {
      toast.error(error?.message || 'Unable to change password.')
    } finally {
      setPasswordSaving(false)
    }
  }

  return (
    <div className="relative bg-background">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-64 -z-10 sb-grid-bg opacity-50"
      />
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-6"
        >
          <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand-deep">
            <Sliders className="h-3 w-3" /> Configuration
          </p>
          <h1 className="font-head text-2xl font-bold tracking-tight sm:text-3xl">
            Settings
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tune speech, detection sensitivity, and accessibility to your liking.
            All settings are saved to your signed-in account.
          </p>
        </motion.div>

        <div className="space-y-5">
          {/* Speech settings */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h2 className="mb-1 flex items-center gap-2 font-head text-base font-semibold">
              <Volume2 className="h-5 w-5 text-brand" />
              Speech & Voice
            </h2>
            <p className="mb-5 text-xs text-muted-foreground">
              Controls how spoken translations sound.
            </p>

            <div className="space-y-5">
              <div className="grid gap-2">
                <label htmlFor="lang" className="text-sm font-semibold">
                  Spoken language
                </label>
                <select
                  id="lang"
                  value={settings.speechLang}
                  onChange={(e) => updateSettings({ speechLang: e.target.value })}
                  className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                >
                  {SPEECH_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-2">
                <label htmlFor="voice" className="text-sm font-semibold">
                  Voice
                </label>
                <select
                  id="voice"
                  value={settings.voiceURI ?? ''}
                  onChange={(e) => updateSettings({ voiceURI: e.target.value || null })}
                  className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                >
                  <option value="">Browser default</option>
                  {voices
                    .filter((v) =>
                      v.lang.startsWith(settings.speechLang.split('-')[0]),
                    )
                    .map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  {voices.length === 0 && (
                    <option disabled>Loading voices…</option>
                  )}
                </select>
                <p className="text-xs text-muted-foreground">
                  Voices filter to match your selected language. If empty, your browser
                  hasn't loaded any yet.
                </p>
              </div>

              <div className="grid gap-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold">Speech rate</label>
                  <span className="font-mono text-xs text-muted-foreground">
                    {settings.speechRate.toFixed(1)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2}
                  step={0.1}
                  value={settings.speechRate}
                  onChange={(e) => updateSettings({ speechRate: parseFloat(e.target.value) })}
                  className="w-full accent-brand"
                />
              </div>

              <div className="grid gap-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold">Speech pitch</label>
                  <span className="font-mono text-xs text-muted-foreground">
                    {settings.speechPitch.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.1}
                  value={settings.speechPitch}
                  onChange={(e) => updateSettings({ speechPitch: parseFloat(e.target.value) })}
                  className="w-full accent-brand"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <label htmlFor="autoSpeak" className="text-sm font-semibold">
                    Auto-speak detected signs
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Speak each gesture aloud as soon as it's recognized.
                  </p>
                </div>
                <SwitchToggle
                  checked={settings.autoSpeak}
                  onChange={(v) => updateSettings({ autoSpeak: v })}
                />
              </div>

              <button
                onClick={handlePreviewVoice}
                className="flex h-10 w-full items-center justify-center rounded-full border border-border text-sm font-medium hover:bg-muted"
              >
                <PlayCircle className="mr-2 h-4 w-4" />
                Preview voice
              </button>
            </div>
          </div>

          {/* Detection settings */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h2 className="mb-1 flex items-center gap-2 font-head text-base font-semibold">
              <Gauge className="h-5 w-5 text-teal" />
              Detection
            </h2>
            <p className="mb-5 text-xs text-muted-foreground">
              Controls how the camera detects and stabilizes gestures.
            </p>

            <div className="space-y-5">
              <div className="grid gap-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold">Sensitivity</label>
                  <span className="font-mono text-xs text-muted-foreground">
                    {settings.sensitivity}/10
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={settings.sensitivity}
                  onChange={(e) =>
                    updateSettings({ sensitivity: parseInt(e.target.value) })
                  }
                  className="w-full accent-brand"
                />
                <p className="text-xs text-muted-foreground">
                  Higher = snappier but more flicker. Lower = more stable but slower.
                </p>
              </div>

              <div className="h-px bg-border" />

              <div className="flex items-center justify-between">
                <div>
                  <label className="flex items-center gap-2 text-sm font-semibold">
                    <CameraIcon className="h-4 w-4" /> Show hand skeleton
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Draw the 21 landmark dots and connections on the video.
                  </p>
                </div>
                <SwitchToggle
                  checked={settings.showSkeleton}
                  onChange={(v) => updateSettings({ showSkeleton: v })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-semibold">Mirror camera</label>
                  <p className="text-xs text-muted-foreground">
                    Flip the video horizontally so it feels like a mirror.
                  </p>
                </div>
                <SwitchToggle
                  checked={settings.mirrorCamera}
                  onChange={(v) => updateSettings({ mirrorCamera: v })}
                />
              </div>
            </div>
          </div>

          {/* Accessibility */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h2 className="mb-1 flex items-center gap-2 font-head text-base font-semibold">
              <Eye className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              Accessibility
            </h2>
            <p className="mb-5 text-xs text-muted-foreground">
              Visual adjustments to make SignBridge easier to read.
            </p>

            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-semibold">High contrast mode</label>
                <p className="text-xs text-muted-foreground">
                  Boosts text contrast and disables subtle gradients.
                </p>
              </div>
              <SwitchToggle
                checked={settings.highContrast}
                onChange={(v) => updateSettings({ highContrast: v })}
              />
            </div>
          </div>

          {/* Account */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h2 className="mb-1 font-head text-base font-semibold">Account</h2>
            <p className="mb-5 text-xs text-muted-foreground">
              Manage your local SignBridge profile.
            </p>

            {profile ? (
              <div className="space-y-5">
                <div className="flex items-center gap-3 rounded-lg bg-muted/40 p-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-deep font-semibold text-white">
                    {profile.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div>
                    <p className="text-sm font-medium">{profile.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {profile.email || 'No email on file'}
                    </p>
                  </div>
                </div>

                <form onSubmit={handleProfileSave} className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-xs font-semibold">
                      Full name
                      <input
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        className="mt-1 h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
                        required
                      />
                    </label>
                    <label className="text-xs font-semibold">
                      Email
                      <input
                        type="email"
                        value={profileEmail}
                        onChange={(e) => setProfileEmail(e.target.value)}
                        className="mt-1 h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
                        required
                      />
                    </label>
                  </div>
                  <label className="block text-xs font-semibold">
                    Indian phone number
                    <input
                      type="tel"
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      className="mt-1 h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
                      required
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="flex h-9 items-center rounded-full bg-gradient-to-r from-brand to-brand-deep px-4 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    <Save className="mr-2 h-4 w-4" />
                    {profileSaving ? 'Saving…' : 'Save profile'}
                  </button>
                </form>

                <form onSubmit={handlePasswordChange} className="space-y-3 border-t border-border pt-5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <KeyRound className="h-4 w-4 text-brand" /> Change password
                  </h3>
                  {[
                    {
                      label: 'Current password',
                      value: currentPassword,
                      setValue: setCurrentPassword,
                      show: showCurrentPassword,
                      setShow: setShowCurrentPassword,
                    },
                    {
                      label: 'New password',
                      value: newPassword,
                      setValue: setNewPassword,
                      show: showNewPassword,
                      setShow: setShowNewPassword,
                    },
                    {
                      label: 'Confirm new password',
                      value: confirmPassword,
                      setValue: setConfirmPassword,
                      show: showConfirmPassword,
                      setShow: setShowConfirmPassword,
                    },
                  ].map((field) => (
                    <label key={field.label} className="block text-xs font-semibold">
                      {field.label}
                      <div className="relative mt-1">
                        <input
                          type={field.show ? 'text' : 'password'}
                          value={field.value}
                          onChange={(e) => field.setValue(e.target.value)}
                          className="h-9 w-full rounded-md border border-border bg-background px-3 pr-10 text-sm"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => field.setShow((visible) => !visible)}
                          aria-label={field.show ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                        >
                          {field.show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </label>
                  ))}
                  <button
                    type="submit"
                    disabled={passwordSaving}
                    className="flex h-9 items-center rounded-full border border-border px-4 text-sm font-medium disabled:opacity-60 hover:bg-muted"
                  >
                    {passwordSaving ? 'Changing…' : 'Change password'}
                  </button>
                </form>

                <button
                  onClick={handleLogout}
                  className="flex h-10 w-full items-center justify-center rounded-full border border-border text-sm font-medium text-red-600 hover:bg-red-500/10"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Log out
                </button>
              </div>
            ) : (
              <div className="rounded-lg bg-muted/40 p-4 text-center">
                <p className="text-sm text-muted-foreground">
                  You're not signed in. Sign in to sync your phrases and history.
                </p>
                <button
                  onClick={() => setView('auth')}
                  className="mt-3 flex h-10 items-center justify-center rounded-full bg-gradient-to-r from-brand to-brand-deep px-6 text-sm font-semibold text-white shadow-md shadow-brand/30 hover:shadow-lg hover:shadow-brand/40 mx-auto"
                >
                  Sign in
                </button>
              </div>
            )}
          </div>

          {/* Reset */}
          <div className="flex justify-end">
            <button
              onClick={handleReset}
              className="flex h-10 items-center rounded-full border border-border px-4 text-sm font-medium text-red-600 hover:bg-red-500/10"
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset all settings
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// Reusable switch toggle component
function SwitchToggle({ checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
        checked ? 'bg-brand' : 'bg-muted'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  )
}
