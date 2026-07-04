'use client'

import { useEffect, useState, useRef, useCallback, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'
import { useUser, UserButton, SignOutButton } from '@clerk/nextjs'

// ─── Helpers ────────────────────────────────────────────────────────────────
function timeAgo(dateStr) {
  if (!dateStr) return ''
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  const hrs = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  if (mins < 2) return 'just now'
  if (mins < 60) return `${mins}m ago`
  if (hrs < 24) return `${hrs}h ago`
  if (days < 7) return `${days}d ago`
  return new Date(dateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function fmtDate(dateStr) {
  if (!dateStr) return '–'
  return new Date(dateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function getMotivationalQuote() {
  const quotes = [
    'Every expert was once a beginner. Keep practicing.',
    'Your next opportunity is just one interview away.',
    'Preparation is the key that unlocks every door.',
    'Success is where preparation meets opportunity.',
    'The best time to improve your skills is now.',
  ]
  return quotes[new Date().getDay() % quotes.length]
}

// ─── Animated Counter ────────────────────────────────────────────────────────
function AnimatedCounter({ target, suffix = '', duration = 1200 }) {
  const [count, setCount] = useState(0)
  const started = useRef(false)

  useEffect(() => {
    if (started.current || target === 0 || target == null) { setCount(target || 0); return }
    started.current = true
    const steps = 40
    const increment = target / steps
    let current = 0
    const timer = setInterval(() => {
      current += increment
      if (current >= target) { setCount(target); clearInterval(timer) }
      else setCount(Math.floor(current))
    }, duration / steps)
    return () => clearInterval(timer)
  }, [target, duration])

  if (target == null) return <span>–</span>
  return <span>{count}{suffix}</span>
}

// ─── Score Ring ──────────────────────────────────────────────────────────────
function ScoreRing({ score, size = 88, label = 'Best Score', animate = true }) {
  const [animatedScore, setAnimatedScore] = useState(0)
  const radius = (size - 12) / 2
  const circumference = 2 * Math.PI * radius
  const dash = (animatedScore / 100) * circumference
  // Monochrome: white in dark mode, black in light mode — use CSS var
  const strokeColor = 'currentColor'

  useEffect(() => {
    if (!animate) { setAnimatedScore(score); return }
    let current = 0
    const target = score
    const timer = setInterval(() => {
      current += 2
      if (current >= target) { setAnimatedScore(target); clearInterval(timer) }
      else setAnimatedScore(current)
    }, 16)
    return () => clearInterval(timer)
  }, [score, animate])

  return (
    <div className="flex flex-col items-center gap-2">
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" strokeWidth="9" className="text-outline-variant" />
        <circle
          cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke="currentColor" strokeWidth="9" strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className="text-primary"
          style={{ transition: 'stroke-dasharray 0.05s' }}
        />
        <text x="50%" y="50%" dominantBaseline="middle" textAnchor="middle" fontSize={size > 80 ? "15" : "12"} fontWeight="bold" fill="currentColor" className="text-primary">
          {Math.round(animatedScore)}%
        </text>
      </svg>
      <p className="text-[11px] uppercase tracking-wider text-on-surface-variant font-medium">{label}</p>
    </div>
  )
}

// ─── Stat Card ───────────────────────────────────────────────────────────────
function StatCard({ icon, label, value, sub, trend }) {
  return (
    <div className="relative rounded-2xl border border-outline-variant bg-surface-container-lowest p-5 flex items-center gap-4 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden group cursor-default">
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/[0.03] to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 pointer-events-none" />
      <div className="w-[52px] h-[52px] rounded-xl flex items-center justify-center flex-shrink-0 bg-surface-container-high text-on-surface-variant border border-outline-variant">
        <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] uppercase tracking-widest text-on-surface-variant font-semibold truncate">{label}</p>
        <p className="text-2xl font-black text-primary leading-tight mt-0.5">{value}</p>
        {sub && (
          <div className="flex items-center gap-1 mt-0.5">
            {trend != null && (
              <span className="material-symbols-outlined text-[12px] text-on-surface-variant">
                {trend > 0 ? 'trending_up' : 'trending_down'}
              </span>
            )}
            <p className="text-[11px] text-on-surface-variant truncate">{sub}</p>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Mini Sparkline Chart ────────────────────────────────────────────────────
function Sparkline({ sessions }) {
  const scored = useMemo(() =>
    [...sessions].filter(s => s.score != null).sort((a, b) => new Date(a.created_at) - new Date(b.created_at)).slice(-10)
  , [sessions])

  if (scored.length < 2) return (
    <div className="h-32 flex items-center justify-center text-on-surface-variant/40 text-[13px] flex-col gap-2">
      <span className="material-symbols-outlined text-[32px]">show_chart</span>
      Complete interviews to see your trend
    </div>
  )

  const pts = scored.map((s, i) => ({
    x: (i / (scored.length - 1)) * 92 + 4,
    y: 90 - (Math.min(100, Number(s.score)) / 100) * 80,
    score: Math.round(Number(s.score)),
    date: s.created_at,
  }))

  const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const areaD = `M ${pts[0].x} 95 ${pts.map(p => `L ${p.x} ${p.y}`).join(' ')} L ${pts[pts.length-1].x} 95 Z`

  return (
    <div className="relative">
      <svg viewBox="0 0 100 100" className="w-full h-32" preserveAspectRatio="none">
        <defs>
          <linearGradient id="sparkArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.12" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[25, 50, 75].map(y => (
          <line key={y} x1="0" y1={90 - y * 0.8} x2="100" y2={90 - y * 0.8}
            stroke="currentColor" strokeWidth="0.3" className="text-outline-variant" strokeDasharray="3,3" />
        ))}
        <path d={areaD} fill="url(#sparkArea)" className="text-primary" />
        <path d={pathD} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-primary" />
        {pts.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="3.5" fill="currentColor" stroke="currentColor" strokeWidth="1.5" className="text-surface text-primary" />
            <circle cx={p.x} cy={p.y} r="2" fill="currentColor" className="text-primary" />
          </g>
        ))}
      </svg>
      <div className="flex justify-between text-[10px] text-on-surface-variant/60 px-1 -mt-1">
        <span>{pts[0].score}%</span>
        <span className="font-bold text-on-surface-variant">{pts[pts.length-1].score}%</span>
      </div>
    </div>
  )
}

// ─── Notification Panel ──────────────────────────────────────────────────────
function NotificationPanel({ notifications, onClose, onMarkAllRead, onMarkRead }) {
  const unread = notifications.filter(n => !n.read)
  return (
    <div className="absolute top-full right-0 mt-3 w-[400px] max-w-[calc(100vw-24px)] bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-2xl z-[200] overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
      <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant">
        <div>
          <h3 className="text-[15px] font-bold text-on-surface">Notifications</h3>
          <p className="text-[11px] text-on-surface-variant mt-0.5">
            {unread.length > 0 ? `${unread.length} unread` : 'All caught up!'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {unread.length > 0 && (
            <button onClick={onMarkAllRead} className="text-[12px] text-primary hover:underline font-semibold px-2 py-1 rounded-lg hover:bg-surface-container-high transition-colors">
              Mark all read
            </button>
          )}
          <button onClick={onClose} className="w-8 h-8 rounded-xl hover:bg-surface-container-high flex items-center justify-center text-on-surface-variant transition-colors">
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      </div>
      <div className="max-h-[460px] overflow-y-auto divide-y divide-outline-variant/30">
        {notifications.length === 0 ? (
          <div className="p-10 text-center">
            <span className="material-symbols-outlined text-[48px] text-on-surface-variant/25 mb-3 block">notifications_none</span>
            <p className="text-[14px] font-medium text-on-surface-variant">No notifications yet</p>
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => onMarkRead(n.id)}
              className={`flex gap-3.5 px-5 py-4 hover:bg-surface-container-low transition-colors cursor-pointer ${!n.read ? 'bg-primary/[0.03]' : ''}`}
            >
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 bg-surface-container-high border border-outline-variant">
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant" style={{ fontVariationSettings: "'FILL' 1" }}>{n.icon}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className={`text-[13px] leading-snug ${!n.read ? 'font-semibold text-on-surface' : 'font-medium text-on-surface/80'}`}>{n.title}</p>
                  {!n.read && <span className="w-2 h-2 rounded-full bg-primary flex-shrink-0 mt-1.5" />}
                </div>
                <p className="text-[12px] text-on-surface-variant mt-0.5 leading-relaxed line-clamp-2">{n.body}</p>
                <p className="text-[11px] text-on-surface-variant/50 mt-1.5">{timeAgo(n.time)}</p>
              </div>
            </div>
          ))
        )}
      </div>
      {notifications.length > 0 && (
        <div className="px-5 py-3 border-t border-outline-variant bg-surface-container-low/50">
          <Link href="/activity" onClick={onClose} className="text-[12px] text-primary font-semibold hover:underline flex items-center gap-1">
            View all activity
            <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
          </Link>
        </div>
      )}
    </div>
  )
}

// ─── AI Insight Card ─────────────────────────────────────────────────────────
function AIInsightCard({ interviews, resumes, avgScore, streak }) {
  const insights = useMemo(() => {
    const list = []
    if (avgScore != null && avgScore < 60) {
      list.push({ icon: 'psychology', text: 'Your average score is below 60%. Focus on STAR method answers to boost performance.' })
    }
    if (avgScore != null && avgScore >= 80) {
      list.push({ icon: 'military_tech', text: `Outstanding! ${avgScore}% average score. You're in the top tier of candidates.` })
    }
    if (streak >= 3) {
      list.push({ icon: 'local_fire_department', text: `${streak}-day streak! Consistency is your superpower. Keep it going.` })
    }
    if (resumes.length === 0) {
      list.push({ icon: 'description', text: 'Upload your resume to see your ATS match score for any job listing.' })
    }
    if (interviews.length === 0) {
      list.push({ icon: 'play_circle', text: 'Start your first mock interview today. 10 minutes can change your career trajectory.' })
    }
    if (list.length === 0) {
      list.push({ icon: 'tips_and_updates', text: getMotivationalQuote() })
    }
    return list.slice(0, 2)
  }, [interviews, resumes, avgScore, streak])

  return (
    <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm space-y-3">
      <div className="flex items-center gap-2 mb-1">
        <span className="material-symbols-outlined text-[16px] text-on-surface-variant" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
        <h4 className="text-[12px] uppercase tracking-widest text-on-surface-variant font-semibold">AI Insights</h4>
      </div>
      {insights.map((ins, i) => (
        <div key={i} className="flex gap-3 items-start p-3 rounded-xl bg-surface-container-low border border-outline-variant/60">
          <span className="material-symbols-outlined text-[17px] text-on-surface-variant flex-shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>{ins.icon}</span>
          <p className="text-[12px] text-on-surface leading-relaxed">{ins.text}</p>
        </div>
      ))}
    </div>
  )
}

// ─── Weekly Goal Tracker ─────────────────────────────────────────────────────
function WeeklyGoalTracker({ interviews, resumes }) {
  const WEEKLY_INTERVIEW_GOAL = 3
  const WEEKLY_RESUME_GOAL = 2

  const weekStart = useMemo(() => {
    const d = new Date(); d.setDate(d.getDate() - d.getDay()); d.setHours(0, 0, 0, 0); return d
  }, [])

  const thisWeekInterviews = interviews.filter(i => new Date(i.created_at) >= weekStart).length
  const thisWeekResumes = resumes.filter(r => new Date(r.created_at) >= weekStart).length

  const ivPct = Math.min(100, Math.round((thisWeekInterviews / WEEKLY_INTERVIEW_GOAL) * 100))
  const rsPct = Math.min(100, Math.round((thisWeekResumes / WEEKLY_RESUME_GOAL) * 100))
  const allDone = ivPct >= 100 && rsPct >= 100

  return (
    <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <span className="material-symbols-outlined text-[16px] text-on-surface-variant" style={{ fontVariationSettings: "'FILL' 1" }}>flag</span>
        <h4 className="text-[12px] uppercase tracking-widest text-on-surface-variant font-semibold">Weekly Goals</h4>
      </div>
      <div className="space-y-4">
        <div>
          <div className="flex justify-between text-[12px] mb-2">
            <span className="text-on-surface font-medium flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[14px] text-on-surface-variant">psychology</span>
              Interviews
            </span>
            <span className={`font-bold ${ivPct >= 100 ? 'text-on-surface' : 'text-on-surface-variant'}`}>
              {thisWeekInterviews}/{WEEKLY_INTERVIEW_GOAL}
            </span>
          </div>
          <div className="w-full bg-surface-container-high rounded-full h-2 overflow-hidden border border-outline-variant/40">
            <div className="h-full rounded-full bg-primary transition-all duration-1000" style={{ width: `${ivPct}%` }} />
          </div>
        </div>
        <div>
          <div className="flex justify-between text-[12px] mb-2">
            <span className="text-on-surface font-medium flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[14px] text-on-surface-variant">description</span>
              Resume Scans
            </span>
            <span className={`font-bold ${rsPct >= 100 ? 'text-on-surface' : 'text-on-surface-variant'}`}>
              {thisWeekResumes}/{WEEKLY_RESUME_GOAL}
            </span>
          </div>
          <div className="w-full bg-surface-container-high rounded-full h-2 overflow-hidden border border-outline-variant/40">
            <div className="h-full rounded-full bg-primary transition-all duration-1000" style={{ width: `${rsPct}%` }} />
          </div>
        </div>
      </div>
      {allDone && (
        <div className="mt-4 flex items-center gap-2 text-on-surface bg-surface-container-high border border-outline-variant rounded-xl p-2.5">
          <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
          <span className="text-[12px] font-semibold">Weekly goals complete!</span>
        </div>
      )}
    </div>
  )
}

// ─── Top Roles Panel ─────────────────────────────────────────────────────────
function TopRolesPanel({ interviews }) {
  const roleStats = useMemo(() => {
    const map = {}
    interviews.forEach(iv => {
      const role = iv.target_role || 'General'
      if (!map[role]) map[role] = { count: 0, scores: [] }
      map[role].count++
      if (iv.score != null) map[role].scores.push(Number(iv.score))
    })
    return Object.entries(map)
      .map(([role, data]) => ({
        role,
        count: data.count,
        avgScore: data.scores.length ? Math.round(data.scores.reduce((a, b) => a + b, 0) / data.scores.length) : null,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4)
  }, [interviews])

  if (roleStats.length === 0) return null

  return (
    <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <span className="material-symbols-outlined text-[16px] text-on-surface-variant" style={{ fontVariationSettings: "'FILL' 1" }}>work</span>
        <h4 className="text-[12px] uppercase tracking-widest text-on-surface-variant font-semibold">Practiced Roles</h4>
      </div>
      <div className="space-y-2">
        {roleStats.map(({ role, count, avgScore }) => (
          <div key={role} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-surface-container-low transition-colors">
            <div className="w-8 h-8 rounded-lg bg-surface-container-high text-on-surface-variant flex items-center justify-center flex-shrink-0 border border-outline-variant/50">
              <span className="material-symbols-outlined text-[15px]" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-semibold text-on-surface truncate">{role}</p>
              <p className="text-[11px] text-on-surface-variant">{count} session{count > 1 ? 's' : ''}</p>
            </div>
            {avgScore != null && (
              <span className="text-[12px] font-bold text-on-surface-variant bg-surface-container-high border border-outline-variant px-2 py-0.5 rounded-lg">
                {avgScore}%
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Main Dashboard ──────────────────────────────────────────────────────────
export default function DashboardPage() {
  const router = useRouter()
  const { isLoaded, isSignedIn, user } = useUser()
  const [profileData, setProfileData] = useState(null)
  const [interviews, setInterviews] = useState([])
  const [resumes, setResumes] = useState([])
  const [isLoadingActivity, setIsLoadingActivity] = useState(true)
  const [emailAlerts, setEmailAlerts] = useState(true)
  const [weeklyDigest, setWeeklyDigest] = useState(false)
  const [settingsError, setSettingsError] = useState('')
  const [notifications, setNotifications] = useState([])
  const [showNotifications, setShowNotifications] = useState(false)
  const [activityTypeFilter, setActivityTypeFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const notifRef = useRef(null)

  // Auth guard & sync
  useEffect(() => {
    if (isLoaded && !isSignedIn) router.push('/')
    if (isLoaded && isSignedIn && user) {
      fetch('/api/auth/sync', { method: 'POST' }).catch(() => {})
    }
  }, [isLoaded, isSignedIn, user, router])

  // Load all data
  const loadData = useCallback(async () => {
    if (!user) return
    setIsLoadingActivity(true)
    try {
      const [actRes, profileRes, notifRes, settingsRes] = await Promise.all([
        fetch(`/api/activity?clerk_id=${encodeURIComponent(user.id)}`),
        fetch(`/api/profile?clerk_id=${encodeURIComponent(user.id)}`),
        fetch(`/api/notifications?clerk_id=${encodeURIComponent(user.id)}`),
        fetch(`/api/settings?clerk_id=${encodeURIComponent(user.id)}`),
      ])
      if (actRes.ok) {
        const d = await actRes.json()
        setInterviews(d.interviews || [])
        setResumes(d.resumes || [])
      }
      if (profileRes.ok) setProfileData(await profileRes.json())
      if (notifRes.ok) {
        const d = await notifRes.json()
        setNotifications(d.notifications || [])
      }
      if (settingsRes.ok) {
        const d = await settingsRes.json()
        setEmailAlerts(!!d.email_alerts)
        setWeeklyDigest(!!d.weekly_digest)
      }
    } catch (e) {
      console.error('Dashboard load error:', e)
    } finally {
      setIsLoadingActivity(false)
    }
  }, [user])

  useEffect(() => {
    if (isLoaded && isSignedIn && user) loadData()
  }, [isLoaded, isSignedIn, user, loadData])

  // Close notification panel on outside click
  useEffect(() => {
    function handleClick(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifications(false)
    }
    if (showNotifications) document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [showNotifications])

  const persistSettings = async (nextEmail, nextDigest) => {
    if (!user) return
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clerk_id: user.id, email_alerts: nextEmail, weekly_digest: nextDigest }),
      })
      if (!res.ok) throw new Error('Save failed')
      setSettingsError('')
    } catch {
      setSettingsError('Could not save settings')
    }
  }

  const markAllRead = () => setNotifications(prev => prev.map(n => ({ ...n, read: true })))
  const markRead = (id) => setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
  const unreadCount = notifications.filter(n => !n.read).length

  // Computed stats
  const completedInterviews = useMemo(() => interviews.filter(i => i.status === 'completed' && i.score != null), [interviews])
  const avgScore = useMemo(() => {
    if (!completedInterviews.length) return null
    return Math.round(completedInterviews.reduce((s, i) => s + Number(i.score), 0) / completedInterviews.length)
  }, [completedInterviews])
  const bestScore = useMemo(() =>
    completedInterviews.length ? Math.max(...completedInterviews.map(i => Math.round(Number(i.score)))) : null
  , [completedInterviews])
  const avgAts = useMemo(() => {
    const scored = resumes.filter(r => r.ats_score != null)
    if (!scored.length) return null
    return Math.round(scored.reduce((s, r) => s + Number(r.ats_score), 0) / scored.length)
  }, [resumes])

  // Streak
  const streak = useMemo(() => {
    const allDates = [...interviews, ...resumes].map(i => new Date(i.created_at).toDateString())
    const uniqueDays = [...new Set(allDates)].sort((a, b) => new Date(b) - new Date(a))
    let count = 0; let prev = new Date()
    for (const d of uniqueDays) {
      const day = new Date(d)
      const diff = Math.round((prev - day) / 86400000)
      if (diff <= 1) { count++; prev = day } else break
    }
    return count
  }, [interviews, resumes])

  // Combined activity feed with search + filter
  const activityFeed = useMemo(() => {
    const q = searchQuery.toLowerCase()
    const ivFeed = interviews.map(i => ({
      type: 'interview', id: i.id,
      icon: 'psychology',
      label: i.target_role || 'Interview',
      sub: i.target_company ? `@ ${i.target_company}` : (i.difficulty || 'General'),
      date: i.created_at,
      score: i.score != null ? Math.round(Number(i.score)) : null,
      status: i.status,
    }))
    const rsFeed = resumes.map(r => ({
      type: 'resume', id: r.id,
      icon: 'description',
      label: 'Resume Scan',
      sub: r.job_description ? r.job_description.slice(0, 40) + '…' : 'ATS Analysis',
      date: r.created_at,
      score: r.ats_score != null ? Math.round(Number(r.ats_score)) : null,
      status: 'completed',
    }))
    let combined = [...ivFeed, ...rsFeed].sort((a, b) => new Date(b.date) - new Date(a.date))
    if (searchQuery) combined = combined.filter(i => i.label.toLowerCase().includes(q) || i.sub.toLowerCase().includes(q))
    if (activityTypeFilter === 'interview') return combined.filter(i => i.type === 'interview')
    if (activityTypeFilter === 'resume') return combined.filter(i => i.type === 'resume')
    return combined
  }, [interviews, resumes, activityTypeFilter, searchQuery])

  if (!isLoaded || !isSignedIn || !user) return null
  const firstName = user.firstName || 'there'

  // Monochrome score chip
  const scoreChipClass = (score) => {
    if (score == null) return 'bg-surface-container-high text-on-surface-variant border border-outline-variant'
    if (score >= 75) return 'bg-surface-container-high text-on-surface border border-outline-variant font-bold'
    if (score >= 50) return 'bg-surface-container text-on-surface-variant border border-outline-variant'
    return 'bg-surface-container text-on-surface-variant border border-outline-variant'
  }

  const navLinks = [
    { href: '/dashboard', icon: 'dashboard', label: 'Dashboard', active: true },
    { href: '/interview-coach', icon: 'psychology', label: 'Interview Coach' },
    { href: '/resume-matcher', icon: 'description', label: 'Resume Matcher' },
    { href: '/activity', icon: 'history', label: 'Activity' },
  ]

  return (
    <div className="bg-surface text-on-surface min-h-screen flex">

      {/* ─── Sidebar ─────────────────────────────────────────────────── */}
      <nav className="hidden lg:flex flex-col h-screen w-64 left-0 top-0 fixed bg-surface-container-low p-4 gap-1 z-40 border-r border-outline-variant">
        {/* Brand */}
        <div className="flex items-center gap-3 mb-6 pt-2 px-2">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-sm">
            <span className="material-symbols-outlined text-on-primary text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>support_agent</span>
          </div>
          <h1 className="text-[17px] font-black text-primary leading-tight">Career Assist</h1>
        </div>

        <ul className="flex flex-col gap-0.5 flex-1">
          {navLinks.map(({ href, icon, label, active }) => (
            <li key={href}>
              <Link href={href} className={`rounded-xl flex items-center gap-3 px-4 py-3 transition-all duration-150 ${active
                ? 'bg-primary text-on-primary font-semibold'
                : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
              }`}>
                <span className="material-symbols-outlined text-[20px]" style={active ? { fontVariationSettings: "'FILL' 1" } : {}}>{icon}</span>
                <span className="text-[14px]">{label}</span>
              </Link>
            </li>
          ))}
        </ul>

        {/* Bottom */}
        <div className="flex flex-col gap-0.5 pb-2">
          {/* Upgrade */}
          <div className="rounded-2xl border border-outline-variant bg-surface-container p-4 mb-2">
            <div className="flex items-center gap-2 mb-1">
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant" style={{ fontVariationSettings: "'FILL' 1" }}>workspace_premium</span>
              <span className="text-[13px] font-bold text-on-surface">Upgrade to Pro</span>
            </div>
            <p className="text-[11px] text-on-surface-variant mb-2 leading-tight">Unlimited interviews & resume scans</p>
            <span className="inline-block text-[10px] bg-surface-container-high text-on-surface-variant px-2 py-0.5 rounded-full tracking-wider uppercase font-semibold border border-outline-variant">Coming Soon</span>
          </div>
          <Link href="/settings" className="text-on-surface-variant text-[13px] hover:bg-surface-container-high rounded-xl flex items-center gap-3 px-4 py-2.5 transition-colors hover:text-on-surface">
            <span className="material-symbols-outlined text-[20px]">settings</span> Settings
          </Link>
          <SignOutButton redirectUrl="/">
            <button className="text-on-surface-variant text-[13px] hover:bg-surface-container-high rounded-xl flex items-center gap-3 px-4 py-2.5 transition-colors w-full hover:text-on-surface">
              <span className="material-symbols-outlined text-[20px]">logout</span> Logout
            </button>
          </SignOutButton>
        </div>
      </nav>

      {/* ─── Main ────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col lg:ml-64 min-h-screen">

        {/* Header */}
        <header className="sticky top-0 z-50 flex items-center w-full px-4 lg:px-6 h-16 bg-surface/90 backdrop-blur-md border-b border-outline-variant gap-3">
          <div className="lg:hidden flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-on-primary text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>support_agent</span>
            </div>
            <span className="text-[15px] font-black text-primary">Career Assist</span>
          </div>

          {/* Search */}
          <div className="hidden lg:flex flex-1 justify-center">
            <div className="relative w-full max-w-md">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">search</span>
              <input
                type="text"
                placeholder="Search interviews, roles..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-low text-on-surface text-base placeholder:text-on-surface-variant/50 focus:ring-2 focus:ring-primary/20 focus:border-primary/60 transition-all outline-none"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface">
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 ml-auto">
            {/* Notification Bell */}
            <div className="relative" ref={notifRef}>
              <button
                id="notifications-btn"
                onClick={() => setShowNotifications(v => !v)}
                className={`relative w-10 h-10 rounded-xl flex items-center justify-center transition-all ${showNotifications ? 'bg-surface-container-high text-on-surface' : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'}`}
                aria-label="Notifications"
              >
                <span className="material-symbols-outlined text-[22px]" style={unreadCount > 0 ? { fontVariationSettings: "'FILL' 1" } : {}}>notifications</span>
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-on-primary text-[10px] font-bold leading-[18px] text-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              {showNotifications && (
                <NotificationPanel
                  notifications={notifications}
                  onClose={() => setShowNotifications(false)}
                  onMarkAllRead={markAllRead}
                  onMarkRead={markRead}
                />
              )}
            </div>

            <ThemeToggle isInline={true} />
            <UserButton afterSignOutUrl="/" userProfileMode="modal" />
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 lg:p-6 pb-24 lg:pb-8 w-full max-w-[1440px] mx-auto space-y-5">

          {/* ── Welcome Hero ─────────────────────────────────────────── */}
          <section className="relative rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-sm overflow-hidden">
            {/* Subtle background texture */}
            <div className="absolute inset-0 pointer-events-none opacity-[0.03]" style={{
              backgroundImage: 'radial-gradient(circle, currentColor 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }} />
            <div className="absolute right-0 top-0 w-64 h-full bg-gradient-to-l from-surface-container-low/40 to-transparent pointer-events-none" />

            <div className="relative z-10 p-6 lg:p-8">
              <div className="flex flex-wrap items-start justify-between gap-6">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <p className="text-[11px] uppercase tracking-widest text-on-surface-variant font-semibold">{getGreeting()}</p>
                    {streak > 0 && (
                      <span className="inline-flex items-center gap-1 bg-surface-container-high border border-outline-variant rounded-full px-2 py-0.5 text-[10px] font-bold text-on-surface">
                        <span className="material-symbols-outlined text-[11px]" style={{ fontVariationSettings: "'FILL' 1" }}>local_fire_department</span>
                        {streak} day streak
                      </span>
                    )}
                  </div>
                  <h2 className="text-3xl lg:text-5xl font-black text-primary leading-tight mb-3">
                    {firstName}<span className="text-on-surface-variant/30 font-light">.</span>
                  </h2>
                  <p className="text-[14px] lg:text-[15px] text-on-surface-variant max-w-xl leading-relaxed mb-5">
                    {completedInterviews.length > 0
                      ? `You've completed ${completedInterviews.length} interview${completedInterviews.length > 1 ? 's' : ''} with an average score of ${avgScore}%. ${avgScore >= 75 ? 'You\'re performing excellently!' : 'Keep pushing — every session counts.'}`
                      : resumes.length > 0
                      ? `You've scanned ${resumes.length} resume${resumes.length > 1 ? 's' : ''} — great start! Ready to ace your next interview?`
                      : 'Start your journey. Take a mock interview or scan your resume against any job description.'}
                  </p>

                  {/* CTA Buttons */}
                  <div className="flex flex-wrap gap-3">
                    <Link href="/interview-coach" className="inline-flex items-center gap-2 bg-primary text-on-primary text-[13px] font-semibold px-5 py-2.5 rounded-xl hover:opacity-90 transition-all shadow-sm">
                      <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>play_circle</span>
                      Start Interview
                    </Link>
                    <Link href="/resume-matcher" className="inline-flex items-center gap-2 border border-outline-variant bg-surface-container-low text-on-surface text-[13px] font-semibold px-5 py-2.5 rounded-xl hover:bg-surface-container transition-all">
                      <span className="material-symbols-outlined text-[16px]">upload_file</span>
                      Scan Resume
                    </Link>
                  </div>
                </div>

                {/* Score ring */}
                {bestScore !== null ? (
                  <div className="flex flex-col items-center gap-3 bg-surface border border-outline-variant rounded-2xl px-6 py-5 shadow-sm flex-shrink-0">
                    <ScoreRing score={bestScore} size={92} label="Best Score" />
                    {avgScore !== null && bestScore !== avgScore && (
                      <div className="text-center border-t border-outline-variant pt-3 w-full">
                        <p className="text-[10px] text-on-surface-variant uppercase tracking-wider">Average</p>
                        <p className="text-[17px] font-black text-on-surface">{avgScore}%</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="w-28 h-28 rounded-2xl border border-outline-variant bg-surface-container-low flex items-center justify-center flex-shrink-0">
                    <span className="material-symbols-outlined text-[44px] text-on-surface-variant/20" style={{ fontVariationSettings: "'FILL' 1" }}>emoji_events</span>
                  </div>
                )}
              </div>

              {/* Status badges */}
              {(completedInterviews.length > 0 || interviews.some(i => i.status === 'started') || (resumes.length > 0 && avgAts != null)) && (
                <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-outline-variant/60">
                  {completedInterviews.length > 0 && (
                    <div className="inline-flex items-center gap-1.5 bg-surface-container-high border border-outline-variant rounded-full px-3 py-1 text-[12px] font-semibold text-on-surface">
                      <span className="material-symbols-outlined text-[13px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                      {completedInterviews.length} completed
                    </div>
                  )}
                  {interviews.some(i => i.status === 'started') && (
                    <div className="inline-flex items-center gap-1.5 bg-surface-container-high border border-outline-variant rounded-full px-3 py-1 text-[12px] font-semibold text-on-surface-variant">
                      <span className="material-symbols-outlined text-[13px]">schedule</span>
                      {interviews.filter(i => i.status === 'started').length} in progress
                    </div>
                  )}
                  {resumes.length > 0 && avgAts != null && (
                    <div className="inline-flex items-center gap-1.5 bg-surface-container-high border border-outline-variant rounded-full px-3 py-1 text-[12px] font-semibold text-on-surface-variant">
                      <span className="material-symbols-outlined text-[13px]" style={{ fontVariationSettings: "'FILL' 1" }}>description</span>
                      ATS avg: {avgAts}%
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* ── Stat Cards ───────────────────────────────────────────── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
            <StatCard icon="psychology" label="Interviews" value={<AnimatedCounter target={interviews.length} />} sub={`${completedInterviews.length} scored`} />
            <StatCard icon="grade" label="Avg Score" value={avgScore != null ? <AnimatedCounter target={avgScore} suffix="%" /> : '–'} sub="interview average" trend={avgScore != null && completedInterviews.length > 1 ? 1 : null} />
            <StatCard icon="description" label="Resume Scans" value={<AnimatedCounter target={resumes.length} />} sub={avgAts != null ? `Avg ATS: ${avgAts}%` : 'No scans yet'} />
            <StatCard icon="local_fire_department" label="Day Streak" value={streak > 0 ? <AnimatedCounter target={streak} /> : '–'} sub={streak > 0 ? 'keep it up!' : 'start today'} />
          </div>

          {/* ── Main Grid ────────────────────────────────────────────── */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

            {/* Left 2/3 */}
            <div className="xl:col-span-2 space-y-5">

              {/* Feature Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                {/* Interview Coach */}
                <div className="group relative bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 flex flex-col hover:shadow-md hover:border-outline transition-all duration-300 overflow-hidden">
                  <div className="relative z-10 flex flex-col h-full">
                    <div className="flex items-start justify-between mb-5">
                      <div className="w-[52px] h-[52px] bg-surface-container-high rounded-xl flex items-center justify-center border border-outline-variant group-hover:bg-surface-container-highest transition-colors">
                        <span className="material-symbols-outlined text-[26px] text-on-surface" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
                      </div>
                      <span className="text-[11px] bg-surface-container-high text-on-surface-variant border border-outline-variant px-2.5 py-1 rounded-full font-semibold">AI Powered</span>
                    </div>
                    <h3 className="text-[19px] font-bold text-on-surface mb-2">Interview Coach</h3>
                    <p className="text-[13px] text-on-surface-variant flex-1 mb-5 leading-relaxed">
                      Practice with real AI. Get live feedback on tone, pacing, and STAR method for your target role.
                    </p>
                    {interviews.length > 0 && (
                      <div className="mb-4 flex items-center gap-2 text-[12px] text-on-surface-variant bg-surface rounded-lg px-3 py-2 border border-outline-variant">
                        <span className="material-symbols-outlined text-[14px]">history</span>
                        Last: {fmtDate(interviews[0].created_at)}
                        {completedInterviews.length > 0 && (
                          <span className="ml-auto font-semibold text-on-surface">{completedInterviews.length} done</span>
                        )}
                      </div>
                    )}
                    <Link href="/interview-coach" className="bg-primary text-on-primary text-[13px] font-semibold py-3 px-5 rounded-xl flex items-center justify-center gap-2 hover:opacity-90 transition-all shadow-sm">
                      Start New Session
                      <span className="material-symbols-outlined text-[17px]">arrow_forward</span>
                    </Link>
                  </div>
                </div>

                {/* Resume Matcher */}
                <div className="group relative bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 flex flex-col hover:shadow-md hover:border-outline transition-all duration-300 overflow-hidden">
                  <div className="relative z-10 flex flex-col h-full">
                    <div className="flex items-start justify-between mb-5">
                      <div className="w-[52px] h-[52px] bg-surface-container-high rounded-xl flex items-center justify-center border border-outline-variant group-hover:bg-surface-container-highest transition-colors">
                        <span className="material-symbols-outlined text-[26px] text-on-surface" style={{ fontVariationSettings: "'FILL' 1" }}>document_scanner</span>
                      </div>
                      <span className="text-[11px] bg-surface-container-high text-on-surface-variant border border-outline-variant px-2.5 py-1 rounded-full font-semibold">Smart Scan</span>
                    </div>
                    <h3 className="text-[19px] font-bold text-on-surface mb-2">Resume Matcher</h3>
                    <p className="text-[13px] text-on-surface-variant flex-1 mb-5 leading-relaxed">
                      Paste any job description and get instant ATS score, keyword gaps, and skill recommendations.
                    </p>
                    {resumes.length > 0 && avgAts != null && (
                      <div className="mb-4 flex items-center gap-2 text-[12px] text-on-surface-variant bg-surface rounded-lg px-3 py-2 border border-outline-variant">
                        <span className="material-symbols-outlined text-[14px]">insights</span>
                        Avg ATS Score: <span className="font-bold text-on-surface ml-1">{avgAts}%</span>
                        <span className="ml-auto">{resumes.length} scans</span>
                      </div>
                    )}
                    <Link href="/resume-matcher" className="border border-outline-variant bg-surface-container-low text-on-surface text-[13px] font-semibold py-3 px-5 rounded-xl flex items-center justify-center gap-2 hover:bg-surface-container transition-all">
                      Scan Resume
                      <span className="material-symbols-outlined text-[17px]">upload_file</span>
                    </Link>
                  </div>
                </div>
              </div>

              {/* Activity Feed */}
              <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 p-5 border-b border-outline-variant">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-on-surface-variant" style={{ fontVariationSettings: "'FILL' 1" }}>timeline</span>
                    <h3 className="text-[16px] font-bold text-on-surface">Recent Activity</h3>
                    {activityFeed.length > 0 && (
                      <span className="text-[11px] bg-surface-container-high border border-outline-variant text-on-surface-variant px-2 py-0.5 rounded-full font-semibold">{activityFeed.length}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(['all', 'interview', 'resume']).map(f => (
                      <button
                        key={f}
                        onClick={() => setActivityTypeFilter(f)}
                        className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold capitalize transition-all ${activityTypeFilter === f
                          ? 'bg-primary text-on-primary shadow-sm'
                          : 'text-on-surface-variant hover:bg-surface-container-high border border-transparent hover:border-outline-variant'
                        }`}
                      >
                        {f === 'all' ? 'All' : f === 'interview' ? 'Coach' : 'Resume'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Mobile search */}
                <div className="lg:hidden px-5 py-3 border-b border-outline-variant">
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">search</span>
                    <input
                      type="text"
                      placeholder="Search activity..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-low text-on-surface text-[13px] placeholder:text-on-surface-variant/50 outline-none"
                    />
                  </div>
                </div>

                {isLoadingActivity ? (
                  <div className="p-6 space-y-3">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="flex gap-4 animate-pulse">
                        <div className="w-10 h-10 bg-surface-container-high rounded-xl flex-shrink-0" />
                        <div className="flex-1 space-y-2 py-1">
                          <div className="h-3.5 bg-surface-container-high rounded-lg w-1/3" />
                          <div className="h-3 bg-surface-container-high rounded-lg w-1/2" />
                        </div>
                        <div className="w-12 h-6 bg-surface-container-high rounded-full flex-shrink-0 mt-2" />
                      </div>
                    ))}
                  </div>
                ) : activityFeed.length === 0 ? (
                  <div className="p-12 text-center">
                    <div className="w-16 h-16 rounded-2xl border border-outline-variant bg-surface-container-low flex items-center justify-center mx-auto mb-4">
                      <span className="material-symbols-outlined text-[36px] text-on-surface-variant/30">history_toggle_off</span>
                    </div>
                    <p className="text-[15px] font-semibold text-on-surface-variant mb-1">
                      {searchQuery ? 'No results found' : 'No activity yet'}
                    </p>
                    <p className="text-[13px] text-on-surface-variant/60 mb-5">
                      {searchQuery ? 'Try a different search term' : 'Complete an interview or scan to get started'}
                    </p>
                    {!searchQuery && (
                      <Link href="/interview-coach" className="inline-flex items-center gap-2 bg-primary text-on-primary text-[13px] font-semibold px-5 py-2.5 rounded-xl hover:opacity-90 transition-opacity shadow-sm">
                        <span className="material-symbols-outlined text-[16px]">play_arrow</span>
                        Start your first session
                      </Link>
                    )}
                  </div>
                ) : (
                  <div className="divide-y divide-outline-variant/40">
                    {activityFeed.slice(0, 8).map((item, idx) => (
                      <Link key={`${item.type}-${item.id}-${idx}`} href="/activity" className="flex items-center gap-4 px-5 py-4 hover:bg-surface-container-low transition-colors group cursor-pointer">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 bg-surface-container-high text-on-surface-variant border border-outline-variant/60 group-hover:border-outline transition-colors">
                          <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>{item.icon}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[14px] font-semibold text-on-surface truncate group-hover:text-primary transition-colors">{item.label}</p>
                          <p className="text-[12px] text-on-surface-variant truncate">{item.sub}</p>
                        </div>
                        <div className="flex items-center gap-2.5 flex-shrink-0">
                          {item.score != null ? (
                            <span className={`text-[12px] px-2.5 py-1 rounded-full ${scoreChipClass(item.score)}`}>
                              {item.score}%
                            </span>
                          ) : item.status === 'started' ? (
                            <span className="text-[11px] px-2.5 py-1 rounded-full bg-surface-container-high text-on-surface-variant border border-outline-variant font-medium">In Progress</span>
                          ) : (
                            <span className="text-[11px] px-2.5 py-1 rounded-full bg-surface-container-high text-on-surface-variant border border-outline-variant/50">Pending</span>
                          )}
                          <span className="text-[11px] text-on-surface-variant/50 hidden sm:block w-14 text-right">{timeAgo(item.date)}</span>
                          <span className="material-symbols-outlined text-[16px] text-on-surface-variant/40 opacity-0 group-hover:opacity-100 transition-opacity">chevron_right</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}

                {activityFeed.length > 0 && (
                  <div className="p-4 border-t border-outline-variant bg-surface-container-low/40">
                    <Link href="/activity" className="text-[13px] text-primary hover:underline font-semibold inline-flex items-center gap-1.5">
                      View full activity history
                      <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                    </Link>
                  </div>
                )}
              </section>
            </div>

            {/* Right 1/3 */}
            <div className="space-y-4">

              {/* Profile Card */}
              <aside className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm overflow-hidden">
                <div className="h-16 bg-surface-container-high border-b border-outline-variant" />
                <div className="px-5 pb-5 -mt-8">
                  <div className="w-16 h-16 rounded-2xl border-4 border-surface-container-lowest shadow-sm overflow-hidden mb-3 bg-surface-container-high">
                    {user.imageUrl ? (
                      <img src={user.imageUrl} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-surface-container-highest flex items-center justify-center">
                        <span className="text-xl font-bold text-on-surface">{(user.firstName?.[0] || 'U').toUpperCase()}</span>
                      </div>
                    )}
                  </div>
                  <h3 className="text-[16px] font-bold text-on-surface">{profileData?.name || `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'User'}</h3>
                  <p className="text-[12px] text-on-surface-variant mt-0.5 mb-4 truncate">{profileData?.profession || user.primaryEmailAddress?.emailAddress || ''}</p>

                  {/* Profile completeness */}
                  <div className="mb-4">
                    <div className="flex justify-between text-[11px] mb-1.5">
                      <span className="text-on-surface-variant">Profile completeness</span>
                      <span className="font-bold text-on-surface">{profileData?.profile_completeness || 70}%</span>
                    </div>
                    <div className="w-full bg-surface-container-high rounded-full h-1.5 overflow-hidden border border-outline-variant/40">
                      <div className="bg-primary h-full rounded-full transition-all duration-1000" style={{ width: `${profileData?.profile_completeness || 70}%` }} />
                    </div>
                  </div>

                  <Link href="/profile" className="w-full inline-flex items-center justify-center gap-2 border border-outline-variant text-on-surface text-[13px] font-semibold py-2.5 rounded-xl hover:bg-surface-container-low transition-colors">
                    <span className="material-symbols-outlined text-[16px]">edit</span>
                    Edit Profile
                  </Link>
                </div>
              </aside>

              {/* Score Trend Chart */}
              {interviews.length > 0 && (
                <aside className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px] text-on-surface-variant">show_chart</span>
                      <h4 className="text-[14px] font-bold text-on-surface">Score Trend</h4>
                    </div>
                    {avgScore != null && (
                      <span className="text-[13px] font-bold text-on-surface bg-surface-container-high border border-outline-variant px-2.5 py-1 rounded-lg">{avgScore}% avg</span>
                    )}
                  </div>
                  <Sparkline sessions={interviews} />
                  {completedInterviews.length > 0 && (
                    <div className="mt-3 flex justify-between text-[11px] text-on-surface-variant border-t border-outline-variant pt-3">
                      <span>Sessions: <strong className="text-on-surface">{completedInterviews.length}</strong></span>
                      <span>Best: <strong className="text-on-surface">{bestScore}%</strong></span>
                    </div>
                  )}
                </aside>
              )}

              {/* Weekly Goals */}
              <WeeklyGoalTracker interviews={interviews} resumes={resumes} />

              {/* AI Insights */}
              <AIInsightCard interviews={interviews} resumes={resumes} avgScore={avgScore} streak={streak} />

              {/* Practiced Roles */}
              {interviews.length > 0 && <TopRolesPanel interviews={interviews} />}

              {/* Preferences */}
              <aside className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm p-5">
                <div className="flex items-center gap-2 mb-4">
                  <span className="material-symbols-outlined text-[16px] text-on-surface-variant">tune</span>
                  <h4 className="text-[12px] uppercase tracking-widest text-on-surface-variant font-semibold">Preferences</h4>
                </div>
                {settingsError && <p className="text-[12px] text-on-surface mb-3 font-semibold">{settingsError}</p>}
                <div className="space-y-1">
                  {[
                    { label: 'Email Alerts', icon: 'mail', sub: 'Score updates & tips', state: emailAlerts, toggle: () => { const v = !emailAlerts; setEmailAlerts(v); persistSettings(v, weeklyDigest) } },
                    { label: 'Weekly Digest', icon: 'campaign', sub: 'Progress summary email', state: weeklyDigest, toggle: () => { const v = !weeklyDigest; setWeeklyDigest(v); persistSettings(emailAlerts, v) } },
                  ].map(({ label, icon, sub, state, toggle }) => (
                    <div key={label} className="flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-surface-container-low transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-surface-container-high border border-outline-variant/50 flex items-center justify-center">
                          <span className="material-symbols-outlined text-on-surface-variant text-[16px]">{icon}</span>
                        </div>
                        <div>
                          <p className="text-[13px] text-on-surface font-medium">{label}</p>
                          <p className="text-[11px] text-on-surface-variant">{sub}</p>
                        </div>
                      </div>
                      <button
                        onClick={toggle}
                        className={`relative w-11 h-6 rounded-full transition-all duration-300 flex-shrink-0 ${state ? 'bg-primary' : 'bg-surface-container-high border border-outline-variant'}`}
                        aria-pressed={state}
                      >
                        <span className={`absolute top-0.5 w-5 h-5 rounded-full shadow-sm transition-all duration-300 ${state ? 'left-5 bg-on-primary' : 'left-0.5 bg-outline'}`} />
                      </button>
                    </div>
                  ))}
                </div>
              </aside>

              {/* Quick Actions */}
              <aside className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm p-5">
                <div className="flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-[16px] text-on-surface-variant">bolt</span>
                  <h4 className="text-[12px] uppercase tracking-widest text-on-surface-variant font-semibold">Quick Actions</h4>
                </div>
                <div className="space-y-1">
                  {[
                    { href: '/interview-coach', icon: 'play_circle', label: 'New interview session' },
                    { href: '/resume-matcher', icon: 'upload_file', label: 'Upload resume for scan' },
                    { href: '/activity', icon: 'history', label: 'View full history' },
                    { href: '/settings', icon: 'settings', label: 'Account settings' },
                  ].map(({ href, icon, label }) => (
                    <Link key={href} href={href} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-surface-container-low transition-colors group">
                      <div className="w-7 h-7 rounded-lg bg-surface-container-high border border-outline-variant/50 flex items-center justify-center flex-shrink-0">
                        <span className="material-symbols-outlined text-[15px] text-on-surface-variant" style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
                      </div>
                      <span className="text-[13px] text-on-surface group-hover:text-primary transition-colors font-medium">{label}</span>
                      <span className="material-symbols-outlined text-[15px] text-on-surface-variant/40 ml-auto opacity-0 group-hover:opacity-100 transition-opacity">arrow_forward</span>
                    </Link>
                  ))}
                </div>
              </aside>
            </div>
          </div>
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center bg-surface/95 backdrop-blur-md px-2 py-2.5 border-t border-outline-variant shadow-lg lg:hidden">
        {[
          { href: '/dashboard', icon: 'home', label: 'Home', active: true },
          { href: '/interview-coach', icon: 'record_voice_over', label: 'Coach' },
          { href: '/resume-matcher', icon: 'document_scanner', label: 'Resume' },
          { href: '/activity', icon: 'history', label: 'Activity' },
        ].map(({ href, icon, label, active }) => (
          <Link key={href} href={href} className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-all ${active ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}>
            <span className="material-symbols-outlined text-[22px]" style={active ? { fontVariationSettings: "'FILL' 1" } : {}}>{icon}</span>
            <span className="text-[10px] font-semibold">{label}</span>
            {active && <span className="w-1 h-1 rounded-full bg-primary mt-0.5" />}
          </Link>
        ))}
        {/* Notification in mobile nav */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setShowNotifications(v => !v)}
            className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-all ${showNotifications ? 'text-primary' : 'text-on-surface-variant'}`}
          >
            <span className="relative">
              <span className="material-symbols-outlined text-[22px]" style={unreadCount > 0 ? { fontVariationSettings: "'FILL' 1" } : {}}>notifications</span>
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-primary text-on-primary text-[8px] font-bold leading-[14px] text-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </span>
            <span className="text-[10px] font-semibold">Alerts</span>
          </button>
          {showNotifications && (
            <div className="absolute bottom-full right-0 mb-2">
              <NotificationPanel
                notifications={notifications}
                onClose={() => setShowNotifications(false)}
                onMarkAllRead={markAllRead}
                onMarkRead={markRead}
              />
            </div>
          )}
        </div>
      </nav>
    </div>
  )
}
