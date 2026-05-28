'use client'

import React, { useEffect, useMemo, useState, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'
import { useUser, UserButton, SignOutButton } from '@clerk/nextjs'

// ─── Helpers ───────────────────────────────────────────────────────────────────
function formatDate(value) {
  if (!value) return '–'
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function formatTime(value) {
  if (!value) return ''
  return new Date(value).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

function formatScore(value) {
  if (value === null || value === undefined) return 'Pending'
  return `${Math.round(Number(value))}%`
}

function scoreColor(value) {
  const n = Math.round(Number(value || 0))
  if (n >= 75) return { bg: 'bg-surface-container-high', text: 'text-on-surface', border: 'border-outline-variant' }
  if (n >= 50) return { bg: 'bg-surface-container', text: 'text-on-surface-variant', border: 'border-outline-variant' }
  return { bg: 'bg-surface-container-lowest', text: 'text-on-surface-variant', border: 'border-outline-variant' }
}

function buildLinePoints(items) {
  if (!items || !items.length) return []
  const scores = items.map(item => Math.max(0, Math.min(100, Number(item.score ?? 0))))
  return scores.map((score, index) => {
    const x = items.length === 1 ? 50 : (index / (items.length - 1)) * 96 + 2
    const y = 90 - (score / 100) * 80
    return { x, y, score, date: items[index].created_at }
  })
}

// ─── PDF Download Helper ────────────────────────────────────────────────────────
async function downloadAsPdf(elementId, filename) {
  const element = document.getElementById(elementId)
  if (!element) return
  try {
    const html2pdf = (await import('html2pdf.js')).default
    html2pdf().set({
      margin: 10,
      filename: filename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    }).from(element).save()
  } catch (e) {
    console.error('PDF generation failed:', e)
    window.print()
  }
}

// ─── Subcomponents ─────────────────────────────────────────────────────────────
function StatCard({ icon, label, value, sub }) {
  return (
    <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="w-12 h-12 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center flex-shrink-0">
        <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
      </div>
      <div>
        <p className="text-[11px] uppercase tracking-widest text-on-surface-variant font-medium">{label}</p>
        <p className="text-2xl font-bold text-primary leading-tight">{value}</p>
        {sub && <p className="text-[12px] text-on-surface-variant mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

function ConfirmDialog({ open, onConfirm, onCancel, message }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-surface rounded-2xl border border-outline-variant shadow-2xl p-7 max-w-sm w-full mx-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-surface-container-high border border-outline-variant text-on-surface-variant flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px]">delete</span>
          </div>
          <h3 className="text-headline-sm font-bold text-on-surface">Delete Record?</h3>
        </div>
        <p className="text-[14px] text-on-surface-variant mb-6 leading-relaxed">{message}</p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-2.5 rounded-xl border border-outline-variant text-on-surface text-[14px] font-medium hover:bg-surface-container-low transition-colors">
            Cancel
          </button>
          <button onClick={onConfirm} className="flex-1 py-2.5 rounded-xl border border-outline-variant bg-surface-container-high text-on-surface text-[14px] font-medium hover:bg-surface-container-highest transition-colors">
            Delete
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Interview Card ─────────────────────────────────────────────────────────────
function InterviewCard({ item, onDelete, isDeleting }) {
  const [expanded, setExpanded] = useState(false)
  const sc = item.score !== null && item.score !== undefined ? scoreColor(item.score) : null
  const isCompleted = item.status === 'completed'
  const cardId = `interview-card-${item.id}`

  return (
    <div
      id={cardId}
      className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden"
    >
      {/* Header row */}
      <div className="flex items-center gap-3 p-5">
        <div className="w-10 h-10 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center flex-shrink-0">
          <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[15px] font-semibold text-on-surface truncate">
            {item.target_role || 'Interview Session'}
            {item.target_company ? <span className="text-on-surface-variant font-normal"> · {item.target_company}</span> : ''}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
            <span className="text-[12px] text-on-surface-variant capitalize">{item.difficulty || 'General'}</span>
            <span className="text-on-surface-variant/30 text-[10px]">•</span>
            <span className="text-[12px] text-on-surface-variant">{formatDate(item.created_at)}</span>
            {formatTime(item.created_at) && (
              <>
                <span className="text-on-surface-variant/30 text-[10px]">•</span>
                <span className="text-[12px] text-on-surface-variant">{formatTime(item.created_at)}</span>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Score badge */}
          {item.score !== null && item.score !== undefined ? (
            <span className={`text-[13px] font-bold px-3 py-1 rounded-full border ${sc?.bg} ${sc?.text} ${sc?.border}`}>
              {formatScore(item.score)}
            </span>
          ) : (
            <span className="text-[12px] px-3 py-1 rounded-full bg-surface-container text-on-surface-variant border border-outline-variant">
              Pending
            </span>
          )}
          {/* Status badge */}
          <span className={`hidden sm:inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full font-medium ${
            isCompleted ? 'bg-surface-container-high text-on-surface border border-outline-variant' : 'bg-surface-container text-on-surface-variant border border-outline-variant'
          }`}>
            <span className="material-symbols-outlined text-[13px]">{isCompleted ? 'check_circle' : 'schedule'}</span>
            {isCompleted ? 'Completed' : 'Started'}
          </span>
          {/* Expand toggle */}
          <button
            onClick={() => setExpanded(e => !e)}
            className="w-8 h-8 rounded-lg hover:bg-surface-container-high flex items-center justify-center text-on-surface-variant transition-colors"
            aria-label="Toggle details"
          >
            <span className="material-symbols-outlined text-[18px]">{expanded ? 'expand_less' : 'expand_more'}</span>
          </button>
          {/* Delete button */}
          <button
            onClick={onDelete}
            disabled={isDeleting}
            className="w-8 h-8 rounded-lg hover:bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors disabled:opacity-50"
            aria-label="Delete"
          >
            {isDeleting ? (
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <span className="material-symbols-outlined text-[18px]">delete</span>
            )}
          </button>
        </div>
      </div>

      {/* Expanded section */}
      {expanded && (
        <div className="border-t border-outline-variant/50 px-5 pb-5 pt-4 bg-surface-container-low/30">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-[13px] font-semibold text-primary uppercase tracking-wider">Session Feedback</h4>
            <button
              onClick={() => downloadAsPdf(cardId, `interview-${item.target_role || 'session'}-${formatDate(item.created_at)}.pdf`)}
              className="flex items-center gap-1.5 text-[12px] text-on-surface-variant hover:text-primary border border-outline-variant hover:border-primary rounded-lg px-3 py-1.5 transition-colors"
            >
              <span className="material-symbols-outlined text-[15px]">download</span>
              Download PDF
            </button>
          </div>
          {item.feedback ? (
            <div className="bg-surface rounded-xl border border-outline-variant p-4 text-[13px] text-on-surface leading-relaxed whitespace-pre-wrap">
              {item.feedback}
            </div>
          ) : (
            <div className="bg-surface rounded-xl border border-outline-variant/50 p-4 flex items-center gap-3 text-on-surface-variant/70">
              <span className="material-symbols-outlined text-[20px]">info</span>
              <p className="text-[13px] italic">No feedback available. Complete the interview session to generate feedback.</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Resume Card ───────────────────────────────────────────────────────────────
function ResumeCard({ item, onDelete, isDeleting }) {
  const [expanded, setExpanded] = useState(false)
  const sc = scoreColor(item.ats_score || 0)
  const cardId = `resume-card-${item.id}`

  return (
    <div
      id={cardId}
      className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden"
    >
      <div className="flex items-center gap-3 p-5">
        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
          <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>description</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[15px] font-semibold text-on-surface truncate">
            Resume Scan
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
            <span className="text-[12px] text-on-surface-variant">{formatDate(item.created_at)}</span>
            {formatTime(item.created_at) && (
              <>
                <span className="text-on-surface-variant/30 text-[10px]">•</span>
                <span className="text-[12px] text-on-surface-variant">{formatTime(item.created_at)}</span>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className={`text-[13px] font-bold px-3 py-1 rounded-full border ${sc.bg} ${sc.text} ${sc.border}`}>
            ATS: {Math.round(Number(item.ats_score || 0))}%
          </span>
          <button
            onClick={() => setExpanded(e => !e)}
            className="w-8 h-8 rounded-lg hover:bg-surface-container-high flex items-center justify-center text-on-surface-variant transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">{expanded ? 'expand_less' : 'expand_more'}</span>
          </button>
          <button
            onClick={onDelete}
            disabled={isDeleting}
            className="w-8 h-8 rounded-lg hover:bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors disabled:opacity-50"
            aria-label="Delete"
          >
            {isDeleting ? (
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <span className="material-symbols-outlined text-[18px]">delete</span>
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-outline-variant/50 px-5 pb-5 pt-4 bg-surface-container-low/30 space-y-4">
          <div className="flex items-center justify-between mb-1">
            <h4 className="text-[13px] font-semibold text-primary uppercase tracking-wider">Scan Details</h4>
            <button
              onClick={() => downloadAsPdf(cardId, `resume-scan-${formatDate(item.created_at)}.pdf`)}
              className="flex items-center gap-1.5 text-[12px] text-on-surface-variant hover:text-primary border border-outline-variant hover:border-primary rounded-lg px-3 py-1.5 transition-colors"
            >
              <span className="material-symbols-outlined text-[15px]">download</span>
              Download PDF
            </button>
          </div>

          {/* Job Description */}
          {item.job_description && (
            <div>
              <p className="text-[11px] uppercase tracking-wider text-on-surface-variant font-medium mb-1.5">Job Description</p>
              <p className="text-[13px] text-on-surface bg-surface rounded-xl border border-outline-variant p-3 leading-relaxed line-clamp-4">
                {item.job_description}
              </p>
            </div>
          )}

          {/* AI Feedback */}
          {item.ai_feedback && (
            <div>
              <p className="text-[11px] uppercase tracking-wider text-on-surface-variant font-medium mb-1.5">AI Feedback</p>
              <div className="text-[13px] text-on-surface bg-surface rounded-xl border border-outline-variant p-3 leading-relaxed whitespace-pre-wrap">
                {item.ai_feedback}
              </div>
            </div>
          )}

          {/* Skills Extracted */}
          {item.skills_extracted && item.skills_extracted.length > 0 && (
            <div>
              <p className="text-[11px] uppercase tracking-wider text-on-surface-variant font-medium mb-2">Extracted Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {Array.isArray(item.skills_extracted) ? item.skills_extracted.map((skill, sIdx) => (
                  <span key={sIdx} className="bg-primary/10 text-primary text-[11px] px-2.5 py-1 rounded-lg border border-primary/20 font-medium">
                    {typeof skill === 'string' ? skill : skill.name || skill.skill || JSON.stringify(skill)}
                  </span>
                )) : null}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Progress Chart ────────────────────────────────────────────────────────────
function ProgressChart({ items }) {
  const scored = useMemo(() =>
    [...items]
      .filter(i => i.score !== null && i.score !== undefined)
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
  , [items])

  const points = useMemo(() => buildLinePoints(scored), [scored])

  const trend = useMemo(() => {
    if (scored.length < 2) return null
    return Math.round(Number(scored[scored.length - 1].score) - Number(scored[0].score))
  }, [scored])

  const avgScore = useMemo(() => {
    if (!scored.length) return null
    return Math.round(scored.reduce((s, i) => s + Number(i.score), 0) / scored.length)
  }, [scored])

  const bestScore = useMemo(() => {
    if (!scored.length) return null
    return Math.max(...scored.map(i => Math.round(Number(i.score))))
  }, [scored])

  if (scored.length === 0) {
    return (
      <div className="h-52 flex flex-col items-center justify-center gap-3 text-on-surface-variant/50">
        <span className="material-symbols-outlined text-[40px]">show_chart</span>
        <p className="text-[14px]">Complete interview sessions to see your progress chart</p>
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-wrap gap-3 mb-4">
        {avgScore !== null && (
          <div className="rounded-xl border border-outline-variant bg-surface px-4 py-2.5 flex-1 min-w-[100px]">
            <p className="text-[10px] uppercase tracking-wider text-on-surface-variant">Avg Score</p>
            <p className="text-xl font-bold text-primary mt-0.5">{avgScore}%</p>
          </div>
        )}
        {bestScore !== null && (
          <div className="rounded-xl border border-outline-variant bg-surface px-4 py-2.5 flex-1 min-w-[100px]">
            <p className="text-[10px] uppercase tracking-wider text-on-surface-variant">Best Score</p>
            <p className="text-xl font-bold text-on-surface mt-0.5">{bestScore}%</p>
          </div>
        )}
        {trend !== null && (
          <div className="rounded-xl border border-outline-variant bg-surface px-4 py-2.5 flex-1 min-w-[100px]">
            <p className="text-[10px] uppercase tracking-wider text-on-surface-variant">Growth</p>
            <p className="text-xl font-bold mt-0.5 text-on-surface">
              {trend >= 0 ? '+' : ''}{trend}%
            </p>
          </div>
        )}
      </div>
      <div className="bg-surface rounded-2xl border border-outline-variant p-3 overflow-hidden">
        <svg viewBox="0 0 100 100" className="w-full h-44" preserveAspectRatio="none">
          <defs>
            <linearGradient id="chartGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="currentColor" />
              <stop offset="100%" stopColor="currentColor" />
            </linearGradient>
            <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.12" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0.0" />
            </linearGradient>
          </defs>
          {/* Grid lines */}
          {[20, 40, 60, 80].map(y => (
            <line key={y} x1="0" y1={y} x2="100" y2={y} stroke="currentColor" strokeWidth="0.3" className="text-outline-variant" strokeDasharray="2,2" />
          ))}
          {/* Area fill */}
          {points.length > 1 && (
            <polygon
              fill="url(#areaGrad)"
              points={`${points[0].x},90 ${points.map(p => `${p.x},${p.y}`).join(' ')} ${points[points.length - 1].x},90`}
            />
          )}
          {/* Line */}
          <polyline
            fill="none"
            stroke="url(#chartGrad)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={points.map(p => `${p.x},${p.y}`).join(' ')}
          />
          {/* Dots */}
          {points.map((p, i) => (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r="3.5" fill="white" stroke="#6366f1" strokeWidth="2" />
              <circle cx={p.x} cy={p.y} r="1.5" fill="#6366f1" />
            </g>
          ))}
          {/* Y-axis labels */}
          {[0, 25, 50, 75, 100].map(val => (
            <text key={val} x="1" y={90 - val * 0.8 + 1} fontSize="4" fill="currentColor" className="text-on-surface-variant" opacity="0.5">
              {val}%
            </text>
          ))}
        </svg>
        {/* X-axis dates */}
        {scored.length > 1 && (
          <div className="flex justify-between mt-1 px-1">
            <span className="text-[10px] text-on-surface-variant/60">{formatDate(scored[0].created_at)}</span>
            <span className="text-[10px] text-on-surface-variant/60">{formatDate(scored[scored.length - 1].created_at)}</span>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function ActivityPage() {
  const router = useRouter()
  const { isLoaded, isSignedIn, user } = useUser()
  const [loading, setLoading] = useState(true)
  const [interviews, setInterviews] = useState([])
  const [resumes, setResumes] = useState([])
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('interviews')
  const [deletingId, setDeletingId] = useState(null)
  const [confirmDialog, setConfirmDialog] = useState({ open: false, id: null, type: null, message: '' })
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    if (isLoaded && !isSignedIn) router.push('/')
  }, [isLoaded, isSignedIn, router])

  const load = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/activity?clerk_id=${encodeURIComponent(user.id)}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data?.detail || 'Failed to load activity')
      setInterviews(data.interviews || [])
      setResumes(data.resumes || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load activity')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (isLoaded && isSignedIn && user) load()
  }, [isLoaded, isSignedIn, user, load])

  // Delete
  const requestDelete = (id, type, label) => {
    setConfirmDialog({
      open: true, id, type,
      message: `Are you sure you want to permanently delete this ${type === 'interview' ? 'interview session' : 'resume scan'} (${label})? This action cannot be undone.`
    })
  }

  const confirmDelete = async () => {
    const { id, type } = confirmDialog
    setConfirmDialog({ open: false, id: null, type: null, message: '' })
    setDeletingId(id)
    try {
      const res = await fetch(`/api/activity?clerk_id=${encodeURIComponent(user.id)}&id=${id}&type=${type}`, {
        method: 'DELETE'
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.detail || 'Delete failed')
      if (type === 'interview') setInterviews(prev => prev.filter(i => i.id !== id))
      else setResumes(prev => prev.filter(r => r.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed')
    } finally {
      setDeletingId(null)
    }
  }

  // Filtered lists
  const filteredInterviews = useMemo(() => {
    if (!searchQuery.trim()) return interviews
    const q = searchQuery.toLowerCase()
    return interviews.filter(i =>
      (i.target_role || '').toLowerCase().includes(q) ||
      (i.target_company || '').toLowerCase().includes(q) ||
      (i.difficulty || '').toLowerCase().includes(q)
    )
  }, [interviews, searchQuery])

  const filteredResumes = useMemo(() => {
    if (!searchQuery.trim()) return resumes
    const q = searchQuery.toLowerCase()
    return resumes.filter(r =>
      (r.job_description || '').toLowerCase().includes(q) ||
      (r.ai_feedback || '').toLowerCase().includes(q)
    )
  }, [resumes, searchQuery])

  const completedInterviews = interviews.filter(i => i.status === 'completed')
  const avgScore = completedInterviews.length > 0
    ? Math.round(completedInterviews.reduce((s, i) => s + Number(i.score || 0), 0) / completedInterviews.length)
    : null

  if (!isLoaded || !isSignedIn || !user) return null

  return (
    <div className="bg-surface text-on-surface font-body-md text-body-md min-h-screen flex">
      {/* ─── Sidebar ─── */}
      <nav className="hidden lg:flex flex-col h-screen w-64 left-0 top-0 fixed bg-surface-container-low p-4 gap-stack-md shadow-sm z-40 border-r border-outline-variant">
        <div className="flex items-center gap-base mb-stack-md pt-2">
          <span className="material-symbols-outlined text-primary text-[32px]" style={{ fontVariationSettings: "'FILL' 1" }}>support_agent</span>
          <h1 className="text-headline-sm font-headline-md font-black text-primary leading-tight">Career Assistance</h1>
        </div>
        <ul className="flex flex-col gap-base flex-1">
          {[
            { href: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
            { href: '/interview-coach', icon: 'psychology', label: 'Interview Coach' },
            { href: '/resume-matcher', icon: 'description', label: 'Resume Matcher' },
            { href: '/activity', icon: 'history', label: 'Activity', active: true },
          ].map(({ href, icon, label, active }) => (
            <li key={href}>
              <Link href={href} className={`rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-200 ${active ? 'bg-secondary-container text-on-secondary-container' : 'text-secondary hover:bg-surface-container-high'}`}>
                <span className="material-symbols-outlined" style={active ? { fontVariationSettings: "'FILL' 1" } : {}}>{icon}</span>
                <span className="font-label-sm text-label-sm">{label}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-auto flex flex-col gap-stack-xs pb-2">
          <button className="bg-primary text-on-primary font-label-sm text-label-sm rounded-xl py-3 px-4 mb-2 hover:opacity-90 transition-opacity flex flex-col items-center justify-center gap-1">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px]">workspace_premium</span>
              Upgrade to Pro
            </div>
            <span className="text-[10px] bg-on-primary/20 px-2 py-0.5 rounded-full font-medium tracking-wider uppercase">Coming Soon</span>
          </button>
          <Link href="/settings" className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-colors">
            <span className="material-symbols-outlined text-[20px]">settings</span>
            Settings
          </Link>
          <SignOutButton redirectUrl="/">
            <button className="text-on-surface-variant font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-colors hover:text-on-surface">
              <span className="material-symbols-outlined text-[20px]">logout</span>
              Logout
            </button>
          </SignOutButton>
        </div>
      </nav>

      {/* ─── Main Content ─── */}
      <div className="flex-1 flex flex-col lg:ml-64 min-h-screen">
        {/* Header */}
        <header className="sticky top-0 z-50 flex items-center w-full px-margin h-16 bg-surface/80 backdrop-blur-md border-b border-outline-variant">
          <div className="lg:hidden">
            <h1 className="text-headline-md font-headline-md font-bold text-primary">Career Assistance</h1>
          </div>
          <div className="hidden lg:flex flex-1 justify-center">
            <div className="relative w-full max-w-md">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-secondary text-[20px]">search</span>
              <input
                type="text"
                placeholder="Search activity..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-low text-on-surface text-[14px] placeholder:text-outline focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              />
            </div>
          </div>
          <div className="flex items-center gap-stack-sm ml-auto">
            <button className="relative text-secondary hover:text-primary transition-colors p-1" aria-label="Notifications">
              <span className="material-symbols-outlined text-[22px]">notifications</span>
            </button>
            <ThemeToggle isInline={true} />
            <div className="ml-1 flex items-center justify-center">
              <UserButton afterSignOutUrl="/" userProfileMode="modal" />
            </div>
          </div>
        </header>

        <main className="flex-1 p-margin pb-24 lg:pb-margin overflow-y-auto w-full max-w-container-max mx-auto space-y-gutter">
          {/* Page Title */}
          <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm p-7 relative overflow-hidden">
            <div className="absolute inset-0 pointer-events-none bg-gradient-to-br from-secondary-container/20 to-transparent" />
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-on-surface-variant mb-1">Your Account</p>
                <h2 className="text-display-lg font-display-xl text-primary">Activity History</h2>
                <p className="text-body-md text-on-surface-variant mt-1">All your interviews and resume scans are stored here permanently.</p>
              </div>
              <button
                onClick={load}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border border-outline-variant bg-surface text-on-surface text-[13px] hover:bg-surface-container-low transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]">refresh</span>
                Refresh
              </button>
            </div>
          </section>

          {error && (
            <div className="bg-surface-container border border-outline-variant text-on-surface font-medium rounded-xl p-4 flex items-center gap-3">
              <span className="material-symbols-outlined text-[18px]">error</span>
              {error}
            </div>
          )}

          {/* Stats Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon="psychology" label="Total Interviews" value={interviews.length} sub={`${completedInterviews.length} completed`} />
            <StatCard icon="grade" label="Avg Score" value={avgScore !== null ? `${avgScore}%` : '–'} sub="from completed sessions" />
            <StatCard icon="description" label="Resume Scans" value={resumes.length} sub="ATS analyses" />
            <StatCard
              icon="trending_up"
              label="Best Interview"
              value={completedInterviews.length ? `${Math.max(...completedInterviews.map(i => Math.round(Number(i.score || 0))))}%` : '–'}
              sub="highest score"
            />
          </div>

          {/* Main Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-gutter">
            {/* Left column - tabs + list */}
            <div className="xl:col-span-2 space-y-gutter">
              {/* Tab Bar */}
              <div className="flex items-center gap-2 bg-surface-container-low rounded-2xl p-1.5 border border-outline-variant">
                <button
                  onClick={() => setActiveTab('interviews')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-[13px] font-medium transition-all ${activeTab === 'interviews' ? 'bg-surface text-primary shadow-sm border border-outline-variant/50' : 'text-on-surface-variant hover:text-on-surface'}`}
                >
                  <span className="material-symbols-outlined text-[16px]">psychology</span>
                  Interviews
                  <span className={`text-[11px] px-2 py-0.5 rounded-full ${activeTab === 'interviews' ? 'bg-primary/10 text-primary' : 'bg-surface-container-high text-on-surface-variant'}`}>
                    {filteredInterviews.length}
                  </span>
                </button>
                <button
                  onClick={() => setActiveTab('resumes')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-[13px] font-medium transition-all ${activeTab === 'resumes' ? 'bg-surface text-primary shadow-sm border border-outline-variant/50' : 'text-on-surface-variant hover:text-on-surface'}`}
                >
                  <span className="material-symbols-outlined text-[16px]">description</span>
                  Resume Scans
                  <span className={`text-[11px] px-2 py-0.5 rounded-full ${activeTab === 'resumes' ? 'bg-primary/10 text-primary' : 'bg-surface-container-high text-on-surface-variant'}`}>
                    {filteredResumes.length}
                  </span>
                </button>
              </div>

              {/* Mobile search */}
              <div className="lg:hidden relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-secondary text-[20px]">search</span>
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-outline-variant bg-surface-container-low text-on-surface text-[14px] placeholder:text-outline focus:ring-2 focus:ring-primary"
                />
              </div>

              {/* Interview List */}
              {activeTab === 'interviews' && (
                <div className="space-y-3">
                  {loading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="bg-surface-container-lowest rounded-2xl border border-outline-variant h-20 animate-pulse" />
                    ))
                  ) : filteredInterviews.length === 0 ? (
                    <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-10 text-center">
                      <span className="material-symbols-outlined text-[48px] text-on-surface-variant/30 mb-3 block">psychology</span>
                      <p className="text-[15px] font-medium text-on-surface-variant">
                        {searchQuery ? 'No interviews match your search.' : 'No interviews yet.'}
                      </p>
                      {!searchQuery && (
                        <Link href="/interview-coach" className="inline-block mt-4 px-5 py-2.5 bg-primary text-on-primary rounded-xl text-[13px] font-medium hover:opacity-90 transition-opacity">
                          Start your first interview
                        </Link>
                      )}
                    </div>
                  ) : (
                    filteredInterviews.map((item, i) => (
                      <InterviewCard
                        key={item.id || i}
                        item={item}
                        isDeleting={deletingId === item.id}
                        onDelete={() => requestDelete(item.id, 'interview', item.target_role || 'Interview Session')}
                      />
                    ))
                  )}
                </div>
              )}

              {/* Resume List */}
              {activeTab === 'resumes' && (
                <div className="space-y-3">
                  {loading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="bg-surface-container-lowest rounded-2xl border border-outline-variant h-20 animate-pulse" />
                    ))
                  ) : filteredResumes.length === 0 ? (
                    <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-10 text-center">
                      <span className="material-symbols-outlined text-[48px] text-on-surface-variant/30 mb-3 block">description</span>
                      <p className="text-[15px] font-medium text-on-surface-variant">
                        {searchQuery ? 'No resume scans match your search.' : 'No resume scans yet.'}
                      </p>
                      {!searchQuery && (
                        <Link href="/resume-matcher" className="inline-block mt-4 px-5 py-2.5 bg-primary text-on-primary rounded-xl text-[13px] font-medium hover:opacity-90 transition-opacity">
                          Scan your resume
                        </Link>
                      )}
                    </div>
                  ) : (
                    filteredResumes.map((item, i) => (
                      <ResumeCard
                        key={item.id || i}
                        item={item}
                        isDeleting={deletingId === item.id}
                        onDelete={() => requestDelete(item.id, 'resume', `Scan on ${formatDate(item.created_at)}`)}
                      />
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Right column - progress chart */}
            <div className="space-y-gutter">
              <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm p-6">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-[18px] font-bold text-primary">Interview Progress</h3>
                  {interviews.filter(i => i.score !== null && i.score !== undefined).length > 0 && (
                    <span className="text-[11px] text-on-surface-variant bg-surface-container-high px-2 py-1 rounded-lg">
                      {interviews.filter(i => i.score !== null).length} scored
                    </span>
                  )}
                </div>
                {loading ? (
                  <div className="h-52 bg-surface-container-low rounded-2xl animate-pulse" />
                ) : (
                  <ProgressChart items={interviews} />
                )}
              </section>

              {/* Recent quick list */}
              <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm p-6">
                <h3 className="text-[16px] font-bold text-primary mb-4">Recent Sessions</h3>
                {loading ? (
                  <div className="space-y-2">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="h-12 bg-surface-container-low rounded-xl animate-pulse" />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {[...interviews, ...resumes]
                      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                      .slice(0, 5)
                      .map((item, i) => {
                        const isInterview = 'target_role' in item
                        return (
                          <div key={item.id || i} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-surface-container-low transition-colors">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-[16px] flex-shrink-0 ${isInterview ? 'bg-secondary-container text-on-secondary-container' : 'bg-primary/10 text-primary'}`}>
                              <span className="material-symbols-outlined text-[16px]">{isInterview ? 'psychology' : 'description'}</span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-[13px] font-medium text-on-surface truncate">
                                {isInterview ? (item.target_role || 'Interview') : 'Resume Scan'}
                              </p>
                              <p className="text-[11px] text-on-surface-variant">{formatDate(item.created_at)}</p>
                            </div>
                            {isInterview && item.score !== null && item.score !== undefined ? (
                              <span className={`text-[12px] font-bold ${scoreColor(item.score).text}`}>{formatScore(item.score)}</span>
                            ) : isInterview ? null : (
                              <span className={`text-[12px] font-bold ${scoreColor(item.ats_score || 0).text}`}>{Math.round(Number(item.ats_score || 0))}%</span>
                            )}
                          </div>
                        )
                      })}
                    {interviews.length === 0 && resumes.length === 0 && (
                      <p className="text-[13px] text-on-surface-variant/60 text-center py-4">No recent activity</p>
                    )}
                  </div>
                )}
              </section>
            </div>
          </div>
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center bg-surface px-4 py-3 pb-safe border-t border-outline-variant shadow-lg lg:hidden rounded-t-xl">
        <Link className="flex flex-col items-center justify-center text-secondary hover:text-primary active:scale-90 transition-transform duration-150" href="/dashboard">
          <span className="material-symbols-outlined">home</span>
          <span className="font-label-sm text-[10px]">Home</span>
        </Link>
        <Link className="flex flex-col items-center justify-center text-secondary hover:text-primary active:scale-90 transition-transform duration-150" href="/interview-coach">
          <span className="material-symbols-outlined">record_voice_over</span>
          <span className="font-label-sm text-[10px]">Coach</span>
        </Link>
        <Link className="flex flex-col items-center justify-center text-primary bg-secondary-container/20 rounded-full px-4 py-1 active:scale-90 transition-transform duration-150" href="/activity">
          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>history</span>
          <span className="font-label-sm text-[10px]">Activity</span>
        </Link>
        <Link className="flex flex-col items-center justify-center text-secondary hover:text-primary active:scale-90 transition-transform duration-150" href="/resume-matcher">
          <span className="material-symbols-outlined">document_scanner</span>
          <span className="font-label-sm text-[10px]">Scanner</span>
        </Link>
      </nav>

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        open={confirmDialog.open}
        message={confirmDialog.message}
        onConfirm={confirmDelete}
        onCancel={() => setConfirmDialog({ open: false, id: null, type: null, message: '' })}
      />
    </div>
  )
}
