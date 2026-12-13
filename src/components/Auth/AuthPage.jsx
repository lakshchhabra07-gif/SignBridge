import { useState } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'react-hot-toast'
import {
  Hand,
  ArrowLeft,
  Mail,
  Lock,
  User,
  Phone,
  Shield,
  Sparkles,
  Zap,
  Eye,
  EyeOff,
} from 'lucide-react'
import { useSignBridge } from '../../store/useSignBridge'
import {
  AUTH_VALIDATION_MESSAGES,
  getPasswordErrors,
  isValidEmail,
  normalizeEmail,
  validateSignupPayload,
} from '../../../shared/authValidation.js'

export function AuthPage() {
  const setView = useSignBridge((s) => s.setView)
  const login = useSignBridge((s) => s.login)
  const signup = useSignBridge((s) => s.signup)
  const requestPasswordReset = useSignBridge((s) => s.requestPasswordReset)
  const resetPassword = useSignBridge((s) => s.resetPassword)
  const initialTab = useSignBridge((s) => s.authTab)
  const setAuthTab = useSignBridge((s) => s.setAuthTab)
  const postAuthView = useSignBridge((s) => s.postAuthView)

  const resetTokenFromUrl = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('resetToken')
    : null
  const [authMode, setAuthMode] = useState(resetTokenFromUrl ? 'reset' : initialTab)
  const [resetToken] = useState(resetTokenFromUrl || '')
  const [loginId, setLoginId] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [showLoginPassword, setShowLoginPassword] = useState(false)
  const [signupName, setSignupName] = useState('')
  const [signupEmail, setSignupEmail] = useState('')
  const [signupPhone, setSignupPhone] = useState('')
  const [signupPassword, setSignupPassword] = useState('')
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('')
  const [showSignupPassword, setShowSignupPassword] = useState(false)
  const [showSignupConfirmPassword, setShowSignupConfirmPassword] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [resetPasswordValue, setResetPasswordValue] = useState('')
  const [resetConfirmPassword, setResetConfirmPassword] = useState('')
  const [showResetPassword, setShowResetPassword] = useState(false)
  const [showResetConfirmPassword, setShowResetConfirmPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  const fieldError = (field) => fieldErrors[field]?.[0]
  const clearFieldError = (field) => {
    setFieldErrors((current) => {
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const switchAuthMode = (mode) => {
    setAuthMode(mode)
    setFormError('')
    setFieldErrors({})
    if (mode === 'login' || mode === 'signup') setAuthTab(mode)
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setFormError('')
    setFieldErrors({})
    if (!loginId.trim() || !loginPassword) {
      const message = 'Please fill in both fields.'
      setFormError(message)
      toast.error(message)
      return
    }
    setSubmitting(true)
    try {
      await login(loginId.trim(), loginPassword)
      toast.success('Welcome back!')
      setView(postAuthView || 'dashboard')
    } catch (error) {
      const message = error?.message || 'Login failed. Please try again.'
      setFormError(message)
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleSignup = async (e) => {
    e.preventDefault()
    setFormError('')
    setFieldErrors({})
    const { fieldErrors: validationErrors, normalized } = validateSignupPayload({
      fullName: signupName,
      email: signupEmail,
      phone: signupPhone,
      password: signupPassword,
      confirmPassword: signupConfirmPassword,
    })
    if (Object.keys(validationErrors).length) {
      const message = AUTH_VALIDATION_MESSAGES.formInvalid
      setFieldErrors(validationErrors)
      setFormError(message)
      toast.error(message)
      return
    }

    setSubmitting(true)
    try {
      await signup({
        ...normalized,
        password: signupPassword,
        confirmPassword: signupConfirmPassword,
      })
      toast.success('Account created! Welcome to SignBridge.')
      setView(postAuthView || 'dashboard')
    } catch (error) {
      const details = error?.details && typeof error.details === 'object'
        ? Object.fromEntries(
          Object.entries(error.details)
            .filter(([, messages]) => Array.isArray(messages) && messages.every((item) => typeof item === 'string')),
        )
        : {}
      const hasFieldErrors = Object.keys(details).length > 0
      const message = hasFieldErrors
        ? AUTH_VALIDATION_MESSAGES.formInvalid
        : error?.message || 'Account creation failed. Please try again.'
      setFieldErrors(details)
      setFormError(message)
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleForgotPassword = async (e) => {
    e.preventDefault()
    setFormError('')
    setFieldErrors({})
    const email = normalizeEmail(forgotEmail)
    if (!isValidEmail(email)) {
      setFieldErrors({ email: [AUTH_VALIDATION_MESSAGES.emailInvalid] })
      setFormError(AUTH_VALIDATION_MESSAGES.formInvalid)
      return
    }
    setSubmitting(true)
    try {
      await requestPasswordReset(email)
      toast.success('If an account exists, a reset link has been sent.')
      switchAuthMode('login')
    } catch (error) {
      const message = error?.message || 'Unable to request a password reset.'
      setFormError(message)
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()
    setFormError('')
    setFieldErrors({})
    const errors = {}
    const passwordErrors = getPasswordErrors(resetPasswordValue)
    if (passwordErrors.length) errors.password = passwordErrors
    if (!resetConfirmPassword) {
      errors.confirmPassword = [AUTH_VALIDATION_MESSAGES.confirmPasswordRequired]
    } else if (resetPasswordValue !== resetConfirmPassword) {
      errors.confirmPassword = [AUTH_VALIDATION_MESSAGES.passwordMismatch]
    }
    if (Object.keys(errors).length) {
      setFieldErrors(errors)
      setFormError(AUTH_VALIDATION_MESSAGES.formInvalid)
      return
    }
    setSubmitting(true)
    try {
      await resetPassword(resetToken, resetPasswordValue, resetConfirmPassword)
      toast.success('Password reset successful. You can now log in.')
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href)
        url.searchParams.delete('resetToken')
        window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`)
      }
      switchAuthMode('login')
    } catch (error) {
      const message = error?.message || 'Unable to reset your password.'
      setFormError(message)
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden bg-muted/30 px-4 py-12">
      {/* Background accents */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 -left-32 -z-10 h-96 w-96 rounded-full bg-gradient-to-br from-brand/15 to-gold/10 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-40 -right-32 -z-10 h-96 w-96 rounded-full bg-gradient-to-br from-teal/15 to-brand/10 blur-3xl"
      />
      <div aria-hidden className="sb-grid-bg absolute inset-0 -z-10 opacity-50" />

      <div className="w-full max-w-md">
        <button
          onClick={() => setView('home')}
          className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to site
        </button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-2xl shadow-black/10">
            {/* Brand header */}
            <div className="relative overflow-hidden bg-gradient-to-br from-brand-soft/40 via-card to-teal-soft/30 px-7 pt-7 pb-5">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-[0.04]"
                style={{
                  backgroundImage: 'radial-gradient(circle, currentColor 1px, transparent 1px)',
                  backgroundSize: '16px 16px',
                }}
              />
              <div className="relative">
                <div className="mb-3 flex items-center gap-2.5 font-head text-lg font-bold">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand-deep text-white shadow-md shadow-brand/30">
                    <Hand className="h-5 w-5" />
                  </span>
                  SignBridge
                </div>
                <p className="text-xs text-muted-foreground">
                  Sign in to sync your phrases, history, and stats across sessions.
                </p>
              </div>
            </div>

            <div className="p-7 pt-5">
              {/* Tabs */}
              <div className="grid w-full grid-cols-2 rounded-full bg-muted p-1">
                <button
                  onClick={() => switchAuthMode('login')}
                  className={`rounded-full py-1.5 text-sm font-medium transition-all ${
                    authMode === 'login'
                      ? 'bg-gradient-to-r from-brand to-brand-deep text-white shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Log in
                </button>
                <button
                  onClick={() => switchAuthMode('signup')}
                  className={`rounded-full py-1.5 text-sm font-medium transition-all ${
                    authMode === 'signup'
                      ? 'bg-gradient-to-r from-brand to-brand-deep text-white shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Sign up
                </button>
              </div>

              {formError && (
                <p role="alert" className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-700">
                  {formError}
                </p>
              )}

              {authMode === 'login' ? (
                <div className="mt-6">
                  <motion.h1
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="font-head text-2xl font-bold"
                  >
                    Welcome back
                  </motion.h1>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Log in to see your saved phrases and translation history.
                  </p>

                  <form onSubmit={handleLogin} className="mt-6 space-y-4">
                    <div className="space-y-1.5">
                      <label htmlFor="loginId" className="text-sm font-semibold">
                        Email or phone number
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                          id="loginId"
                          type="text"
                          placeholder="you@example.com or 98765 43210"
                          value={loginId}
                          onChange={(e) => setLoginId(e.target.value)}
                          className="h-11 w-full rounded-md border border-border bg-background pl-9 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="loginPassword" className="text-sm font-semibold">
                        Password
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                          id="loginPassword"
                          type={showLoginPassword ? 'text' : 'password'}
                          placeholder="••••••••"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          className="h-11 w-full rounded-md border border-border bg-background pl-9 pr-10 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPassword((visible) => !visible)}
                          aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="text-right">
                      <button
                        type="button"
                        onClick={() => switchAuthMode('forgot')}
                        className="text-xs font-semibold text-brand-deep hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="h-11 w-full rounded-full bg-gradient-to-r from-brand to-brand-deep text-sm font-semibold text-white shadow-md shadow-brand/30 hover:shadow-lg hover:shadow-brand/40 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submitting ? 'Signing in…' : 'Log In'}
                    </button>

                    <p className="text-center text-xs text-muted-foreground">
                      Don't have an account?{' '}
                      <button
                        type="button"
                        onClick={() => switchAuthMode('signup')}
                        className="font-semibold text-brand-deep hover:underline"
                      >
                        Sign up
                      </button>
                    </p>
                  </form>
                </div>
              ) : authMode === 'signup' ? (
                <div className="mt-6">
                  <motion.h1
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="font-head text-2xl font-bold"
                  >
                    Create your account
                  </motion.h1>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Free to join — start translating in your browser right away.
                  </p>

                  <form onSubmit={handleSignup} className="mt-6 space-y-4" noValidate>
                    <div className="space-y-1.5">
                      <label htmlFor="signupName" className="text-sm font-semibold">
                        Full name
                      </label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                          id="signupName"
                          type="text"
                          placeholder="Ananya Sharma"
                          value={signupName}
                          onChange={(e) => {
                            setSignupName(e.target.value)
                            clearFieldError('fullName')
                          }}
                          aria-invalid={Boolean(fieldError('fullName'))}
                          aria-describedby={fieldError('fullName') ? 'signupName-error' : undefined}
                          className="h-11 w-full rounded-md border border-border bg-background pl-9 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                          required
                        />
                      </div>
                      {fieldError('fullName') && (
                        <p id="signupName-error" className="text-xs text-red-700 dark:text-red-300">
                          {fieldError('fullName')}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="signupEmail" className="text-sm font-semibold">
                        Email
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                          id="signupEmail"
                          type="email"
                          placeholder="you@example.com"
                          value={signupEmail}
                          maxLength={255}
                          onChange={(e) => {
                            setSignupEmail(e.target.value)
                            clearFieldError('email')
                          }}
                          aria-invalid={Boolean(fieldError('email'))}
                          aria-describedby={fieldError('email') ? 'signupEmail-error' : undefined}
                          className="h-11 w-full rounded-md border border-border bg-background pl-9 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                          required
                        />
                      </div>
                      {fieldError('email') && (
                        <p id="signupEmail-error" className="text-xs text-red-700 dark:text-red-300">
                          {fieldError('email')}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="signupPhone" className="text-sm font-semibold">
                        Phone number
                      </label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                          id="signupPhone"
                          type="tel"
                          placeholder="98765 43210 or +91 98765 43210"
                          value={signupPhone}
                          maxLength={24}
                          onChange={(e) => {
                            setSignupPhone(e.target.value)
                            clearFieldError('phone')
                          }}
                          aria-invalid={Boolean(fieldError('phone'))}
                          aria-describedby={fieldError('phone') ? 'signupPhone-error' : undefined}
                          className="h-11 w-full rounded-md border border-border bg-background pl-9 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                          required
                        />
                      </div>
                      {fieldError('phone') && (
                        <p id="signupPhone-error" className="text-xs text-red-700 dark:text-red-300">
                          {fieldError('phone')}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="signupPassword" className="text-sm font-semibold">
                        Password
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                          id="signupPassword"
                          type={showSignupPassword ? 'text' : 'password'}
                          placeholder="At least 8 characters"
                          value={signupPassword}
                          maxLength={72}
                          onChange={(e) => {
                            setSignupPassword(e.target.value)
                            clearFieldError('password')
                            clearFieldError('confirmPassword')
                          }}
                          aria-invalid={Boolean(fieldError('password'))}
                          aria-describedby={fieldError('password') ? 'signupPassword-error' : 'signupPassword-hint'}
                          className="h-11 w-full rounded-md border border-border bg-background pl-9 pr-10 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowSignupPassword((visible) => !visible)}
                          aria-label={showSignupPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showSignupPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      <p id="signupPassword-hint" className="text-xs text-muted-foreground">
                        At least 8 characters, including uppercase, lowercase, a number, and a special character.
                      </p>
                      {fieldError('password') && (
                        <p id="signupPassword-error" className="text-xs text-red-700 dark:text-red-300">
                          {fieldError('password')}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="signupConfirmPassword" className="text-sm font-semibold">
                        Confirm password
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                          id="signupConfirmPassword"
                          type={showSignupConfirmPassword ? 'text' : 'password'}
                          placeholder="Repeat your password"
                          value={signupConfirmPassword}
                          onChange={(e) => {
                            setSignupConfirmPassword(e.target.value)
                            clearFieldError('confirmPassword')
                          }}
                          aria-invalid={Boolean(fieldError('confirmPassword'))}
                          aria-describedby={fieldError('confirmPassword') ? 'signupConfirmPassword-error' : undefined}
                          className="h-11 w-full rounded-md border border-border bg-background pl-9 pr-10 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowSignupConfirmPassword((visible) => !visible)}
                          aria-label={showSignupConfirmPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showSignupConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      {fieldError('confirmPassword') && (
                        <p id="signupConfirmPassword-error" className="text-xs text-red-700 dark:text-red-300">
                          {fieldError('confirmPassword')}
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="h-11 w-full rounded-full bg-gradient-to-r from-brand to-brand-deep text-sm font-semibold text-white shadow-md shadow-brand/30 hover:shadow-lg hover:shadow-brand/40 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submitting ? 'Creating account…' : 'Create Account'}
                    </button>

                    <p className="text-center text-xs text-muted-foreground">
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => switchAuthMode('login')}
                        className="font-semibold text-brand-deep hover:underline"
                      >
                        Log in
                      </button>
                    </p>
                  </form>
                </div>
              ) : authMode === 'forgot' ? (
                <div className="mt-6">
                  <motion.h1
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="font-head text-2xl font-bold"
                  >
                    Reset your password
                  </motion.h1>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Enter your account email. We’ll send a time-limited reset link if the account exists.
                  </p>
                  <form onSubmit={handleForgotPassword} className="mt-6 space-y-4" noValidate>
                    <div className="space-y-1.5">
                      <label htmlFor="forgotEmail" className="text-sm font-semibold">
                        Email
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                          id="forgotEmail"
                          type="email"
                          placeholder="you@example.com"
                          value={forgotEmail}
                          onChange={(e) => {
                            setForgotEmail(e.target.value)
                            clearFieldError('email')
                          }}
                          aria-invalid={Boolean(fieldError('email'))}
                          aria-describedby={fieldError('email') ? 'forgotEmail-error' : undefined}
                          className="h-11 w-full rounded-md border border-border bg-background pl-9 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                          required
                        />
                      </div>
                      {fieldError('email') && (
                        <p id="forgotEmail-error" className="text-xs text-red-700 dark:text-red-300">
                          {fieldError('email')}
                        </p>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="h-11 w-full rounded-full bg-gradient-to-r from-brand to-brand-deep text-sm font-semibold text-white shadow-md shadow-brand/30 hover:shadow-lg hover:shadow-brand/40 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submitting ? 'Sending…' : 'Send reset link'}
                    </button>
                    <button
                      type="button"
                      onClick={() => switchAuthMode('login')}
                      className="w-full text-center text-xs font-semibold text-brand-deep hover:underline"
                    >
                      Back to log in
                    </button>
                  </form>
                </div>
              ) : (
                <div className="mt-6">
                  <motion.h1
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="font-head text-2xl font-bold"
                  >
                    Choose a new password
                  </motion.h1>
                  <p className="mt-1 text-sm text-muted-foreground">
                    This reset link is valid for 30 minutes and can be used once.
                  </p>
                  <form onSubmit={handleResetPassword} className="mt-6 space-y-4" noValidate>
                    <div className="space-y-1.5">
                      <label htmlFor="resetPassword" className="text-sm font-semibold">
                        New password
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                          id="resetPassword"
                          type={showResetPassword ? 'text' : 'password'}
                          placeholder="At least 8 characters"
                          value={resetPasswordValue}
                          maxLength={72}
                          onChange={(e) => {
                            setResetPasswordValue(e.target.value)
                            clearFieldError('password')
                            clearFieldError('confirmPassword')
                          }}
                          aria-invalid={Boolean(fieldError('password'))}
                          aria-describedby={fieldError('password') ? 'resetPassword-error' : undefined}
                          className="h-11 w-full rounded-md border border-border bg-background pl-9 pr-10 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowResetPassword((visible) => !visible)}
                          aria-label={showResetPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showResetPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      {fieldError('password') && (
                        <p id="resetPassword-error" className="text-xs text-red-700 dark:text-red-300">
                          {fieldError('password')}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="resetConfirmPassword" className="text-sm font-semibold">
                        Confirm new password
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                          id="resetConfirmPassword"
                          type={showResetConfirmPassword ? 'text' : 'password'}
                          placeholder="Repeat your new password"
                          value={resetConfirmPassword}
                          maxLength={72}
                          onChange={(e) => {
                            setResetConfirmPassword(e.target.value)
                            clearFieldError('confirmPassword')
                          }}
                          aria-invalid={Boolean(fieldError('confirmPassword'))}
                          aria-describedby={fieldError('confirmPassword') ? 'resetConfirmPassword-error' : undefined}
                          className="h-11 w-full rounded-md border border-border bg-background pl-9 pr-10 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowResetConfirmPassword((visible) => !visible)}
                          aria-label={showResetConfirmPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showResetConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      {fieldError('confirmPassword') && (
                        <p id="resetConfirmPassword-error" className="text-xs text-red-700 dark:text-red-300">
                          {fieldError('confirmPassword')}
                        </p>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={submitting || !resetToken}
                      className="h-11 w-full rounded-full bg-gradient-to-r from-brand to-brand-deep text-sm font-semibold text-white shadow-md shadow-brand/30 hover:shadow-lg hover:shadow-brand/40 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submitting ? 'Resetting…' : 'Reset password'}
                    </button>
                  </form>
                </div>
              )}

              {/* Trust badges */}
              <div className="mt-6 grid grid-cols-3 gap-2 border-t border-border pt-5 text-center">
                <div className="flex flex-col items-center gap-1 text-[10px] text-muted-foreground">
                  <Shield className="h-4 w-4 text-teal" />
                  Private
                </div>
                <div className="flex flex-col items-center gap-1 text-[10px] text-muted-foreground">
                  <Zap className="h-4 w-4 text-gold" />
                  Instant
                </div>
                <div className="flex flex-col items-center gap-1 text-[10px] text-muted-foreground">
                  <Sparkles className="h-4 w-4 text-brand" />
                  Free
                </div>
              </div>

              <p className="mt-4 rounded-lg bg-muted/60 px-3 py-2 text-center text-[11px] text-muted-foreground">
                Secure session — passwords are never stored in LocalStorage.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
