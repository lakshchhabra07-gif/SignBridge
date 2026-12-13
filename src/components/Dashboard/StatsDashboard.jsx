import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Activity,
  AlertCircle,
  Clock,
  Trophy,
  Calendar,
  Sparkles,
  LogIn,
  Zap,
  Target,
  RefreshCw,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { useSignBridge } from '../../store/useSignBridge'
import { GESTURES } from '../../lib/gestures'
import { formatDate, formatDuration } from '../../lib/storage'

const PIE_COLORS = [
  '#ff6a3d',
  '#2dd4bf',
  '#a855f7',
  '#facc15',
  '#38bdf8',
  '#f43f5e',
  '#10b981',
  '#f97316',
]

export function StatsDashboard() {
  const stats = useSignBridge((s) => s.stats)
  const profile = useSignBridge((s) => s.profile)
  const setView = useSignBridge((s) => s.setView)
  const setTranslatorMode = useSignBridge((s) => s.setTranslatorMode)
  const setHistorySourceFilter = useSignBridge((s) => s.setHistorySourceFilter)
  const refreshDashboardStats = useSignBridge((s) => s.refreshDashboardStats)
  const analyticsStatus = useSignBridge((s) => s.analyticsStatus)
  const analyticsError = useSignBridge((s) => s.analyticsError)
  const learningProgress = useSignBridge((s) => s.learningProgress)
  const [activityRange, setActivityRange] = useState(7)
  const [hoveredSource, setHoveredSource] = useState(null)

  const gestureData = useMemo(() => {
    return GESTURES.map((g) => ({
      name: g.label,
      count: Number(stats.topGestures[g.label]) || 0,
    }))
      .filter((d) => d.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)
  }, [stats.topGestures])

  const sourceData = useMemo(() => {
    const labels = [
      ['sign', 'Sign', PIE_COLORS[0]],
      ['text', 'Text', PIE_COLORS[1]],
      ['voice', 'Voice', PIE_COLORS[2]],
      ['conversation', 'Conversation', PIE_COLORS[3]],
    ]
    return labels
      .map(([source, name, color]) => ({
        name,
        source,
        value: Number(stats.sourceCounts?.[source]) || 0,
        color,
      }))
      .filter((item) => item.value > 0)
  }, [stats.sourceCounts])
  const centerSource = hoveredSource || sourceData[0]

  const dailyData = useMemo(() => {
    const today = new Date()
    const activityByDay = new Map(
      (stats.activityByDay || []).map((item) => [item.day, Number(item.count) || 0]),
    )
    const days = []
    for (let i = activityRange - 1; i >= 0; i--) {
      const d = new Date(today)
      d.setDate(today.getDate() - i)
      d.setHours(0, 0, 0, 0)
      const month = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      const dayKey = `${d.getFullYear()}-${month}-${day}`
      days.push({
        name: d.toLocaleDateString([], { weekday: 'short', day: 'numeric' }),
        count: activityByDay.get(dayKey) || 0,
        date: d.getTime(),
      })
    }
    return days
  }, [activityRange, stats.activityByDay])

  const avgPerSession =
    stats.sessionsCount > 0
      ? Math.round((stats.totalDetected / stats.sessionsCount) * 10) / 10
      : 0

  const topGesture = Object.entries(stats.topGestures)
    .sort((a, b) => Number(b[1]) - Number(a[1]))
    .find(([, count]) => Number(count) > 0)
  const topGestureEmoji = topGesture
    ? GESTURES.find((g) => g.label === topGesture[0])?.emoji || '—'
    : '—'
  const analyticsReady = analyticsStatus === 'ready'
  const metricValue = (value) => {
    if (analyticsStatus === 'error') return '—'
    if (!analyticsReady) return '…'
    return value
  }
  const openHistoryForSource = (source) => {
    if (!['sign', 'text', 'voice', 'conversation'].includes(source)) return
    setHistorySourceFilter(source)
    setTranslatorMode('history')
    setView('translator')
  }

  return (
    <div className="relative bg-background">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-64 -z-10 sb-grid-bg opacity-50"
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-6 flex flex-wrap items-end justify-between gap-3"
        >
          <div>
            <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand-deep">
              <Activity className="h-3 w-3" /> Analytics
            </p>
            <h1 className="font-head text-2xl font-bold tracking-tight sm:text-3xl">
              Dashboard
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Your translation activity and usage trends at a glance.
            </p>
          </div>

          {profile ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-2 shadow-sm"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-deep text-sm font-semibold text-white shadow-md shadow-brand/30">
                {profile.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="text-xs">
                <p className="font-semibold">{profile.name}</p>
                <p className="text-muted-foreground">
                  Since {formatDate(profile.createdAt).split(',')[0]}
                </p>
              </div>
            </motion.div>
          ) : (
            <button
              onClick={() => setView('auth')}
              className="flex h-9 items-center rounded-full border border-border px-4 text-sm font-medium hover:bg-muted"
            >
              <LogIn className="mr-2 h-4 w-4" /> Sign in for full history
            </button>
          )}
        </motion.div>

        {analyticsStatus === 'error' && (
          <div
            role="alert"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-sm"
          >
            <span className="inline-flex items-center gap-2 text-red-700 dark:text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {analyticsError || 'Dashboard data could not be loaded.'}
            </span>
            <button
              type="button"
              onClick={refreshDashboardStats}
              className="inline-flex h-9 items-center rounded-full border border-border px-3 text-xs font-semibold hover:bg-muted"
            >
              <RefreshCw className="mr-2 h-3.5 w-3.5" /> Retry
            </button>
          </div>
        )}

        {/* Stat cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={Zap}
            label="Total translations"
            value={metricValue(stats.totalDetected.toLocaleString())}
            hint="From your account history"
            gradient="from-orange-500/20 to-red-500/5"
            iconColor="text-orange-600 dark:text-orange-400"
            delay={0}
          />
          <StatCard
            icon={Clock}
            label="Sessions"
            value={metricValue(stats.sessionsCount.toLocaleString())}
            hint={analyticsReady ? `${formatDuration(stats.totalTimeMs)} total` : 'Recorded sessions'}
            gradient="from-teal-500/20 to-cyan-500/5"
            iconColor="text-teal-600 dark:text-teal-400"
            delay={0.1}
          />
          <StatCard
            icon={Target}
            label="Avg per session"
            value={metricValue(avgPerSession.toLocaleString())}
            hint="translations / session"
            gradient="from-purple-500/20 to-pink-500/5"
            iconColor="text-purple-600 dark:text-purple-400"
            delay={0.2}
          />
          <StatCard
            icon={Trophy}
            label="Top gesture"
            value={analyticsReady && topGesture ? `${topGestureEmoji} ${topGesture[0]}` : metricValue('—')}
            hint={
              analyticsReady && topGesture
                ? `${topGesture[1]} times used`
                : 'Start signing to see this'
            }
            gradient="from-amber-500/20 to-orange-500/5"
            iconColor="text-amber-600 dark:text-amber-400"
            delay={0.3}
          />
        </div>

        {/* Charts */}
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            <div className="rounded-2xl border border-border bg-card p-5 shadow-md shadow-black/5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-2 font-head text-sm font-semibold">
                    <Calendar className="h-4 w-4 text-brand" />
                    Translation activity
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Daily totals from your account records
                  </p>
                </div>
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  Range
                  <select
                    aria-label="Activity date range"
                    value={activityRange}
                    onChange={(event) => setActivityRange(Number(event.target.value))}
                    className="h-8 rounded-lg border border-border bg-background px-2 text-foreground"
                  >
                    <option value={7}>7 days</option>
                    <option value={30}>30 days</option>
                  </select>
                </label>
              </div>

              {analyticsReady && dailyData.some((d) => d.count > 0) ? (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={dailyData}>
                    <defs>
                      <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="rgb(var(--brand))" stopOpacity={1} />
                        <stop offset="100%" stopColor="rgb(var(--brand))" stopOpacity={0.6} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border))" vertical={false} />
                    <XAxis
                      dataKey="name"
                      stroke="rgb(var(--muted-foreground))"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="rgb(var(--muted-foreground))"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      formatter={(value) => [value, 'Translations']}
                      cursor={{ fill: 'rgb(var(--muted))' }}
                      contentStyle={{
                        background: 'rgb(var(--card))',
                        color: 'rgb(var(--foreground))',
                        border: '1px solid rgb(var(--border))',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" fill="url(#barGradient)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChart
                  message={analyticsReady
                    ? `No activity in the last ${activityRange} days.`
                    : analyticsStatus === 'error'
                      ? 'Activity data is unavailable. Try refreshing the dashboard.'
                      : 'Loading account activity…'}
                />
              )}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
          >
            <div className="rounded-2xl border border-border bg-card p-5 shadow-md shadow-black/5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-head text-sm font-semibold">
                  <Sparkles className="h-4 w-4 text-teal" />
                  Translation sources
                </h3>
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
                  {analyticsReady
                    ? sourceData.reduce((total, item) => total + item.value, 0).toLocaleString()
                    : '—'} entries
                </span>
              </div>

              {analyticsReady && sourceData.length > 0 ? (
                <>
                  <div className="flex h-7 items-center justify-center">
                    {hoveredSource && (
                      <div
                        role="tooltip"
                        className="rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-foreground shadow-sm"
                      >
                        {hoveredSource.name} · {hoveredSource.value} translations
                      </div>
                    )}
                  </div>
                  <div className="relative">
                    <ResponsiveContainer width="100%" height={220}>
                      <PieChart>
                        <Pie
                          data={sourceData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={90}
                          paddingAngle={2}
                          onMouseEnter={(_, index) => setHoveredSource(sourceData[index] || null)}
                          onMouseLeave={() => setHoveredSource(null)}
                          onClick={(entry) => openHistoryForSource(entry.source)}
                          cursor="pointer"
                        >
                          {sourceData.map((entry) => (
                            <Cell key={entry.source} fill={entry.color} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center"
                    >
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {centerSource.name}
                      </span>
                      <span className="mt-0.5 text-lg font-bold leading-none tabular-nums text-foreground sm:text-xl">
                        {centerSource.value}
                      </span>
                      <span className="mt-1 text-[9px] font-medium text-muted-foreground">
                        translations
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    {sourceData.map((entry) => (
                      <button
                        key={entry.source}
                        type="button"
                        onClick={() => openHistoryForSource(entry.source)}
                        aria-label={`View ${entry.value} ${entry.name} history entries`}
                        className="inline-flex h-8 items-center gap-2 rounded-full border border-border bg-background px-3 text-xs hover:border-brand/50 hover:bg-muted"
                      >
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: entry.color }}
                        />
                        {entry.name} · {entry.value}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <EmptyChart
                  message={analyticsReady
                    ? 'No translation records yet. Start with the camera or type a phrase.'
                    : analyticsStatus === 'error'
                      ? 'Source totals are unavailable. Try refreshing the dashboard.'
                      : 'Loading translation sources…'}
                />
              )}
              {analyticsReady && sourceData.length > 0 && (
                <p className="mt-1 text-center text-xs text-muted-foreground">
                  Select a segment to explore that source in History.
                </p>
              )}
            </div>
          </motion.div>
        </div>

        {/* Top gestures */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.6 }}
        >
          <div className="mt-5 rounded-2xl border border-border bg-card p-5 shadow-md shadow-black/5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-head text-sm font-semibold">
                <Trophy className="h-4 w-4 text-gold" />
                Most-used gestures
              </h3>
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
                {analyticsReady ? `${gestureData.length} signs` : '—'}
              </span>
            </div>

            {analyticsReady && gestureData.length > 0 ? (
              <div className="space-y-2.5">
                {gestureData.map((g, i) => {
                  const max = gestureData[0].count
                  const emoji =
                    GESTURES.find((gt) => gt.label === g.name)?.emoji || '•'
                  return (
                    <motion.div
                      key={g.name}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: i * 0.05 }}
                      className="flex items-center gap-3"
                    >
                      <span className="w-6 text-xs font-mono font-semibold text-muted-foreground">
                        #{i + 1}
                      </span>
                      <span className="text-lg">{emoji}</span>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">{g.name}</span>
                          <span className="text-xs tabular-nums text-muted-foreground">
                            <span className="font-semibold text-foreground">{g.count}×</span>{' '}
                            used
                          </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                          <motion.div
                            className="h-full rounded-full bg-gradient-to-r from-brand to-gold"
                            initial={{ width: 0 }}
                            animate={{ width: `${(g.count / max) * 100}%` }}
                            transition={{ duration: 0.6, delay: 0.2 + i * 0.05 }}
                          />
                        </div>
                      </div>
                    </motion.div>
                  )
                })}
              </div>
            ) : (
              <EmptyChart
                message={analyticsReady
                  ? 'No recognized gesture records yet.'
                  : analyticsStatus === 'error'
                    ? 'Gesture usage is unavailable. Try refreshing the dashboard.'
                    : 'Loading gesture usage…'}
              />
            )}
          </div>
        </motion.div>

        {learningProgress.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-5 rounded-2xl border border-border bg-card p-5 shadow-md shadow-black/5"
          >
            <h3 className="mb-4 flex items-center gap-2 font-head text-sm font-semibold">
              <Target className="h-4 w-4 text-purple-500" />
              Learning progress
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {learningProgress.slice(0, 6).map((item) => (
                <div key={item.gesture_name} className="rounded-xl bg-muted/40 p-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{item.gesture_name}</span>
                    <span className="text-xs text-muted-foreground">{item.mastery_level}%</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand to-teal"
                      style={{ width: `${item.mastery_level}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {item.correct_count} correct of {item.practice_count} practice attempts
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Last active */}
        {stats.lastActive && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.7 }}
            className="mt-6 flex items-center justify-center gap-1.5 text-xs text-muted-foreground"
          >
            <Clock className="h-3 w-3" />
            Last active: {formatDate(stats.lastActive)}
          </motion.p>
        )}
      </div>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, hint, gradient, iconColor, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
    >
      <div className="group sb-hover-lift relative overflow-hidden rounded-2xl border border-border bg-card shadow-md shadow-black/5 transition-all hover:shadow-lg hover:shadow-black/10">
        <div className="relative p-5">
          <div
            aria-hidden
            className={`pointer-events-none absolute -right-4 -top-4 h-20 w-20 rounded-full bg-gradient-to-br ${gradient} opacity-60 blur-xl transition-opacity group-hover:opacity-100`}
          />
          <div className="relative">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${gradient} ring-1 ring-inset ring-border/60`}
            >
              <Icon className={`h-5 w-5 ${iconColor}`} />
            </div>
            <p className="mt-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {label}
            </p>
            <p className="mt-1 font-head text-2xl font-bold leading-tight">{value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

function EmptyChart({ message }) {
  return (
    <div className="flex h-[240px] flex-col items-center justify-center gap-2 text-center">
      <Activity className="h-8 w-8 text-muted-foreground/40" />
      <p className="max-w-[260px] text-xs text-muted-foreground">{message}</p>
    </div>
  )
}
